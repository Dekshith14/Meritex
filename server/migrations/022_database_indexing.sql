-- Migration 022: Database Indexing Optimization
-- Adds essential indexes on frequently queried foreign keys, search filters, and status flags

-- 1. Assessments indexes
CREATE INDEX IF NOT EXISTS idx_assessments_status ON assessments(status);
CREATE INDEX IF NOT EXISTS idx_assessments_tenant ON assessments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_assessments_share_token ON assessments(share_token);
CREATE INDEX IF NOT EXISTS idx_assessments_created_at ON assessments(created_at DESC);

-- 2. Candidates indexes
CREATE INDEX IF NOT EXISTS idx_candidates_assessment ON candidates(assessment_id);
CREATE INDEX IF NOT EXISTS idx_candidates_share_token ON candidates(share_token);
CREATE INDEX IF NOT EXISTS idx_candidates_status ON candidates(status);
CREATE INDEX IF NOT EXISTS idx_candidates_email ON candidates(email);

-- 3. Questions indexes
CREATE INDEX IF NOT EXISTS idx_questions_domain_id ON questions(domain_id);
CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_tenant_id ON questions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_questions_deleted_at ON questions(deleted_at);

-- 4. Candidate Responses & Violations
CREATE INDEX IF NOT EXISTS idx_responses_candidate ON responses(candidate_id);
CREATE INDEX IF NOT EXISTS idx_responses_question ON responses(question_id);
CREATE INDEX IF NOT EXISTS idx_violations_candidate_time ON test_violations(candidate_id, timestamp DESC);
