import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medical-records/factories/services/makeAddMedicalEntryService', () => ({
  makeAddMedicalEntryService: vi.fn(() => ({ execute: mockExecute })),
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
const USER_ID = 'f6a7b8c9-d0e1-4345-9bfa-456789012345';

function makeToken(role = 'DOCTOR', sub = USER_ID) {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    type: EntryType.CLINICAL_EVOLUTION,
    content: 'Paciente apresenta melhora clínica significativa após tratamento.',
    ...overrides,
  };
}

function makeEntry(overrides: Record<string, unknown> = {}) {
  return {
    id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    medicalRecordId: MEDICAL_RECORD_ID,
    medicalRecord: null,
    authorId: USER_ID,
    author: null,
    type: EntryType.CLINICAL_EVOLUTION,
    content: 'Paciente apresenta melhora clínica significativa após tratamento.',
    cid10: null,
    signedAt: null,
    signatureHash: null,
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

describe('POST /api/medical-records/:id/entries', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a entrada criada', async () => {
      mockExecute.mockResolvedValue(makeEntry());

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        type: EntryType.CLINICAL_EVOLUTION,
        medical_record_id: MEDICAL_RECORD_ID,
      });
    });

    it('deve repassar medicalRecordId, userId e role do JWT ao service', async () => {
      mockExecute.mockResolvedValue(makeEntry());

      await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR', USER_ID)}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          medicalRecordId: MEDICAL_RECORD_ID,
          userId: USER_ID,
          role: 'DOCTOR',
          type: EntryType.CLINICAL_EVOLUTION,
        }),
      );
    });

    it.each([
      EntryType.CLINICAL_EVOLUTION,
      EntryType.ANAMNESIS,
      EntryType.PHYSICAL_EXAM,
      EntryType.PROCEDURE,
      EntryType.OBSERVATION,
    ])('deve aceitar type "%s"', async (type) => {
      mockExecute.mockResolvedValue(makeEntry({ type }));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ type }));

      expect(res.status).toBe(201);
    });

    it('deve aceitar cid10 como campo opcional', async () => {
      mockExecute.mockResolvedValue(makeEntry({ cid10: 'J18.9' }));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ cid10: 'J18.9' }));

      expect(res.status).toBe(201);
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeEntry());

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('medical_record_id');
      expect(res.body).toHaveProperty('author_id');
      expect(res.body).toHaveProperty('signed_at');
      expect(res.body).toHaveProperty('signature_hash');
      expect(res.body).toHaveProperty('is_amended');
      expect(res.body).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it.each(['ADMIN', 'DOCTOR', 'NURSE'] as const)(
      'deve permitir role "%s"',
      async (role) => {
        mockExecute.mockResolvedValue(makeEntry());
        const res = await request(app)
          .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
          .set('Authorization', `Bearer ${makeToken(role)}`)
          .send(makeBody());
        expect(res.status).toBe(201);
      },
    );

    it.each(['PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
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
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando type tem valor inválido', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ type: 'TIPO_INVALIDO' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'type' })]),
      );
    });

    it('deve retornar 422 quando content tem menos de 10 caracteres', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ content: 'Curto.' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'content' })]),
      );
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o prontuário não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Prontuário'));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/entries`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
