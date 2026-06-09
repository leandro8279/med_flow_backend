import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medical-records/factories/services/makeAddMedicalEntryAmendmentService', () => ({
  makeAddMedicalEntryAmendmentService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { medicalRecordRouter } from '@/modules/medical-records/routes/medical-record.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const MEDICAL_RECORD_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const ENTRY_ID = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
const USER_ID = 'f6a7b8c9-d0e1-4345-9bfa-456789012345';

function makeToken(role = 'DOCTOR', sub = USER_ID) {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    content: 'Correção: paciente relatou alergia a penicilina que não foi registrada na entrada original.',
    ...overrides,
  };
}

function makeAmendment(overrides: Record<string, unknown> = {}) {
  return {
    id: 'c3d4e5f6-a7b8-4012-8cde-123456789012',
    entryId: ENTRY_ID,
    entry: null,
    authorId: USER_ID,
    author: null,
    content: 'Correção: paciente relatou alergia a penicilina que não foi registrada na entrada original.',
    createdAt: new Date('2026-06-09'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/medical-records', medicalRecordRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/medical-records/:id/entries/:entryId/amendments', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a emenda criada', async () => {
      mockExecute.mockResolvedValue(makeAmendment());

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ entry_id: ENTRY_ID, author_id: USER_ID });
    });

    it('deve repassar entryId do param, userId do JWT e content ao service', async () => {
      mockExecute.mockResolvedValue(makeAmendment());

      await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR', USER_ID)}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith({
        entryId: ENTRY_ID,
        userId: USER_ID,
        content: makeBody().content,
      });
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeAmendment());

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('entry_id');
      expect(res.body).toHaveProperty('author_id');
      expect(res.body).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['DOCTOR', 'NURSE'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeAmendment());
        const res = await request(app)
          .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['ADMIN', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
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
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando content tem menos de 10 caracteres', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ content: 'Curto.' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'content' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a entrada não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Entrada'));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('ENTRY_NOT_SIGNED', 'Entrada médica precisa ser assinada antes de emendar'),
      );

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('ENTRY_NOT_SIGNED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/amendments`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
