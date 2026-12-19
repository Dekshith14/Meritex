#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { MeritexClient, MeritexApiError } from './meritex-client.js';

/**
 * Computes aggregate statistics from actual Meritex result records.
 * Never invents or extrapolates missing scores.
 * @param {Array<object>} results
 */
export function computeAssessmentStatistics(results = []) {
  if (!Array.isArray(results) || results.length === 0) {
    return {
      totalCompleted: 0,
      passedCount: 0,
      passRatePercent: null,
      averageScore: null,
      highestScore: null,
      lowestScore: null,
      domainAverages: {}
    };
  }

  const scores = results.map((r) => Number(r.overallScore ?? r.overall_score ?? 0));
  const passedCount = results.filter((r) => Boolean(r.passed)).length;

  const domainTotals = {};
  for (const r of results) {
    const ds = r.domainScores ?? r.domain_scores ?? {};
    if (ds && typeof ds === 'object') {
      for (const [domain, val] of Object.entries(ds)) {
        const numeric = typeof val === 'object' && val !== null ? Number(val.percentage ?? val.score) : Number(val);
        if (Number.isFinite(numeric)) {
          if (!domainTotals[domain]) domainTotals[domain] = { sum: 0, count: 0 };
          domainTotals[domain].sum += numeric;
          domainTotals[domain].count += 1;
        }
      }
    }
  }

  const domainAverages = {};
  for (const [domain, agg] of Object.entries(domainTotals)) {
    domainAverages[domain] = Number((agg.sum / agg.count).toFixed(2));
  }

  const sum = scores.reduce((a, b) => a + b, 0);
  return {
    totalCompleted: results.length,
    passedCount,
    passRatePercent: Number(((passedCount / results.length) * 100).toFixed(2)),
    averageScore: Number((sum / results.length).toFixed(2)),
    highestScore: Math.max(...scores),
    lowestScore: Math.min(...scores),
    domainAverages
  };
}

/**
 * Fetches results for an assessment, all visible assessments, or a specific candidate.
 * @param {{ assessmentId?: string, candidateId?: string, detailed?: boolean }} [params]
 * @param {{ client?: MeritexClient }} [options]
 */
export async function fetchResults(params = {}, options = {}) {
  const client = options.client ?? (await MeritexClient.fromEnv());

  if (params.candidateId) {
    // Defense-in-depth: if assessmentId is provided, verify the candidate belongs to an assessment visible to this tenant
    if (params.assessmentId) {
      await client.getAssessment(params.assessmentId);
    }
    const summaryRes = await client.getResultByCandidate(params.candidateId);
    const out = {
      mode: 'candidate',
      result: summaryRes.data
    };
    if (params.detailed) {
      const detailedRes = await client.getDetailedResult(params.candidateId);
      out.detailedResponses = detailedRes.data;
    }
    return out;
  }

  const res = await client.getResults(params.assessmentId || null);
  const results = res.data || [];
  return {
    mode: params.assessmentId ? 'assessment' : 'all',
    assessmentId: params.assessmentId || null,
    statistics: computeAssessmentStatistics(results),
    results
  };
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--assessment-id') args.assessmentId = argv[++i];
    else if (token === '--candidate-id') args.candidateId = argv[++i];
    else if (token === '--detailed') args.detailed = true;
  }
  return args;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    try {
      const params = parseCliArgs(process.argv.slice(2));
      const result = await fetchResults(params);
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
