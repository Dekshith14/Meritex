import * as Result from '../models/Result.js';
import * as Assessment from '../models/Assessment.js';
import * as Candidate from '../models/Candidate.js';
import { processAllExpiredTests } from './testController.js';

/**
 * Verifies that the authenticated user has tenant & role-hierarchy access to a candidate's assessment.
 * @returns {Promise<{ authorized: true } | { authorized: false, status: number, message: string }>}
 */
async function verifyCandidateResultAccess(auth, candidateId) {
    const candidate = await Candidate.findCandidateById(candidateId);
    if (!candidate) {
        return { authorized: false, status: 404, message: 'Candidate not found' };
    }

    const { userId, tenantId, roles, managerId } = auth;
    const isSuperAdmin = roles.includes('SUPER_ADMIN');
    const assessment = await Assessment.findAssessmentById(candidate.assessment_id, isSuperAdmin ? null : tenantId);
    if (!assessment) {
        return { authorized: false, status: 403, message: 'Access denied: Candidate does not belong to your organization' };
    }

    if (!isSuperAdmin && !roles.includes('ADMIN')) {
        const visibleAssessments = await Assessment.findAssessmentsRoleAware(userId, tenantId, roles, managerId);
        const canAccess = visibleAssessments.some(a => a.id === candidate.assessment_id);
        if (!canAccess) {
            return { authorized: false, status: 403, message: 'Access denied: Candidate assessment is outside your hierarchy scope' };
        }
    }

    return { authorized: true };
}

export const getResults = async (req, res, next) => {
    try {
        await processAllExpiredTests();
        const { userId, tenantId, roles, managerId } = req.auth;

        // 1. Get assessments visible to this user
        const assessments = await Assessment.findAssessmentsRoleAware(userId, tenantId, roles, managerId);
        const assessmentIds = assessments.map(a => a.id);

        if (assessmentIds.length === 0) {
            return res.json({
                success: true,
                data: []
            });
        }

        // 2. Get results for these assessments
        const results = await Result.findResultsByAssessmentIds(assessmentIds);

        res.json({
            success: true,
            data: results.map(r => ({
                id: r.id,
                candidateId: r.candidate_id,
                candidateName: r.candidate_name,
                candidateEmail: r.candidate_email,
                assessmentTitle: r.assessment_title,
                overallScore: r.overall_score,
                domainScores: r.domain_scores,
                passed: r.passed,
                submissionMode: r.submission_mode,
                totalQuestions: r.total_questions,
                attemptedQuestions: r.attempted_questions,
                correctAnswers: r.correct_answers,
                incorrectAnswers: r.incorrect_answers,
                unansweredQuestions: r.unanswered_questions,
                tabSwitchCount: r.tab_switch_count || 0,
                completedAt: r.completed_at,
                calculatedAt: r.calculated_at
            }))
        });
    } catch (error) {
        next(error);
    }
};

export const getResultByCandidate = async (req, res, next) => {
    try {
        const { candidateId } = req.params;
        const access = await verifyCandidateResultAccess(req.auth, candidateId);
        if (!access.authorized) {
            return res.status(access.status).json({
                success: false,
                message: access.message
            });
        }

        const result = await Result.findResultByCandidateId(candidateId);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Result not found'
            });
        }

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const getResultsByAssessment = async (req, res, next) => {
    try {
        await processAllExpiredTests();
        const { assessmentId } = req.params;
        const { tenantId, roles } = req.auth;
        const isSuperAdmin = roles.includes('SUPER_ADMIN');

        // Verify access
        const assessment = await Assessment.findAssessmentById(assessmentId, isSuperAdmin ? null : tenantId);
        if (!assessment) {
            return res.status(404).json({
                success: false,
                message: 'Assessment not found or access denied'
            });
        }

        const results = await Result.findResultsByAssessmentIds([assessmentId]);

        res.json({
            success: true,
            data: results.map(r => ({
                id: r.id,
                candidateId: r.candidate_id,
                candidateName: r.candidate_name,
                candidateEmail: r.candidate_email,
                assessmentTitle: r.assessment_title,
                overallScore: r.overall_score,
                domainScores: r.domain_scores,
                passed: r.passed,
                submissionMode: r.submission_mode,
                totalQuestions: r.total_questions,
                attemptedQuestions: r.attempted_questions,
                correctAnswers: r.correct_answers,
                incorrectAnswers: r.incorrect_answers,
                unansweredQuestions: r.unanswered_questions,
                tabSwitchCount: r.tab_switch_count || 0,
                completedAt: r.completed_at,
                calculatedAt: r.calculated_at
            }))
        });
    } catch (error) {
        next(error);
    }
};

export const getDetailedResult = async (req, res, next) => {
    try {
        const { candidateId } = req.params;
        const access = await verifyCandidateResultAccess(req.auth, candidateId);
        if (!access.authorized) {
            return res.status(access.status).json({
                success: false,
                message: access.message
            });
        }

        const responses = await Result.findDetailedResponsesByCandidateId(candidateId);

        res.json({
            success: true,
            data: responses.map(r => ({
                questionText: r.question_text,
                options: r.options,
                correctAnswer: r.correct_answer,
                selectedAnswer: r.selected_answer,
                domain: r.domain,
                difficulty: r.difficulty,
                answeredAt: r.answered_at,
                isAnswered: r.is_answered
            }))
        });
    } catch (error) {
        next(error);
    }
};
