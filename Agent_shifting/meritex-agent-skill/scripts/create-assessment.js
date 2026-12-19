#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { MeritexClient, MeritexApiError } from './meritex-client.js';

/**
 * Validates an assessment configuration before sending to Meritex.
 * @param {object} config
 * @returns {{ valid: boolean, errors: string[], normalized: object }}
 */
export function validateAssessmentConfig(config = {}) {
  const errors = [];
  const title = typeof config.title === 'string' ? config.title.trim() : '';
  if (!title || title.length < 3 || title.length > 255) {
    errors.push('title must be a string between 3 and 255 characters.');
  }

  const durationMinutes = config.durationMinutes !== undefined ? Number(config.durationMinutes) : 60;
  if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 480) {
    errors.push('durationMinutes must be an integer between 5 and 480.');
  }

  const questionsConfig = config.questionsConfig ?? {};
  if (typeof questionsConfig !== 'object' || Array.isArray(questionsConfig)) {
    errors.push('questionsConfig must be a key-value object mapping domain slugs to question counts.');
  } else {
    for (const [domain, count] of Object.entries(questionsConfig)) {
      if (!Number.isInteger(count) || count < 0) {
        errors.push(`questionsConfig["${domain}"] must be a non-negative integer.`);
      }
    }
  }

  const thresholds = config.thresholds ?? { overall: 60 };
  if (typeof thresholds !== 'object' || Array.isArray(thresholds)) {
    errors.push('thresholds must be an object (e.g., { overall: 60 }).');
  } else {
    for (const [key, val] of Object.entries(thresholds)) {
      if (typeof val !== 'number' || val < 0 || val > 100) {
        errors.push(`thresholds["${key}"] must be a number between 0 and 100.`);
      }
    }
  }

  if (config.difficultyDistribution) {
    const validDiffs = new Set(['easy', 'medium', 'hard']);
    for (const [k, v] of Object.entries(config.difficultyDistribution)) {
      if (!validDiffs.has(k.toLowerCase())) {
        errors.push(`Invalid difficulty "${k}". Supported: easy, medium, hard.`);
      }
      if (!Number.isInteger(v) || v < 0) {
        errors.push(`difficultyDistribution["${k}"] must be a non-negative integer.`);
      }
    }
  }

  const normalized = {
    title,
    description: config.description?.trim() || '',
    instructions: config.instructions?.trim() || undefined,
    durationMinutes,
    questionsConfig,
    thresholds,
    ...(config.securityConfig ? { securityConfig: config.securityConfig } : {}),
    ...(Array.isArray(config.questionIds) && config.questionIds.length > 0 ? { questionIds: config.questionIds } : {}),
    ...(config.expiresAt ? { expiresAt: config.expiresAt } : {}),
    ...(config.availableFrom ? { availableFrom: config.availableFrom } : {}),
    ...(config.availableUntil ? { availableUntil: config.availableUntil } : {})
  };

  return { valid: errors.length === 0, errors, normalized };
}

/**
 * Validates and optionally creates an assessment in Meritex.
 * @param {object} config
 * @param {{ dryRun?: boolean, client?: MeritexClient }} [options]
 */
export async function createAssessment(config, options = {}) {
  const { valid, errors, normalized } = validateAssessmentConfig(config);
  if (!valid) {
    throw new MeritexApiError(`Invalid assessment configuration: ${errors.join(' ')}`, {
      status: 400,
      code: 'VALIDATION_ERROR',
      details: { errors }
    });
  }

  if (options.dryRun) {
    return {
      mode: 'dry_run',
      persisted: false,
      configuration: normalized,
      note: 'Configuration validated locally. No API call was made to Meritex.'
    };
  }

  const client = options.client ?? (await MeritexClient.fromEnv());
  const response = await client.createAssessment(normalized);
  return {
    mode: 'live',
    persisted: true,
    assessment: response.data
  };
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--dry-run') args.dryRun = true;
    else if (token === '--title') args.title = argv[++i];
    else if (token === '--description') args.description = argv[++i];
    else if (token === '--duration') args.durationMinutes = Number(argv[++i]);
    else if (token === '--questions-config') args.questionsConfig = JSON.parse(argv[++i]);
    else if (token === '--thresholds') args.thresholds = JSON.parse(argv[++i]);
    else if (token === '--json') Object.assign(args, JSON.parse(argv[++i]));
  }
  return args;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    try {
      const cli = parseCliArgs(process.argv.slice(2));
      const { dryRun, ...config } = cli;
      const result = await createAssessment(config, { dryRun });
      console.log(JSON.stringify({ success: true, ...result }, null, 2));
    } catch (err) {
      console.error(JSON.stringify({
        success: false,
        code: err.code || 'ERROR',
        status: err.status || 0,
        message: err.message,
        details: err.details || null
      }, null, 2));
      process.exit(1);
    }
  })();
}
