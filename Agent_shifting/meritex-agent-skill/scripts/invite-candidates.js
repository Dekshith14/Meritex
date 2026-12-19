#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { MeritexClient, MeritexApiError } from './meritex-client.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Registers candidates for an assessment and/or sends assessment invitation emails.
 * @param {object} params
 * @param {string} params.assessmentId
 * @param {Array<{ name: string, email: string }>} [params.candidates]
 * @param {string[]} [params.sendEmails] - Emails to send the assessment registration link to via POST /assessments/:id/send-emails
 * @param {boolean} [params.listOnly]
 * @param {{ client?: MeritexClient }} [options]
 */
export async function manageCandidateInvitations(params = {}, options = {}) {
  const client = options.client ?? (await MeritexClient.fromEnv());

  if (params.listOnly) {
    const res = await client.listCandidates(params.assessmentId || null);
    const candidates = (res.data || []).map((c) => ({
      id: c.id,
      assessmentId: c.assessmentId,
      assessmentTitle: c.assessmentTitle,
      name: c.name,
      email: c.email,
      status: c.status,
      startedAt: c.startedAt,
      completedAt: c.completedAt,
      createdAt: c.createdAt
    }));
    return {
      mode: 'list',
      total: candidates.length,
      candidates
    };
  }

  if (!params.assessmentId) {
    throw new MeritexApiError('assessmentId is required.', {
      status: 400,
      code: 'VALIDATION_ERROR'
    });
  }

  const createdCandidates = [];
  if (Array.isArray(params.candidates) && params.candidates.length > 0) {
    for (const c of params.candidates) {
      if (!c.name || !c.email || !EMAIL_RE.test(c.email)) {
        throw new MeritexApiError(`Invalid candidate entry: valid name and email required.`, {
          status: 400,
          code: 'VALIDATION_ERROR'
        });
      }
      const res = await client.createCandidate({
        assessmentId: params.assessmentId,
        name: c.name.trim(),
        email: c.email.trim()
      });
      createdCandidates.push({
        id: res.data.id,
        name: res.data.name,
        email: res.data.email,
        status: res.data.status,
        testPath: res.data.shareToken ? `/test/${res.data.shareToken}` : null
      });
    }
  }

  let emailResult = null;
  if (Array.isArray(params.sendEmails) && params.sendEmails.length > 0) {
    for (const email of params.sendEmails) {
      if (!EMAIL_RE.test(email)) {
        throw new MeritexApiError(`Invalid email address: "${email}"`, {
          status: 400,
          code: 'VALIDATION_ERROR'
        });
      }
    }
    const res = await client.sendAssessmentEmails(params.assessmentId, params.sendEmails);
    emailResult = {
      sent: true,
      message: res.message
    };
  }

  if (createdCandidates.length === 0 && !emailResult) {
    throw new MeritexApiError('Provide candidates to register, sendEmails to notify, or --list to view status.', {
      status: 400,
      code: 'VALIDATION_ERROR'
    });
  }

  return {
    mode: 'invite',
    assessmentId: params.assessmentId,
    registeredCount: createdCandidates.length,
    registeredCandidates: createdCandidates,
    emailDelivery: emailResult
  };
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--assessment-id') args.assessmentId = argv[++i];
    else if (token === '--list') args.listOnly = true;
    else if (token === '--candidates') args.candidates = JSON.parse(argv[++i]);
    else if (token === '--send-emails') args.sendEmails = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
  }
  return args;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    try {
      const params = parseCliArgs(process.argv.slice(2));
      const result = await manageCandidateInvitations(params);
      console.log(JSON.stringify({ success: true, ...result }, null, 2));
    } catch (err) {
      console.error(JSON.stringify({
        success: false,
        code: err.code || 'ERROR',
        status: err.status || 0,
        message: err.message
      }, null, 2));
      process.exit(1);
    }
  })();
}
