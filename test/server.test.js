'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer, extractResumeText } = require('../server');
const { createHandler } = require('../api/resume-summary');

test('extracts readable text from a text resume', async () => {
  const content = 'Experienced software engineer with skills in JavaScript and databases.';
  const dataUrl = `data:text/plain;base64,${Buffer.from(content).toString('base64')}`;
  assert.equal(await extractResumeText('resume.txt', dataUrl), content);
});

test('rejects unsupported resume types', async () => {
  await assert.rejects(
    extractResumeText('resume.rtf', 'data:text/plain;base64,SGVsbG8='),
    { status: 415 }
  );
});

test('rejects invalid PDF content rather than passing it to the AI service', async () => {
  const dataUrl = `data:application/pdf;base64,${Buffer.from('not a pdf document').toString('base64')}`;
  await assert.rejects(
    extractResumeText('resume.pdf', dataUrl),
    { status: 400 }
  );
});

test('rejects oversized resume payloads', async () => {
  const oversized = Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64');
  await assert.rejects(
    extractResumeText('resume.txt', `data:text/plain;base64,${oversized}`),
    { status: 413 }
  );
});

test('serves the app and returns an explicit configuration error without an API key', async t => {
  const server = createServer({ apiKey: '' });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const page = await fetch(`${baseUrl}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /styles\.css/);

  const response = await fetch(`${baseUrl}/api/resume-summary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /GROQ_API_KEY/);
});

test('returns a resume summary and extracted candidate fields', async t => {
  const expectedReview = {
    summary: 'Software engineer experienced in JavaScript and database development.',
    name: 'Riya Sharma',
    email: 'riya@example.com',
    phone: '+91 9876543210',
    position: '',
    department: '',
    package: '',
    location: 'Pune',
    experienceType: 'Experienced'
  };
  const server = createServer({
    apiKey: '  test-key \n',
    fetchImplementation: async (url, options) => {
      assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
      assert.equal(options.headers.Authorization, 'Bearer test-key');
      const request = JSON.parse(options.body);
      assert.equal(request.model, 'llama-3.3-70b-versatile');
      assert.equal(request.max_completion_tokens, 500);
      assert.match(request.messages[1].content, /resume text/i);
      return new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify(expectedReview) } }]
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const content = 'Riya Sharma. Software engineer experienced in JavaScript and database development.';
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/resume-summary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: 'resume.txt',
      resumeDataUrl: `data:text/plain;base64,${Buffer.from(content).toString('base64')}`
    })
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    summary: expectedReview.summary,
    fields: {
      name: 'Riya Sharma',
      email: 'riya@example.com',
      phone: '+91 9876543210',
      position: '',
      department: '',
      package: '',
      location: 'Pune',
      experienceType: 'Experienced'
    }
  });
});

test('Vercel function explains missing Groq API key configuration', async () => {
  const handler = createHandler({ apiKey: '' });
  const response = {
    statusCode: 0,
    body: null,
    setHeader() {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    }
  };

  await handler({ method: 'POST', body: {} }, response);

  assert.equal(response.statusCode, 503);
  assert.match(response.body.error, /GROQ_API_KEY/);
});

test('Vercel function returns extracted resume fields', async () => {
  const expectedReview = {
    summary: 'Software engineer skilled in JavaScript and databases.',
    name: 'Riya Sharma',
    email: 'riya@example.com',
    phone: '+91 9876543210',
    position: '',
    department: '',
    package: '',
    location: 'Pune',
    experienceType: 'Experienced'
  };
  const previousApiKey = process.env.GROQ_API_KEY;
  let handler;
  try {
    process.env.GROQ_API_KEY = ' \nBearer test-key \n';
    handler = createHandler({
      fetchImplementation: async (url, options) => {
        assert.equal(options.headers.Authorization, 'Bearer test-key');
        return new Response(JSON.stringify({
          choices: [{ message: { content: JSON.stringify(expectedReview) } }]
        }), { status: 200 });
      }
    });
  } finally {
    if (previousApiKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = previousApiKey;
  }
  const response = {
    statusCode: 0,
    body: null,
    setHeader() {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    }
  };
  const content = 'Riya Sharma. Software engineer skilled in JavaScript and databases.';

  await handler({
    method: 'POST',
    body: {
      fileName: 'resume.txt',
      resumeDataUrl: `data:text/plain;base64,${Buffer.from(content).toString('base64')}`
    }
  }, response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    summary: expectedReview.summary,
    fields: {
      name: 'Riya Sharma',
      email: 'riya@example.com',
      phone: '+91 9876543210',
      position: '',
      department: '',
      package: '',
      location: 'Pune',
      experienceType: 'Experienced'
    }
  });
});

test('Vercel function explains when Groq rejects its API key', async () => {
  const handler = createHandler({
    apiKey: 'test-key',
    fetchImplementation: async (url, options) => {
      assert.equal(options.headers.Authorization, 'Bearer test-key');
      return new Response(JSON.stringify({ error: { message: 'Unauthorized' } }), { status: 401 });
    }
  });
  const response = {
    statusCode: 0,
    body: null,
    setHeader() {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    }
  };
  const content = 'Riya Sharma. Software engineer skilled in JavaScript and databases.';

  await handler({
    method: 'POST',
    body: {
      fileName: 'resume.txt',
      resumeDataUrl: `data:text/plain;base64,${Buffer.from(content).toString('base64')}`
    }
  }, response);

  assert.equal(response.statusCode, 502);
  assert.match(response.body.error, /GROQ_API_KEY/);
  assert.match(response.body.error, /without a Bearer prefix/);
});
