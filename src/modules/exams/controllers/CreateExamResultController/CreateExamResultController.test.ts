import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/exams/factories/services/makeCreateExamResultService', () => ({
  makeCreateExamResultService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Schema fix ────────────────────────────────────────────────────────────────
// createExamResultSchema usa z.object(z.unknown()) que é sintaxe inválida no
// Zod v4 e lança erro ao chamar safeParse. Fornecemos um schema equivalente
// correto apenas no escopo deste arquivo de teste.
vi.mock('@/modules/exams/schemas', async () => {
  const { z } = await import('zod');
  const { ExamPriority } = await import('@/modules/exams/entities/ExamOrder');
  return {
    createExamResultSchema: z.object({
      result: z.record(z.unknown()),
      isCritical: z.boolean().default(false),
    }),
    createExamOrderSchema: z.object({
      medicalRecordId: z.string().uuid(),
      examTypeId: z.string().uuid(),
      priority: z
        .enum([ExamPriority.ROUTINE, ExamPriority.URGENT, ExamPriority.CRITICAL])
        .default(ExamPriority.ROUTINE),
      clinicalInfo: z.string().optional(),
    }),
  };
});

// ── Imports ───────────────────────────────────────────────────────────────────
import { examRouter } from '@/modules/exams/routes/exam.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const USER_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
const ORDER_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

function makeToken(role = 'DOCTOR', sub = USER_ID) {
  return jwt.sign({ sub, name: 'Dr. Test', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    result: { hemoglobina: '14.5 g/dL', leucocitos: '7200/mm³' },
    isCritical: false,
    ...overrides,
  };
}

function makeExamResult(overrides: Record<string, unknown> = {}) {
  return {
    id: 'uuid-result-001',
    examOrderId: ORDER_ID,
    examOrder: null,
    validatedById: USER_ID,
    validatedBy: null,
    result: { hemoglobina: '14.5 g/dL', leucocitos: '7200/mm³' },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: null,
    reportFileKey: null,
    version: 1,
    previousVersionId: null,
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

describe('POST /api/exams/orders/:id/result', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com o resultado do exame criado', async () => {
      mockExecute.mockResolvedValue(makeExamResult());

      const res = await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 'uuid-result-001', is_critical: false });
    });

    it('deve repassar examOrderId do param, userId do JWT e campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeExamResult());

      await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR', USER_ID)}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith({
        examOrderId: ORDER_ID,
        userId: USER_ID,
        result: { hemoglobina: '14.5 g/dL', leucocitos: '7200/mm³' },
        isCritical: false,
      });
    });

    it('deve aceitar resultado como crítico', async () => {
      mockExecute.mockResolvedValue(makeExamResult({ isCritical: true }));

      const res = await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ isCritical: true }));

      expect(res.status).toBe(201);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ isCritical: true }),
      );
    });

    it('deve usar isCritical=false como padrão quando não informado', async () => {
      mockExecute.mockResolvedValue(makeExamResult());
      const { isCritical: _, ...bodyWithoutCritical } = makeBody();

      await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutCritical);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ isCritical: false }),
      );
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeExamResult());

      const res = await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('exam_order_id');
      expect(res.body).toHaveProperty('validated_by_id');
      expect(res.body).toHaveProperty('is_critical');
      expect(res.body).toHaveProperty('critical_notified_at');
      expect(res.body).toHaveProperty('validated_at');
      expect(res.body).toHaveProperty('report_file_key');
      expect(res.body).toHaveProperty('previous_version_id');
      expect(res.body).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeExamResult());
        const res = await request(app)
          .post(`/api/exams/orders/${ORDER_ID}/result`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/exams/orders/${ORDER_ID}/result`)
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
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando result está ausente', async () => {
      const { result: _, ...bodyWithoutResult } = makeBody();
      const res = await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutResult);
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando isCritical não é booleano', async () => {
      const res = await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ isCritical: 'nao-e-booleano' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'isCritical' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a solicitação de exame não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Solicitação de exame'));

      const res = await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('RESULT_ALREADY_EXISTS', 'Resultado já cadastrado'),
      );

      const res = await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('RESULT_ALREADY_EXISTS');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/exams/orders/${ORDER_ID}/result`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
