#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { MeritexClient, MeritexApiError } from './meritex-client.js';

const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);

/**
 * Validates and normalizes MCQ questions for Meritex.
 * Explicitly rejects descriptive/open-ended questions (unsupported by Meritex schema).
 * @param {Array<object>} questions
 * @param {{ questionType?: string }} [opts]
 * @returns {Array<object>}
 */
export function validateQuestions(questions, opts = {}) {
  if (opts.questionType && opts.questionType.toLowerCase() !== 'mcq') {
    throw new MeritexApiError(
      `Question type "${opts.questionType}" is not supported by Meritex. The Meritex backend only supports multiple-choice questions (MCQ) with an options array and integer correctAnswer index.`,
      { status: 400, code: 'UNSUPPORTED_CAPABILITY' }
    );
  }

  if (!Array.isArray(questions) || questions.length === 0) {
    throw new MeritexApiError('questions must be a non-empty array of MCQ objects.', {
      status: 400,
      code: 'VALIDATION_ERROR'
    });
  }

  return questions.map((q, idx) => {
    const questionText = (q.questionText || q.question_text || '').trim();
    if (!questionText) {
      throw new MeritexApiError(`Question at index ${idx} is missing questionText.`, {
        status: 400,
        code: 'VALIDATION_ERROR'
      });
    }

    if (!Array.isArray(q.options) || q.options.length < 2) {
      throw new MeritexApiError(`Question at index ${idx} must have at least 2 options.`, {
        status: 400,
        code: 'VALIDATION_ERROR'
      });
    }

    const correctAnswer = q.correctAnswer !== undefined ? q.correctAnswer : q.correct_answer;
    if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= q.options.length) {
      throw new MeritexApiError(
        `Question at index ${idx} has invalid correctAnswer (${correctAnswer}). Must be a 0-based index into options.`,
        { status: 400, code: 'VALIDATION_ERROR' }
      );
    }

    const difficulty = (q.difficulty || 'medium').toLowerCase().trim();
    if (!VALID_DIFFICULTIES.has(difficulty)) {
      throw new MeritexApiError(
        `Question at index ${idx} has invalid difficulty "${q.difficulty}". Allowed: easy, medium, hard.`,
        { status: 400, code: 'VALIDATION_ERROR' }
      );
    }

    if (!q.domain && !q.domainId && !q.domain_id && !q.domainName) {
      throw new MeritexApiError(
        `Question at index ${idx} must specify domain, domainId, or domainName.`,
        { status: 400, code: 'VALIDATION_ERROR' }
      );
    }

    return {
      ...(q.domain ? { domain: q.domain } : {}),
      ...(q.domainId || q.domain_id ? { domainId: q.domainId || q.domain_id } : {}),
      ...(q.domainName ? { domainName: q.domainName } : {}),
      questionText,
      options: q.options.map(String),
      correctAnswer,
      difficulty
    };
  });
}

/**
 * Validates MCQ questions and optionally saves them to Meritex via POST /questions/bulk.
 * @param {Array<object>} questions
 * @param {{ save?: boolean, assessmentId?: string, questionType?: string, client?: MeritexClient }} [options]
 */
export async function importOrPrepareQuestions(questions, options = {}) {
  const normalized = validateQuestions(questions, { questionType: options.questionType });

  if (!options.save) {
    return {
      mode: 'prepared',
      persisted: false,
      count: normalized.length,
      questions: normalized,
      note: 'Questions validated and formatted for Meritex. Pass save=true to persist to the question bank.'
    };
  }

  const client = options.client ?? (await MeritexClient.fromEnv());
  const bulkRes = await client.bulkCreateQuestions(normalized);
  const created = bulkRes.data || [];

  let assignedToAssessment = false;
  if (options.assessmentId && Array.isArray(created) && created.length > 0) {
    const questionIds = created.map((q) => q.id).filter(Boolean);
    if (questionIds.length > 0) {
      await client.assignQuestionsToAssessment(options.assessmentId, questionIds);
      assignedToAssessment = true;
    }
  }

  return {
    mode: 'saved',
    persisted: true,
    count: created.length,
    assignedToAssessment,
    questionIds: created.map((q) => q.id).filter(Boolean)
  };
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--save') args.save = true;
    else if (token === '--assessment-id') args.assessmentId = argv[++i];
    else if (token === '--type') args.questionType = argv[++i];
    else if (token === '--json') args.questions = JSON.parse(argv[++i]);
  }
  return args;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    try {
      const cli = parseCliArgs(process.argv.slice(2));
      const result = await importOrPrepareQuestions(cli.questions || [], {
        save: cli.save,
        assessmentId: cli.assessmentId,
        questionType: cli.questionType
      });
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
