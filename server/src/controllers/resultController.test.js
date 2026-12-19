import { jest } from '@jest/globals';
import request from 'supertest';

// Mock database and models before importing app so no real DB connection is made
const mockQuery = jest.fn();
jest.unstable_mockModule('../config/database.js', () => ({
  default: { query: mockQuery, on: jest.fn(), end: jest.fn() },
  query: mockQuery,
  getClient: jest.fn()
}));

const mockGetUserRolesAndPermissions = jest.fn();
jest.unstable_mockModule('../rbac/permissionService.js', () => ({
  getUserRolesAndPermissions: mockGetUserRolesAndPermissions,
  hasPermission: (perms, p) => perms.includes(p) || perms.includes('all'),
  hasRole: (roles, r) => roles.includes(r) || roles.includes('SUPER_ADMIN')
}));

const mockFindCandidateById = jest.fn();
jest.unstable_mockModule('../models/Candidate.js', () => ({
  findCandidateById: mockFindCandidateById,
  createCandidate: jest.fn(),
  findCandidatesByAssessmentIds: jest.fn(),
  findCandidateByShareToken: jest.fn(),
  findCandidateByAssessmentAndEmail: jest.fn(),
  updateCandidateStatus: jest.fn(),
  deleteCandidate: jest.fn()
}));

const mockFindAssessmentById = jest.fn();
const mockFindAssessmentsRoleAware = jest.fn();
jest.unstable_mockModule('../models/Assessment.js', () => ({
  findAssessmentById: mockFindAssessmentById,
  findAssessmentsRoleAware: mockFindAssessmentsRoleAware,
  createAssessment: jest.fn(),
  updateAssessment: jest.fn(),
  deleteAssessment: jest.fn(),
  deleteAssessments: jest.fn(),
  getAssessmentQuestions: jest.fn(),
  assignQuestionsToAssessment: jest.fn()
}));

const mockFindResultByCandidateId = jest.fn();
const mockFindDetailedResponsesByCandidateId = jest.fn();
jest.unstable_mockModule('../models/Result.js', () => ({
  findResultByCandidateId: mockFindResultByCandidateId,
  findDetailedResponsesByCandidateId: mockFindDetailedResponsesByCandidateId,
  findResultsByAssessmentIds: jest.fn(),
  createResult: jest.fn()
}));

const { default: app } = await import('../app.js');
const { generateToken } = await import('../utils/jwtUtil.js');

describe('Result Controller Cross-Tenant & RBAC Security', () => {
  const tenantAToken = generateToken('user-a', 'tenant-a', ['role-recruiter'], 'manager-a');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/results/candidate/:candidateId blocks cross-tenant access (403)', async () => {
    mockGetUserRolesAndPermissions.mockResolvedValue({
      roles: ['ADMIN'],
      permissions: ['view_reports']
    });
    mockFindCandidateById.mockResolvedValue({
      id: 'cand-tenant-b',
      assessment_id: 'assess-tenant-b'
    });
    // findAssessmentById(..., 'tenant-a') returns null because assessment belongs to tenant-b
    mockFindAssessmentById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/results/candidate/cand-tenant-b')
      .set('Authorization', `Bearer ${tenantAToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(mockFindResultByCandidateId).not.toHaveBeenCalled();
  });

  test('GET /api/results/candidate/:candidateId/detailed blocks cross-tenant access (403)', async () => {
    mockGetUserRolesAndPermissions.mockResolvedValue({
      roles: ['RECRUITER'],
      permissions: ['view_reports']
    });
    mockFindCandidateById.mockResolvedValue({
      id: 'cand-tenant-b',
      assessment_id: 'assess-tenant-b'
    });
    mockFindAssessmentById.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/results/candidate/cand-tenant-b/detailed')
      .set('Authorization', `Bearer ${tenantAToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(mockFindDetailedResponsesByCandidateId).not.toHaveBeenCalled();
  });

  test('GET /api/results/candidate/:candidateId blocks missing view_reports permission (403)', async () => {
    mockGetUserRolesAndPermissions.mockResolvedValue({
      roles: ['CUSTOM_ROLE'],
      permissions: ['view_questions']
    });

    const res = await request(app)
      .get('/api/results/candidate/cand-1')
      .set('Authorization', `Bearer ${tenantAToken}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('view_reports');
  });

  test('GET /api/results/candidate/:candidateId allows authorized same-tenant access (200)', async () => {
    mockGetUserRolesAndPermissions.mockResolvedValue({
      roles: ['RECRUITER'],
      permissions: ['view_reports']
    });
    mockFindCandidateById.mockResolvedValue({
      id: 'cand-tenant-a',
      assessment_id: 'assess-tenant-a'
    });
    mockFindAssessmentById.mockResolvedValue({
      id: 'assess-tenant-a',
      tenant_id: 'tenant-a'
    });
    mockFindAssessmentsRoleAware.mockResolvedValue([{ id: 'assess-tenant-a' }]);
    mockFindResultByCandidateId.mockResolvedValue({
      id: 'res-1',
      candidate_id: 'cand-tenant-a',
      overall_score: '85.00',
      passed: true
    });

    const res = await request(app)
      .get('/api/results/candidate/cand-tenant-a')
      .set('Authorization', `Bearer ${tenantAToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.overall_score).toBe('85.00');
  });
});
