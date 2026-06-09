import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/human-resources/factories/services/makeCreateScheduleService', () => ({
  makeCreateScheduleService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { humanResourcesRouter } from '@/modules/human-resources/routes/human-resource.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { ScheduleType } from '@/modules/human-resources/entities/Schedule';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';
const STAFF_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeBody(overrides: Record<string, unknown> = {}) {
  return {
    staffId: STAFF_ID,
    date: '2026-06-15',
    startTime: '07:00',
    endTime: '19:00',
    ...overrides,
  };
}

function makeSchedule(overrides: Record<string, unknown> = {}) {
  return {
    id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    staffId: STAFF_ID,
    staff: null,
    date: new Date('2026-06-15'),
    startTime: '07:00',
    endTime: '19:00',
    type: ScheduleType.REGULAR,
    isConfirmed: false,
    swappedWith: null,
    metadata: null,
    createdAt: new Date('2026-06-09'),
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/hr', humanResourcesRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('POST /api/hr/schedules', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 201 com a escala criada', async () => {
      mockExecute.mockResolvedValue(makeSchedule());

      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        staff_id: STAFF_ID,
        start_time: '07:00',
        end_time: '19:00',
      });
    });

    it('deve repassar todos os campos do body ao service', async () => {
      mockExecute.mockResolvedValue(makeSchedule({ type: ScheduleType.ON_CALL }));

      await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ type: ScheduleType.ON_CALL }));

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: STAFF_ID,
          date: '2026-06-15',
          startTime: '07:00',
          endTime: '19:00',
          type: ScheduleType.ON_CALL,
        }),
      );
    });

    it('deve usar REGULAR como type padrão quando não informado', async () => {
      mockExecute.mockResolvedValue(makeSchedule());
      const { type: _, ...bodyWithoutType } = makeBody();

      await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(bodyWithoutType);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ type: ScheduleType.REGULAR }),
      );
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue(makeSchedule());

      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.body).toHaveProperty('staff_id');
      expect(res.body).toHaveProperty('start_time');
      expect(res.body).toHaveProperty('end_time');
      expect(res.body).toHaveProperty('is_confirmed');
      expect(res.body).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).post('/api/hr/schedules').send(makeBody());
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue(makeSchedule());
      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`)
        .send(makeBody());
      expect(res.status).toBe(201);
    });

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .post('/api/hr/schedules')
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
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando staffId não é UUID válido', async () => {
      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ staffId: 'nao-e-uuid' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'staffId' })]),
      );
    });

    it('deve retornar 422 quando date não está no formato YYYY-MM-DD', async () => {
      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ date: '15/06/2026' }));
      expect(res.status).toBe(422);
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'date' })]),
      );
    });

    it('deve retornar 422 quando startTime não está no formato HH:MM', async () => {
      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ startTime: '7:00' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando endTime não está no formato HH:MM', async () => {
      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ endTime: '19h00' }));
      expect(res.status).toBe(422);
    });

    it('deve retornar 422 quando type tem valor inválido', async () => {
      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody({ type: 'TURNO_INVALIDO' }));
      expect(res.status).toBe(422);
    });

    it('não deve chamar o service quando o body é inválido', async () => {
      await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send({});
      expect(mockExecute).not.toHaveBeenCalled();
    });
  });

  // ── Erros do service ──────────────────────────────────────────────────────
  describe('erros propagados pelo service', () => {
    it('deve retornar 404 quando o funcionário não existe', async () => {
      const { NotFoundError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(new NotFoundError('Funcionário'));

      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(404);
    });

    it('deve retornar 422 quando o service lança BusinessRuleError', async () => {
      const { BusinessRuleError } = await import('@/shared/errors/AppError');
      mockExecute.mockRejectedValue(
        new BusinessRuleError('SCHEDULE_CONFLICT', 'Funcionário já possui escala neste dia'),
      );

      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('SCHEDULE_CONFLICT');
    });

    it('deve retornar 500 para erros inesperados', async () => {
      mockExecute.mockRejectedValue(new Error('DB error'));

      const res = await request(app)
        .post('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`)
        .send(makeBody());

      expect(res.status).toBe(500);
    });
  });
});
