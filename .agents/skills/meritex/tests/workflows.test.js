import test from 'node:test';
import assert from 'node:assert/strict';
import { MeritexClient, MeritexApiError } from '../scripts/meritex-client.js';
import { createAssessment } from '../scripts/create-assessment.js';
import { listAssessments } from '../scripts/list-assessments.js';
import { importOrPrepareQuestions } from '../scripts/generate-questions.js';
import { manageCandidateInvitations } from '../scripts/invite-candidates.js';
import { fetchResults } from '../scripts/fetch-results.js';
import { generateReport } from '../scripts/generate-report.js';

function mockResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    text: async () => JSON.stringify(body)
  };
}

test('Invalid assessment configuration: rejects short title and invalid duration', async () => {
  await assert.rejects(
    () => createAssessment({ title: 'AB', durationMinutes: 2, thresholds: { overall: 150 } }, { dryRun: true }),
    (err) => err instanceof MeritexApiError && err.code === 'VALIDATION_ERROR'
  );
});

test('Assessment creation: dry-run validates without API call; live persists via POST /assessments', async () => {
  const dry = await createAssessment(
    {
      title: 'Java Developer Assessment',
      durationMinutes: 60,
      questionsConfig: { java_core: 15, spring_boot: 15 },
      thresholds: { overall: 65 }
    },
    { dryRun: true }
  );
  assert.equal(dry.persisted, false);
  assert.equal(dry.mode, 'dry_run');

  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: 'recruiter-jwt',
    fetchImpl: async (url, init) => {
      assert.equal(url, 'http://localhost:5000/api/assessments');
      assert.equal(init.method, 'POST');
      const body = JSON.parse(init.body);
      assert.equal(body.title, 'Java Developer Assessment');
      return mockResponse(201, {
        success: true,
        data: { id: 'assess-1', title: body.title, durationMinutes: 60, status: 'active' }
      });
    }
  });

  const live = await createAssessment(
    {
      title: 'Java Developer Assessment',
      durationMinutes: 60,
      questionsConfig: { java_core: 15, spring_boot: 15 },
      thresholds: { overall: 65 }
    },
    { client }
  );
  assert.equal(live.persisted, true);
  assert.equal(live.assessment.id, 'assess-1');
});

test('Question generation: rejects descriptive questions and bulk-imports MCQs', async () => {
  await assert.rejects(
    () => importOrPrepareQuestions([{ questionText: 'Explain JVM' }], { questionType: 'descriptive' }),
    (err) => err instanceof MeritexApiError && err.code === 'UNSUPPORTED_CAPABILITY'
  );

  const calls = [];
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: 'recruiter-jwt',
    fetchImpl: async (url, init) => {
      calls.push({ url, method: init.method });
      if (url.endsWith('/questions/bulk')) {
        return mockResponse(201, { success: true, data: [{ id: 'q-1' }, { id: 'q-2' }] });
      }
      if (url.endsWith('/assessments/assess-1/questions')) {
        return mockResponse(200, { success: true, message: 'Questions assigned successfully' });
      }
      throw new Error(`Unexpected URL: ${url}`);
    }
  });

  const res = await importOrPrepareQuestions(
    [
      {
        domainName: 'Java',
        difficulty: 'easy',
        questionText: 'Which keyword defines an interface?',
        options: ['class', 'interface', 'struct', 'trait'],
        correctAnswer: 1
      },
      {
        domainName: 'Java',
        difficulty: 'hard',
        questionText: 'Which GC was introduced as default in Java 9?',
        options: ['CMS', 'G1GC', 'Serial', 'Parallel'],
        correctAnswer: 1
      }
    ],
    { save: true, assessmentId: 'assess-1', client }
  );

  assert.equal(res.persisted, true);
  assert.equal(res.assignedToAssessment, true);
  assert.equal(res.count, 2);
  assert.equal(calls.length, 2);
});

test('Candidate invitations: creates candidate and sends invitation email', async () => {
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: 'recruiter-jwt',
    fetchImpl: async (url) => {
      if (url.endsWith('/candidates')) {
        return mockResponse(201, {
          success: true,
          data: { id: 'cand-1', name: 'Alice', email: 'alice@example.com', status: 'pending', shareToken: 'tok-1' }
        });
      }
      if (url.endsWith('/assessments/assess-1/send-emails')) {
        return mockResponse(200, { success: true, message: 'Invitation emails: 1 sent successfully, 0 failed' });
      }
      throw new Error(`Unexpected URL: ${url}`);
    }
  });

  const res = await manageCandidateInvitations(
    {
      assessmentId: 'assess-1',
      candidates: [{ name: 'Alice', email: 'alice@example.com' }],
      sendEmails: ['alice@example.com']
    },
    { client }
  );

  assert.equal(res.registeredCount, 1);
  assert.equal(res.registeredCandidates[0].testPath, '/test/tok-1');
  assert.equal(res.emailDelivery.sent, true);
});

test('Result retrieval and recruitment report: computes real stats and separates AI recommendations', async () => {
  const client = new MeritexClient({
    baseUrl: 'http://localhost:5000/api',
    token: 'manager-jwt',
    fetchImpl: async (url) => {
      if (url.endsWith('/results/assessment/assess-1')) {
        return mockResponse(200, {
          success: true,
          data: [
            {
              candidateId: 'c-1',
              candidateName: 'Alice',
              assessmentTitle: 'Java Dev',
              overallScore: 85,
              passed: true,
              correctAnswers: 17,
              totalQuestions: 20,
              tabSwitchCount: 0,
              domainScores: { java_core: 90, spring_boot: 80 }
            },
            {
              candidateId: 'c-2',
              candidateName: 'Bob',
              assessmentTitle: 'Java Dev',
              overallScore: 50,
              passed: false,
              correctAnswers: 10,
              totalQuestions: 20,
              tabSwitchCount: 2,
              domainScores: { java_core: 60, spring_boot: 40 }
            }
          ]
        });
      }
      if (url.endsWith('/assessments')) {
        return mockResponse(200, {
          success: true,
          data: [{ id: 'assess-1', title: 'Java Dev', status: 'completed' }]
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    }
  });

  const listed = await listAssessments({ status: 'completed' }, { client });
  assert.equal(listed.total, 1);

  const fetched = await fetchResults({ assessmentId: 'assess-1' }, { client });
  assert.equal(fetched.statistics.totalCompleted, 2);
  assert.equal(fetched.statistics.averageScore, 67.5);
  assert.equal(fetched.statistics.passRatePercent, 50);

  const report = await generateReport({ assessmentId: 'assess-1', threshold: 65 }, { client });
  assert.equal(report.candidateRankings[0].candidateName, 'Alice');
  assert.equal(report.candidateRankings[1].analysis.weaknesses[0].domain, 'spring_boot');
  assert.ok(Array.isArray(report.aiGeneratedRecommendations));
  assert.ok(report.disclaimer.includes('System scores'));
});
