import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medical-records/factories/services/makeSignMedicalEntryService', () => ({
  makeSignMedicalEntryService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { medicalRecordRouter } from '@/modules/medical-records/routes/medical-record.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { EntryType } from '@/modules/medical-records/entities/MedicalEntry';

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

function makeEntry(overrides: Record<string, unknown> = {}) {
  return {
    id: ENTRY_ID,
    medicalRecordId: MEDICAL_RECORD_ID,
    medicalRecord: null,
    authorId: USER_ID,
    author: null,
    type: EntryType.CLINICAL_EVOLUTION,
    content: 'Paciente apresenta melhora clínica significativa após tratamento.',
    cid10: null,
    signedAt: new Date('2026-06-09T10:30:00.000Z'),
    signatureHash: 'sha256-abc123',
    isAmended: false,
    amendments: [],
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

describe('POST /api/medical-records/:id/entries/:entryId/sign', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a entrada assinada', async () => {
      mockExecute.mockResolvedValue(makeEntry());

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: ENTRY_ID,
        signature_hash: 'sha256-abc123',
      });
    });

    it('deve repassar entryId do param e userId do JWT ao service', async () => {
      mockExecute.mockResolvedValue(makeEntry());

      await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR', USER_ID)}`);

      expect(mockExecute).toHaveBeenCalledWith({ entryId: ENTRY_ID, userId: USER_ID });
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeEntry());

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body).toHaveProperty('medical_record_id');
      expect(res.body).toHaveProperty('author_id');
      expect(res.body).toHaveProperty('signed_at');
      expect(res.body).toHaveProperty('signature_hash');
      expect(res.body).toHaveProperty('is_amended');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`);
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`)
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role DOCTOR', async () => {
      mockExecute.mockResolvedValue(makeEntry());
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR')}`);
      expect(res.status).toBe(200);
    });

    it.each(['ADMIN', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`)
          .set('Authorization', `Bearer ${makeToken(role)}`);
        expect(res.status).toBe(403);
      },
    );
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando a entrada não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Entrada'));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('ALREADY_SIGNED', 'Entrada médica já foi assinada'),
      );

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('ALREADY_SIGNED');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries/${ENTRY_ID}/sign`)
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
    });
  });
});
