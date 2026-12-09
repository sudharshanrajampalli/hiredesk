'use strict';

const { extractResumeText, normalizeApiKey, requestResumeReview } = require('../server');

const MAX_RESUME_BYTES = 3 * 1024 * 1024;
const MAX_DATA_URL_LENGTH = 4 * 1024 * 1024 + 256;

function createHandler(options = {}) {
  const apiKey = normalizeApiKey(options.apiKey ?? process.env.GROQ_API_KEY);
  const model = options.model ?? process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile';
  const fetchImplementation = options.fetchImplementation ?? fetch;

  return async function resumeSummaryHandler(request, response) {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');

    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      return response.status(405).json({ error: 'Method not allowed' });
    }

    if (!apiKey) {
      return response.status(503).json({
        error: 'Resume review is not configured. Add GROQ_API_KEY in Vercel Project Settings > Environment Variables, then redeploy.'
      });
    }

    try {
      const body = typeof request.body === 'string' ? JSON.parse(request.body) : request.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        const error = new Error('Invalid resume review request');
        error.status = 400;
        throw error;
      }
      if (typeof body.resumeDataUrl !== 'string' || body.resumeDataUrl.length > MAX_DATA_URL_LENGTH) {
        const error = new Error('For Vercel resume review, choose a resume no larger than 3 MB.');
        error.status = 413;
        throw error;
      }

      const resumeText = await extractResumeText(body.fileName, body.resumeDataUrl);
      if (Buffer.byteLength(body.resumeDataUrl.slice(body.resumeDataUrl.indexOf(',') + 1), 'base64') > MAX_RESUME_BYTES) {
        const error = new Error('For Vercel resume review, choose a resume no larger than 3 MB.');
        error.status = 413;
        throw error;
      }

      const review = await requestResumeReview({
        apiKey,
        model,
        role: typeof body.role === 'string' ? body.role.slice(0, 200) : '',
        department: typeof body.department === 'string' ? body.department.slice(0, 200) : '',
        resumeText,
        fetchImplementation
      });
      return response.status(200).json(review);
    } catch (error) {
      const status = Number.isInteger(error.status) ? error.status : 502;
      if (status >= 500) console.error('Vercel resume summary request failed:', error.message);
      const message = error.publicMessage || (status >= 500
        ? 'Resume review failed. Check the Vercel function logs and API configuration, then retry.'
        : error.message);
      return response.status(status).json({
        error: message
      });
    }
  };
}

module.exports = createHandler();
module.exports.createHandler = createHandler;
