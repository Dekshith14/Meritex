#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { MeritexClient } from './meritex-client.js';
import { fetchResults } from './fetch-results.js';

/**
 * Analyzes a candidate's domain scores into strengths and weaknesses based on a threshold.
 * Strictly separates system-recorded scores from interpretive observations.
 * @param {Record<string, unknown>} domainScores
 * @param {number} [threshold=60]
 */
export function analyzeDomainStrengths(domainScores = {}, threshold = 60) {
  const strengths = [];
  const weaknesses = [];

  for (const [domain, raw] of Object.entries(domainScores || {})) {
    const score = typeof raw === 'object' && raw !== null ? Number(raw.percentage ?? raw.score) : Number(raw);
    if (!Number.isFinite(score)) continue;
    if (score >= threshold) {
      strengths.push({ domain, score });
    } else {
      weaknesses.push({ domain, score });
    }
  }

  strengths.sort((a, b) => b.score - a.score);
  weaknesses.sort((a, b) => a.score - b.score);

  return { strengths, weaknesses };
}

/**
 * Builds a structured recruitment report from real Meritex API results.
 * @param {{ assessmentId?: string, threshold?: number }} [params]
 * @param {{ client?: MeritexClient }} [options]
 */
export async function generateReport(params = {}, options = {}) {
  const client = options.client ?? (await MeritexClient.fromEnv());
  const threshold = Number(params.threshold ?? 60);

  const fetched = await fetchResults({ assessmentId: params.assessmentId }, { client });
  const results = fetched.results || [];

  const rankedCandidates = [...results]
    .sort((a, b) => Number(b.overallScore ?? 0) - Number(a.overallScore ?? 0))
    .map((r, index) => {
      const { strengths, weaknesses } = analyzeDomainStrengths(r.domainScores, threshold);
      return {
        rank: index + 1,
        candidateId: r.candidateId,
        candidateName: r.candidateName,
        assessmentTitle: r.assessmentTitle,
        systemScores: {
          overallScore: Number(r.overallScore ?? 0),
          passed: Boolean(r.passed),
          correctAnswers: r.correctAnswers,
          totalQuestions: r.totalQuestions,
          tabSwitchCount: r.tabSwitchCount ?? 0,
          domainScores: r.domainScores || {}
        },
        analysis: {
          strengths,
          weaknesses
        }
      };
    });

  const stats = fetched.statistics;
  const recommendations = [];
  if (stats.totalCompleted === 0) {
    recommendations.push('No completed assessment results found yet. No hiring recommendation can be generated.');
  } else {
    const weakestDomain = Object.entries(stats.domainAverages).sort((a, b) => a[1] - b[1])[0];
    if (weakestDomain && weakestDomain[1] < threshold) {
      recommendations.push(
        `Cohort-wide skill gap observed in "${weakestDomain[0]}" (average ${weakestDomain[1]}% < ${threshold}% threshold). Consider targeted follow-up interviews in this domain.`
      );
    }
    if (stats.passRatePercent !== null && stats.passRatePercent < 40) {
      recommendations.push(
        `Low cohort pass rate (${stats.passRatePercent}%). Review question difficulty calibration or passing threshold.`
      );
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    assessmentId: params.assessmentId || 'all-visible',
    systemStatistics: stats,
    candidateRankings: rankedCandidates,
    aiGeneratedRecommendations: recommendations,
    disclaimer:
      'System scores and pass/fail statuses are sourced directly from Meritex. AI-generated recommendations are advisory only.'
  };
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--assessment-id') args.assessmentId = argv[++i];
    else if (token === '--threshold') args.threshold = Number(argv[++i]);
  }
  return args;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    try {
      const params = parseCliArgs(process.argv.slice(2));
      const report = await generateReport(params);
      console.log(JSON.stringify({ success: true, report }, null, 2));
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
