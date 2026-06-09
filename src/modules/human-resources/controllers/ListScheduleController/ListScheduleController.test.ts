import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/human-resources/factories/services/makeListScheduleService', () => ({
  makeListScheduleService: vi.fn(() => ({ execute: mockExecute })),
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

describe('GET /api/hr/schedules', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a lista de escalas', async () => {
      const schedules = [makeSchedule(), makeSchedule({ id: 'c3d4e5f6-a7b8-4012-8cde-123456789012' })];
      mockExecute.mockResolvedValue(schedules);

      const res = await request(app)
        .get('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it('deve retornar array vazio quando não há escalas', async () => {
      mockExecute.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('deve repassar staffId como string ao service', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/hr/schedules')
        .query({ staffId: STAFF_ID })
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ staffId: STAFF_ID }),
      );
    });

    it('deve converter date string para objeto Date ao repassar ao service', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/hr/schedules')
        .query({ date: '2026-06-15' })
        .set('Authorization', `Bearer ${makeToken()}`);

      const callArg = mockExecute.mock.calls[0][0];
      expect(callArg.date).toBeInstanceOf(Date);
      expect(callArg.date.toISOString()).toContain('2026-06-15');
    });

    it('deve usar string vazia como padrão para staffId quando não informado', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith(
        expect.objectContaining({ staffId: '' }),
      );
    });

    it('deve passar undefined como date quando não informado', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`);

      const callArg = mockExecute.mock.calls[0][0];
      expect(callArg.date).toBeUndefined();
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue([makeSchedule()]);

      const res = await request(app)
        .get('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body[0]).toHaveProperty('staff_id');
      expect(res.body[0]).toHaveProperty('start_time');
      expect(res.body[0]).toHaveProperty('end_time');
      expect(res.body[0]).toHaveProperty('is_confirmed');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/hr/schedules');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue([]);
      const res = await request(app)
        .get('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);
      expect(res.status).toBe(200);
    });

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/hr/schedules')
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
        .get('/api/hr/schedules')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
