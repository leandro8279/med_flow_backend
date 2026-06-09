import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/patients/factories/services/makeGetTimelinePatientService', () => ({
  makeGetTimelinePatientService: vi.fn(() => ({ execute: mockExecute })),
}));

vi.mock('@/modules/audit-logs/factories/repositories/makeAuditLogsRepository', () => ({
  makeAuditLogsRepository: vi.fn(() => ({ create: vi.fn().mockResolvedValue(undefined) })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { patientRouter } from '@/modules/patients/routes/patient.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const PATIENT_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeTimelineEntry(overrides: Record<string, unknown> = {}) {
  return {
    type: 'APPOINTMENT',
    occurredAt: new Date('2026-05-01T10:00:00.000Z'),
    data: {},
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/patients', patientRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/patients/:id/timeline', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com dados paginados da timeline', async () => {
      const results = [makeTimelineEntry(), makeTimelineEntry({ type: 'ALLERGY' })];
      mockExecute.mockResolvedValue({ results, total: 2 });

      const res = await request(app)
        .get(`/api/patients/${PATIENT_ID}/timeline`)
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toMatchObject({
        total: 2,
        page: 1,
        has_next: false,
        has_prev: false,
        total_pages: 1,
      });
    });

    it('deve repassar patientId, role, userId, page e limit ao service', async () => {
      mockExecute.mockResolvedValue({ results: [], total: 0 });

      await request(app)
        .get(`/api/patients/${PATIENT_ID}/timeline`)
        .query({ page: '2', limit: '5' })
        .set('Authorization', `Bearer ${makeToken('DOCTOR', 'uuid-doctor-001')}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: PATIENT_ID,
          role: 'DOCTOR',
          userId: 'uuid-doctor-001',
          page: 2,
          limit: 5,
        }),
      );
    });

    it('deve repassar o filtro types ao service', async () => {
      mockExecute.mockResolvedValue({ results: [], total: 0 });

      await request(app)
        .get(`/api/patients/${PATIENT_ID}/timeline`)
        .query({ types: 'APPOINTMENT,ALLERGY' })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ types: 'APPOINTMENT,ALLERGY' }),
      );
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get(`/api/patients/${PATIENT_ID}/timeline`);
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'PATIENT'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue({ results: [], total: 0 });
        const res = await request(app)
          .get(`/api/patients/${PATIENT_ID}/timeline`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['RECEPTIONIST', 'PHARMACIST', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get(`/api/patients/${PATIENT_ID}/timeline`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o paciente não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Paciente'));

      const res = await request(app)
        .get(`/api/patients/${PATIENT_ID}/timeline`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 403 quando o service lança ForbiddenError', async () => {
      const { ForbiddenError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new ForbiddenError('Acesso negado à timeline'));

      const res = await request(app)
        .get(`/api/patients/${PATIENT_ID}/timeline`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(403);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get(`/api/patients/${PATIENT_ID}/timeline`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
