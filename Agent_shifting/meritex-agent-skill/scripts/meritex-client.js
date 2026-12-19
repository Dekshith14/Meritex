/**
 * Meritex API Client (Node.js 20+ native fetch, zero external dependencies)
 *
 * Security guarantees:
 * - Never logs Authorization headers, JWT tokens, or passwords.
 * - Enforces HTTPS for non-localhost endpoints unless explicitly overridden.
 * - Retries only safe/idempotent GET requests on transient errors or 429 rate limits.
 * - Validates JSON responses and throws structured MeritexApiError instances.
 */

export class MeritexApiError extends Error {
  /**
   * @param {string} message
   * @param {{ status?: number, code?: string, endpoint?: string, details?: unknown }} [meta]
   */
  constructor(message, meta = {}) {
    super(message);
    this.name = 'MeritexApiError';
    this.status = meta.status ?? 0;
    this.code = meta.code ?? 'MERITEX_API_ERROR';
    this.endpoint = meta.endpoint ?? '';
    this.details = meta.details ?? null;
  }
}

const SECRET_KEYS = new Set([
  'authorization',
  'token',
  'password',
  'jwt',
  'secret',
  'api_key',
  'apikey',
  'sharetoken',
  'share_token',
  'access_token_hash'
]);

/**
 * Redacts sensitive keys from objects before logging.
 * @param {unknown} value
 * @returns {unknown}
 */
export function redactSecrets(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]');
  }
  if (Array.isArray(value)) {
    return value.map(redactSecrets);
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SECRET_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSecrets(v);
      }
    }
    return out;
  }
  return value;
}

/**
 * Validates and normalizes the Meritex API base URL.
 * Requires HTTPS for remote hosts to prevent credential leakage in transit.
 * @param {string} rawUrl
 * @param {boolean} [allowInsecureHttp=false]
 * @returns {string}
 */
export function validateBaseUrl(rawUrl, allowInsecureHttp = false) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new MeritexApiError(
      'Missing MERITEX_API_BASE_URL. Set MERITEX_API_BASE_URL in your environment.',
      { code: 'MISSING_CONFIG' }
    );
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new MeritexApiError(`Invalid MERITEX_API_BASE_URL: "${rawUrl}"`, {
      code: 'INVALID_CONFIG'
    });
  }

  const isLocalhost =
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '::1';

  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && (isLocalhost || allowInsecureHttp))) {
    throw new MeritexApiError(
      `Insecure MERITEX_API_BASE_URL "${parsed.origin}": HTTPS is required for non-local hosts.`,
      { code: 'INSECURE_URL' }
    );
  }

  // Strip trailing slash for consistent path joining
  return parsed.toString().replace(/\/+$/, '');
}

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

export class MeritexClient {
  /**
   * @param {object} [options]
   * @param {string} [options.baseUrl]
   * @param {string} [options.token]
   * @param {number} [options.timeoutMs]
   * @param {number} [options.maxRetries]
   * @param {boolean} [options.allowInsecureHttp]
   * @param {typeof fetch} [options.fetchImpl]
   * @param {(level: string, message: string, meta?: unknown) => void} [options.logger]
   */
  constructor(options = {}) {
    const rawBaseUrl = options.baseUrl ?? process.env.MERITEX_API_BASE_URL;
    this.baseUrl = validateBaseUrl(rawBaseUrl, options.allowInsecureHttp ?? false);
    this.token = options.token ?? process.env.MERITEX_API_TOKEN ?? '';
    this.timeoutMs = Number(options.timeoutMs ?? process.env.MERITEX_TIMEOUT_MS ?? 15000);
    this.maxRetries = Number(options.maxRetries ?? process.env.MERITEX_MAX_RETRIES ?? 2);
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.logger = options.logger ?? (() => {});

    if (typeof this.fetchImpl !== 'function') {
      throw new MeritexApiError('Fetch API is not available. Node.js 20+ is required.', {
        code: 'UNSUPPORTED_RUNTIME'
      });
    }
  }

  /**
   * Creates a client from environment variables and authenticates if needed.
   * @param {object} [options]
   * @returns {Promise<MeritexClient>}
   */
  static async fromEnv(options = {}) {
    const client = new MeritexClient(options);
    if (!client.token) {
      const email = options.email ?? process.env.MERITEX_EMAIL;
      const password = options.password ?? process.env.MERITEX_PASSWORD;
      if (!email || !password) {
        throw new MeritexApiError(
          'Authentication required: set MERITEX_API_TOKEN (preferred) or MERITEX_EMAIL and MERITEX_PASSWORD.',
          { code: 'MISSING_CREDENTIALS' }
        );
      }
      await client.login(email, password);
    }
    return client;
  }

  /**
   * Builds full endpoint URL, handling base URLs with or without `/api`.
   * @param {string} path
   * @param {Record<string, string | number | boolean | undefined>} [queryParams]
   * @returns {string}
   */
  buildUrl(path, queryParams = {}) {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${cleanPath}`);
    for (const [k, v] of Object.entries(queryParams)) {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    }
    return url.toString();
  }

  /**
   * Executes an HTTP request with timeout, retry (GET only), and structured error handling.
   * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} method
   * @param {string} path
   * @param {{ body?: unknown, query?: Record<string, string | number | boolean | undefined>, auth?: boolean }} [opts]
   * @returns {Promise<any>}
   */
  async request(method, path, opts = {}) {
    const { body, query, auth = true } = opts;

    if (auth && !this.token) {
      throw new MeritexApiError('No authentication token set. Call login() or set MERITEX_API_TOKEN.', {
        status: 401,
        code: 'UNAUTHENTICATED',
        endpoint: path
      });
    }

    const url = this.buildUrl(path, query);
    const isIdempotent = method === 'GET';
    const maxAttempts = isIdempotent ? this.maxRetries + 1 : 1;

    let lastError;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const headers = {
          Accept: 'application/json'
        };
        if (body !== undefined) {
          headers['Content-Type'] = 'application/json';
        }
        if (auth && this.token) {
          headers.Authorization = `Bearer ${this.token}`;
        }

        this.logger('debug', `${method} ${path} (attempt ${attempt}/${maxAttempts})`);

        const response = await this.fetchImpl(url, {
          method,
          headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
          signal: controller.signal
        });

        clearTimeout(timer);

        const contentType = response.headers?.get?.('content-type') || '';
        let data = null;
        const text = await response.text();
        if (text) {
          if (contentType.includes('application/json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
            try {
              data = JSON.parse(text);
            } catch {
              throw new MeritexApiError(`Invalid JSON response from ${path}`, {
                status: response.status,
                code: 'INVALID_JSON',
                endpoint: path
              });
            }
          } else {
            data = { message: text };
          }
        }

        if (!response.ok) {
          const message = data?.message || `HTTP ${response.status} from ${path}`;
          const code =
            response.status === 401
              ? 'UNAUTHORIZED'
              : response.status === 403
                ? 'FORBIDDEN'
                : response.status === 404
                  ? 'NOT_FOUND'
                  : response.status === 429
                    ? 'RATE_LIMITED'
                    : response.status >= 500
                      ? 'SERVER_ERROR'
                      : 'BAD_REQUEST';

          const err = new MeritexApiError(message, {
            status: response.status,
            code,
            endpoint: path,
            details: redactSecrets(data)
          });

          if (isIdempotent && RETRYABLE_STATUSES.has(response.status) && attempt < maxAttempts) {
            lastError = err;
            const retryAfterSec = Number(response.headers?.get?.('retry-after'));
            const delayMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
              ? retryAfterSec * 1000
              : 250 * 2 ** (attempt - 1);
            await new Promise((r) => setTimeout(r, delayMs));
            continue;
          }
          throw err;
        }

        if (data && typeof data === 'object' && data.success === false) {
          throw new MeritexApiError(data.message || 'API returned success: false', {
            status: response.status,
            code: 'API_FAILURE',
            endpoint: path,
            details: redactSecrets(data)
          });
        }

        return data;
      } catch (err) {
        clearTimeout(timer);

        if (err instanceof MeritexApiError) {
          throw err;
        }

        const isAbort = err?.name === 'AbortError';
        const wrapped = new MeritexApiError(
          isAbort ? `Request timeout after ${this.timeoutMs}ms on ${path}` : `Network error on ${path}: ${err?.message || 'Unknown error'}`,
          {
            status: 0,
            code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
            endpoint: path
          }
        );

        if (isIdempotent && attempt < maxAttempts) {
          lastError = wrapped;
          await new Promise((r) => setTimeout(r, 250 * 2 ** (attempt - 1)));
          continue;
        }
        throw wrapped;
      }
    }

    throw lastError;
  }

  // --- Auth ---

  async login(email, password) {
    if (!email || !password) {
      throw new MeritexApiError('Email and password are required for login.', {
        code: 'MISSING_CREDENTIALS',
        endpoint: '/auth/login'
      });
    }
    const res = await this.request('POST', '/auth/login', {
      body: { email, password },
      auth: false
    });
    const token = res?.data?.token;
    if (!token) {
      throw new MeritexApiError('Login succeeded but no token was returned.', {
        code: 'INVALID_AUTH_RESPONSE',
        endpoint: '/auth/login'
      });
    }
    this.token = token;
    return res.data;
  }

  async getMe() {
    return this.request('GET', '/auth/me');
  }

  // --- Assessments ---

  async listAssessments() {
    return this.request('GET', '/assessments');
  }

  async getAssessment(id) {
    return this.request('GET', `/assessments/${encodeURIComponent(id)}`);
  }

  async createAssessment(payload) {
    return this.request('POST', '/assessments', { body: payload });
  }

  async updateAssessment(id, updates) {
    return this.request('PUT', `/assessments/${encodeURIComponent(id)}`, { body: updates });
  }

  async getAssessmentQuestions(id) {
    return this.request('GET', `/assessments/${encodeURIComponent(id)}/questions`);
  }

  async assignQuestionsToAssessment(id, questionIds) {
    return this.request('POST', `/assessments/${encodeURIComponent(id)}/questions`, {
      body: { questionIds }
    });
  }

  async sendAssessmentEmails(id, emails) {
    return this.request('POST', `/assessments/${encodeURIComponent(id)}/send-emails`, {
      body: { emails }
    });
  }

  // --- Domains & Questions ---

  async listDomains() {
    return this.request('GET', '/domains');
  }

  async createDomain(name) {
    return this.request('POST', '/domains', { body: { name } });
  }

  async listQuestions(filters = {}) {
    return this.request('GET', '/questions', { query: filters });
  }

  async createQuestion(payload) {
    return this.request('POST', '/questions', { body: payload });
  }

  async bulkCreateQuestions(questions) {
    return this.request('POST', '/questions/bulk', { body: { questions } });
  }

  // --- Candidates ---

  async listCandidates(assessmentId = null) {
    if (assessmentId) {
      return this.request('GET', `/candidates/assessment/${encodeURIComponent(assessmentId)}`);
    }
    return this.request('GET', '/candidates');
  }

  async createCandidate({ assessmentId, name, email }) {
    return this.request('POST', '/candidates', {
      body: { assessmentId, name, email }
    });
  }

  // --- Results & Dashboard ---

  async getResults(assessmentId = null) {
    if (assessmentId) {
      return this.request('GET', `/results/assessment/${encodeURIComponent(assessmentId)}`);
    }
    return this.request('GET', '/results');
  }

  async getResultByCandidate(candidateId) {
    return this.request('GET', `/results/candidate/${encodeURIComponent(candidateId)}`);
  }

  async getDetailedResult(candidateId) {
    return this.request('GET', `/results/candidate/${encodeURIComponent(candidateId)}/detailed`);
  }

  async getDashboardStats() {
    return this.request('GET', '/dashboard/stats');
  }
}
