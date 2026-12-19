#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { MeritexClient } from './meritex-client.js';

/**
 * Lists assessments or retrieves a single assessment by ID.
 * @param {{ id?: string, status?: string, search?: string, includeStats?: boolean, includeQuestions?: boolean }} [filters]
 * @param {{ client?: MeritexClient }} [options]
 */
export async function listAssessments(filters = {}, options = {}) {
  const client = options.client ?? (await MeritexClient.fromEnv());

  if (filters.id) {
    const res = await client.getAssessment(filters.id);
    const out = { assessment: res.data };
    if (filters.includeQuestions) {
      const qRes = await client.getAssessmentQuestions(filters.id);
      out.questions = (qRes.data || []).map((q) => ({
        id: q.id,
        domain: q.domain,
        difficulty: q.difficulty,
        questionText: q.questionText,
        options: q.options,
        order: q.order
        // Note: correctAnswer omitted by default for safety unless explicitly requested in admin context
      }));
    }
    return out;
  }

  const res = await client.listAssessments();
  let assessments = res.data || [];

  if (filters.status) {
    const target = filters.status.toLowerCase();
    assessments = assessments.filter((a) => (a.status || '').toLowerCase() === target);
  }
  if (filters.search) {
    const needle = filters.search.toLowerCase();
    assessments = assessments.filter(
      (a) =>
        (a.title || '').toLowerCase().includes(needle) ||
        (a.description || '').toLowerCase().includes(needle)
    );
  }

  const result = {
    total: assessments.length,
    assessments
  };

  if (filters.includeStats) {
    const statsRes = await client.getDashboardStats();
    result.dashboardStats = statsRes.data;
  }

  return result;
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--id') args.id = argv[++i];
    else if (token === '--status') args.status = argv[++i];
    else if (token === '--search') args.search = argv[++i];
    else if (token === '--stats') args.includeStats = true;
    else if (token === '--questions') args.includeQuestions = true;
  }
  return args;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    try {
      const filters = parseCliArgs(process.argv.slice(2));
      const result = await listAssessments(filters);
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
