import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/exams/factories/services/makeListExamTypeService', () => ({
  makeListExamTypeService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { examRouter } from '@/modules/exams/routes/exam.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { ExamCategory } from '@/modules/exams/entities/ExamType';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeExamType(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-type-001',
    name: 'Hemograma Completo',
    code: 'HEMO-001',
    category: ExamCategory.LABORATORY,
    maxReportDays: 2,
    referenceValues: null,
    isActive: true,
    examOrders: [],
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

describe('GET /api/exams/types', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a lista de tipos de exame', async () => {
      const types = [
        makeExamType(),
        makeExamType({ id: 'uuid-type-002', name: 'Raio-X Tórax', category: ExamCategory.IMAGING }),
      ];
      mockExecute.mockResolvedValue(types);

      const res = await request(app)
        .get('/api/exams/types')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toMatchObject({ id: 'uuid-type-001', name: 'Hemograma Completo' });
    });

    it('deve retornar array vazio quando não há tipos cadastrados', async () => {
      mockExecute.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/exams/types')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('deve repassar o filtro category ao service', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/exams/types')
        .query({ category: ExamCategory.LABORATORY })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ category: ExamCategory.LABORATORY });
    });

    it('deve usar string vazia como padrão para category quando não informado', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/exams/types')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith({ category: '' });
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue([makeExamType()]);

      const res = await request(app)
        .get('/api/exams/types')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body[0]).toHaveProperty('max_report_days');
      expect(res.body[0]).toHaveProperty('reference_values');
      expect(res.body[0]).toHaveProperty('is_active');
      expect(res.body[0]).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/exams/types');
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/exams/types')
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue([]);
        const res = await request(app)
          .get('/api/exams/types')
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(200);
      },
    );

    it('deve retornar 403 para role PATIENT', async () => {
      const res = await request(app)
        .get('/api/exams/types')
        .set('Authorization', `Bearer ${makeToken('PATIENT')}`);
      expect(res.status).toBe(403);
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .get('/api/exams/types')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
