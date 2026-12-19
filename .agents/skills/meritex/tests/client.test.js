import test from 'node:test';
import assert from 'node:assert/strict';
import { MeritexClient, MeritexApiError, redactSecrets, validateBaseUrl } from '../scripts/meritex-client.js';

function mockResponse(status, body, headers = {}) {
  const headerMap = new Map(Object.entries({ 'content-type': 'application/json', ...headers }));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (k) => headerMap.get(k.toLowerCase()) ?? null
    },
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body))
  };
}

test('API connectivity: successful GET /assessments', async () => {
  const client = new MeritexClient({
    baseUrl: 'https://mock.meritex.test/api',
    token: 'jwt-token-123',
    fetchImpl: async (url, init) => {
      assert.equal(url, 'https://mock.meritex.test/api/assessments');
      assert.equal(init.headers.Authorization, 'Bearer jwt-token-123');
      return mockResponse(200, { success: true, data: [{ id: 'a-1', title: 'Java Test' }] });
    }
  });

  const res = await client.listAssessments();
  assert.equal(res.success, true);
  assert.equal(res.data.length, 1);
  assert.equal(res.data[0].title, 'Java Test');
});

test('URL validation: rejects non-HTTPS remote URLs', () => {
  assert.throws(
    () => validateBaseUrl('http://remote.meritex.test/api'),
    (err) => err instanceof MeritexApiError && err.code === 'INSECURE_URL'
  );
  assert.equal(validateBaseUrl('http://localhost:5000/api/'), 'http://localhost:5000/api');
});

test('API timeout handling: aborts and throws TIMEOUT error', async () => {
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: 'jwt-token',
    timeoutMs: 25,
    maxRetries: 0,
    fetchImpl: (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => {
          const e = new Error('The operation was aborted');
          e.name = 'AbortError';
          reject(e);
        });
      })
  });

  await assert.rejects(
    () => client.listAssessments(),
    (err) => err instanceof MeritexApiError && err.code === 'TIMEOUT'
  );
});

test('Rate-limit handling: retries safe GET on 429 and succeeds', async () => {
  let calls = 0;
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: 'jwt-token',
    maxRetries: 2,
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) {
        return mockResponse(429, { success: false, message: 'Too many requests' }, { 'retry-after': '0' });
      }
      return mockResponse(200, { success: true, data: { totalAssessments: 4 } });
    }
  });

  const res = await client.getDashboardStats();
  assert.equal(calls, 2);
  assert.equal(res.data.totalAssessments, 4);
});

test('Rate-limit handling: does NOT retry non-idempotent POST on 429', async () => {
  let calls = 0;
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: 'jwt-token',
    maxRetries: 2,
    fetchImpl: async () => {
      calls += 1;
      return mockResponse(429, { success: false, message: 'Rate limit exceeded' });
    }
  });

  await assert.rejects(
    () => client.createAssessment({ title: 'Python Test' }),
    (err) => err instanceof MeritexApiError && err.code === 'RATE_LIMITED' && err.status === 429
  );
  assert.equal(calls, 1);
});

test('Secret redaction: strips bearer tokens and sensitive keys', () => {
  const redacted = redactSecrets({
    authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.abc.def',
    password: 'my-secret-password',
    shareToken: 'cand-secret',
    nested: { message: 'Failed with Bearer secret123' }
  });
  assert.equal(redacted.authorization, '[REDACTED]');
  assert.equal(redacted.password, '[REDACTED]');
  assert.equal(redacted.shareToken, '[REDACTED]');
  assert.equal(redacted.nested.message, 'Failed with Bearer [REDACTED]');
});
