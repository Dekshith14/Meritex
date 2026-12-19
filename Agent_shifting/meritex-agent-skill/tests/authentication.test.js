import test from 'node:test';
import assert from 'node:assert/strict';
import { MeritexClient, MeritexApiError } from '../scripts/meritex-client.js';
import { fetchResults } from '../scripts/fetch-results.js';

function mockResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    text: async () => JSON.stringify(body)
  };
}

test('Missing environment variables: throws MISSING_CONFIG when baseUrl missing', () => {
  const prevUrl = process.env.MERITEX_API_BASE_URL;
  delete process.env.MERITEX_API_BASE_URL;
  try {
    assert.throws(
      () => new MeritexClient(),
      (err) => err instanceof MeritexApiError && err.code === 'MISSING_CONFIG'
    );
  } finally {
    if (prevUrl !== undefined) process.env.MERITEX_API_BASE_URL = prevUrl;
  }
});

test('Missing credentials: fromEnv throws MISSING_CREDENTIALS without token or email/password', async () => {
  const prevUrl = process.env.MERITEX_API_BASE_URL;
  const prevToken = process.env.MERITEX_API_TOKEN;
  const prevEmail = process.env.MERITEX_EMAIL;
  const prevPass = process.env.MERITEX_PASSWORD;

  process.env.MERITEX_API_BASE_URL = 'http://localhost:5000/api';
  delete process.env.MERITEX_API_TOKEN;
  delete process.env.MERITEX_EMAIL;
  delete process.env.MERITEX_PASSWORD;

  try {
    await assert.rejects(
      () => MeritexClient.fromEnv(),
      (err) => err instanceof MeritexApiError && err.code === 'MISSING_CREDENTIALS'
    );
  } finally {
    if (prevUrl !== undefined) process.env.MERITEX_API_BASE_URL = prevUrl; else delete process.env.MERITEX_API_BASE_URL;
    if (prevToken !== undefined) process.env.MERITEX_API_TOKEN = prevToken;
    if (prevEmail !== undefined) process.env.MERITEX_EMAIL = prevEmail;
    if (prevPass !== undefined) process.env.MERITEX_PASSWORD = prevPass;
  }
});

test('Invalid credentials: login returns 401 UNAUTHORIZED', async () => {
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    fetchImpl: async () => mockResponse(401, { success: false, message: 'Invalid email or password' })
  });

  await assert.rejects(
    () => client.login('recruiter@example.com', 'wrong-pass'),
    (err) => err instanceof MeritexApiError && err.code === 'UNAUTHORIZED' && err.status === 401
  );
});

test('Authentication failure: calling protected endpoint without token throws UNAUTHENTICATED', async () => {
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: '',
    fetchImpl: async () => mockResponse(200, { success: true })
  });

  await assert.rejects(
    () => client.getMe(),
    (err) => err instanceof MeritexApiError && err.code === 'UNAUTHENTICATED' && err.status === 401
  );
});

test('Permission failure: 403 Forbidden from RBAC middleware surfaces FORBIDDEN', async () => {
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: 'collaborator-jwt',
    fetchImpl: async () =>
      mockResponse(403, { success: false, message: 'Forbidden: Missing permission create_questions' })
  });

  await assert.rejects(
    () => client.createQuestion({ domain: 'java', questionText: 'Q?', options: ['A', 'B'], correctAnswer: 0 }),
    (err) => err instanceof MeritexApiError && err.code === 'FORBIDDEN' && err.status === 403
  );
});

test('Cross-tenant access prevention: blocks candidate result lookup when assessment belongs to another tenant', async () => {
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: 'tenant-a-jwt',
    fetchImpl: async (url) => {
      if (url.includes('/assessments/other-tenant-assessment')) {
        return mockResponse(404, { success: false, message: 'Assessment not found or access denied' });
      }
      throw new Error('Should not reach candidate result endpoint after assessment access denial');
    }
  });

  await assert.rejects(
    () => fetchResults({ assessmentId: 'other-tenant-assessment', candidateId: 'cand-99' }, { client }),
    (err) => err instanceof MeritexApiError && err.code === 'NOT_FOUND' && err.status === 404
  );
});
