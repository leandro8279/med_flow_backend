import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/medical-records/factories/services/makeAddPrescriptionService', () => ({
  makeAddPrescriptionService: vi.fn(() => ({ execute: mockExecute })),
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
const MEDICATION_ID = 'e5f6a7b8-c9d0-4234-8aef-345678901234';
const USER_ID = 'f6a7b8c9-d0e1-4345-9bfa-456789012345';

function makeToken(role = 'DOCTOR', sub = USER_ID) {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeItem(overrides: Record<string, unknown> = {}) {
  return {
    medicationId: MEDICATION_ID,
    dosage: '500mg',
    frequency: 'De 8 em 8 horas',
    quantity: 21,
    ...overrides,
  };
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    cid10: 'J18.9',
    items: [makeItem()],
    ...overrides,
  };
}

function makePrescriptionItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'c3d4e5f6-a7b8-4012-8cde-123456789012',
    prescriptionId: 'd4e5f6a7-b8c9-4123-9dea-234567890123',
    prescription: null,
    medicationId: MEDICATION_ID,
    medication: null,
    dosage: '500mg',
    frequency: 'De 8 em 8 horas',
    duration: null,
    instructions: null,
    quantity: 21,
    ...overrides,
  };
}

function makePrescription(overrides: Record<string, unknown> = {}) {
  return {
    id: 'd4e5f6a7-b8c9-4123-9dea-234567890123',
    medicalRecordId: MEDICAL_RECORD_ID,
    medicalRecord: null,
    prescriberId: USER_ID,
    prescriber: null,
    cid10: 'J18.9',
    isActive: true,
    validUntil: null,
    isControlled: false,
    notes: null,
    items: [makePrescriptionItem()],
    dispensations: [],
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

describe('POST /api/medical-records/:id/prescriptions', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a prescrição criada', async () => {
      mockExecute.mockResolvedValue(makePrescription());

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        medical_record_id: MEDICAL_RECORD_ID,
        cid10: 'J18.9',
        is_active: true,
      });
    });

    it('deve repassar medicalRecordId, userId do JWT e todos os campos ao service', async () => {
      mockExecute.mockResolvedValue(makePrescription());

      await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR', USER_ID)}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          medicalRecordId: MEDICAL_RECORD_ID,
          userId: USER_ID,
          cid10: 'J18.9',
          items: [expect.objectContaining({ medicationId: MEDICATION_ID })],
        }),
      );
    });

    it('deve usar isControlled=false como padrão quando não informado', async () => {
      mockExecute.mockResolvedValue(makePrescription());

      await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ isControlled: false }),
      );
    });

    it('deve aceitar prescrição controlada com validUntil', async () => {
      mockExecute.mockResolvedValue(makePrescription({ isControlled: true }));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ isControlled: true, validUntil: '2026-12-31T00:00:00.000Z' }));

      expect(res.status).toBe(201);
    });

    it('deve aceitar múltiplos itens na prescrição', async () => {
      const secondMedId = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
      mockExecute.mockResolvedValue(makePrescription());

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ items: [makeItem(), makeItem({ medicationId: secondMedId, dosage: '250mg' })] }));

      expect(res.status).toBe(201);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ items: expect.arrayContaining([expect.objectContaining({ dosage: '250mg' })]) }),
      );
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makePrescription());

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('medical_record_id');
      expect(res.body).toHaveProperty('prescriber_id');
      expect(res.body).toHaveProperty('is_active');
      expect(res.body).toHaveProperty('valid_until');
      expect(res.body).toHaveProperty('is_controlled');
      expect(res.body).toHaveProperty('created_at');
      expect(res.body.items[0]).toHaveProperty('prescription_id');
      expect(res.body.items[0]).toHaveProperty('medication_id');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role DOCTOR', async () => {
      mockExecute.mockResolvedValue(makePrescription());
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken('DOCTOR')}`)
        .send(makeBody());
      expect(res.status).toBe(201);
    });

    it.each(['ADMIN', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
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
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando cid10 tem menos de 3 caracteres', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ cid10: 'AB' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'cid10' })]),
      );
    });

    it('deve retornar 422 quando items está vazio', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ items: [] }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'items' })]),
      );
    });

    it('deve retornar 422 quando medicationId de um item não é UUID válido', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ items: [makeItem({ medicationId: 'nao-e-uuid' })] }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando quantity de um item é menor que 1', async () => {
      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ items: [makeItem({ quantity: 0 })] }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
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
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 404 quando o medicamento não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Medicamento'));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('MEDICATION_INACTIVE', 'Medicamento inativo não pode ser prescrito'),
      );

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('MEDICATION_INACTIVE');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post(`/api/medical-records/${MEDICAL_RECORD_ID}/prescriptions`)
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
