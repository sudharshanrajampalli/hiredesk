'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer, extractResumeText } = require('../server');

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
  assert.match((await response.json()).error, /OPENAI_API_KEY/);
});
