import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/exams/factories/services/makeCreateExamOrderService', () => ({
  makeCreateExamOrderService: vi.fn(() => ({ execute: mockExecute })),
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
const USER_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
const MEDICAL_RECORD_ID = 'c3d4e5f6-a7b8-4012-8cde-123456789012';
const EXAM_TYPE_ID = 'd4e5f6a7-b8c9-4123-9dea-234567890123';

function makeToken(role = 'DOCTOR', sub = USER_ID) {
  return jwt.sign({ sub, name: 'Dr. Test', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    medicalRecordId: MEDICAL_RECORD_ID,
    examTypeId: EXAM_TYPE_ID,
    ...overrides,
  };
}

function makeExamOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-order-001',
    medicalRecordId: MEDICAL_RECORD_ID,
    medicalRecord: null,
    requesterId: USER_ID,
    requester: null,
    examTypeId: EXAM_TYPE_ID,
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

describe('POST /api/exams/orders', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a solicitação de exame criada', async () => {
      mockExecute.mockResolvedValue(makeExamOrder());

      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: 'uuid-order-001',
        status: ExamOrderStatus.PENDING,
        priority: ExamPriority.ROUTINE,
      });
    });

    it('deve repassar userId do JWT, medicalRecordId, examTypeId e priority ao service', async () => {
      mockExecute.mockResolvedValue(makeExamOrder());

      await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken('DOCTOR', USER_ID)}`)
        .send(makeBody({ priority: ExamPriority.URGENT }));

      expect(mockExecute).toHaveBeenCalledWith({
        userId: USER_ID,
        medicalRecordId: MEDICAL_RECORD_ID,
        examTypeId: EXAM_TYPE_ID,
        priority: ExamPriority.URGENT,
        clinicalInfo: undefined,
      });
    });

    it('deve usar ROUTINE como priority padrão quando não informado', async () => {
      mockExecute.mockResolvedValue(makeExamOrder());

      await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ priority: ExamPriority.ROUTINE }),
      );
    });

    it('deve aceitar clinicalInfo como campo opcional', async () => {
      mockExecute.mockResolvedValue(makeExamOrder({ clinicalInfo: 'Paciente com febre há 3 dias' }));

      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ clinicalInfo: 'Paciente com febre há 3 dias' }));

      expect(res.status).toBe(201);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ clinicalInfo: 'Paciente com febre há 3 dias' }),
      );
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeExamOrder());

      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('medical_record_id');
      expect(res.body).toHaveProperty('requester_id');
      expect(res.body).toHaveProperty('exam_type_id');
      expect(res.body).toHaveProperty('clinical_info');
      expect(res.body).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post('/api/exams/orders')
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role DOCTOR', async () => {
      mockExecute.mockResolvedValue(makeExamOrder());
      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken('DOCTOR')}`)
        .send(makeBody());
      expect(res.status).toBe(201);
    });

    it.each(['ADMIN', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/exams/orders')
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Validação do body ─────────────────────────────────────────────────────
  describe('validação do body', () => {
    it('deve retornar 422 quando body está vazio', async () => {
      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando medicalRecordId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ medicalRecordId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'medicalRecordId' })]),
      );
    });

    it('deve retornar 422 quando examTypeId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ examTypeId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'examTypeId' })]),
      );
    });

    it('deve retornar 422 quando priority tem valor inválido', async () => {
      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ priority: 'INVALID_PRIORITY' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'priority' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando prontuário não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Prontuário'));

      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('EXAM_TYPE_INACTIVE', 'Tipo de exame inativo'),
      );

      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('EXAM_TYPE_INACTIVE');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/exams/orders')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
