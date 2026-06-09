import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/exams/factories/services/makeListExamOrderService', () => ({
  makeListExamOrderService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { examRouter } from '@/modules/exams/routes/exam.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { ExamOrderStatus, ExamPriority } from '@/modules/exams/entities/ExamOrder';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const MEDICAL_RECORD_ID = 'c3d4e5f6-a7b8-4012-8cde-123456789012';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeExamOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-order-001',
    medicalRecordId: MEDICAL_RECORD_ID,
    medicalRecord: null,
    requesterId: 'uuid-doctor-001',
    requester: null,
    examTypeId: 'uuid-type-001',
    examType: null,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.PENDING,
    clinicalInfo: null,
    deadline: null,
    result: null,
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/exams', examRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/exams/orders', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a lista de solicitações de exame', async () => {
      const orders = [
        makeExamOrder(),
        makeExamOrder({ id: 'uuid-order-002', status: ExamOrderStatus.IN_PROGRESS }),
      ];
      mockExecute.mockResolvedValue(orders);

      const res = await request(app)
        .get('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toMatchObject({ id: 'uuid-order-001' });
    });

    it('deve retornar array vazio quando não há solicitações', async () => {
      mockExecute.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('deve repassar filtros status e medicalRecordId ao service', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/exams/orders')
        .query({ status: ExamOrderStatus.PENDING, medicalRecordId: MEDICAL_RECORD_ID })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({
        status: ExamOrderStatus.PENDING,
        medicalRecordId: MEDICAL_RECORD_ID,
      });
    });

    it('deve usar strings vazias como padrão para status e medicalRecordId quando não informados', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ status: '', medicalRecordId: '' });
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue([makeExamOrder()]);

      const res = await request(app)
        .get('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body[0]).toHaveProperty('medical_record_id');
      expect(res.body[0]).toHaveProperty('requester_id');
      expect(res.body[0]).toHaveProperty('exam_type_id');
      expect(res.body[0]).toHaveProperty('clinical_info');
      expect(res.body[0]).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/exams/orders');
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/exams/orders')
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue([]);
        const res = await request(app)
          .get('/api/exams/orders')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it.each(['PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/exams/orders')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
