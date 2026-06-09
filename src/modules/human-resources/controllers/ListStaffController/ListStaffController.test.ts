import 'reflect-metadata';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────
const { mockExecute } = vi.hoisted(() => ({ mockExecute: vi.fn() }));

vi.mock('@/modules/human-resources/factories/services/makeListStaffService', () => ({
  makeListStaffService: vi.fn(() => ({ execute: mockExecute })),
}));

// ── Imports ───────────────────────────────────────────────────────────────────
import { humanResourcesRouter } from '@/modules/human-resources/routes/human-resource.route';
import { errorMiddleware } from '@/shared/infra/http/middlewares/error.middleware';
import { ContractType } from '@/modules/human-resources/entities/Staff';

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// ── Helpers ───────────────────────────────────────────────────────────────────

const JWT_SECRET = 'integration-test-secret';

function makeToken(role = 'ADMIN', sub = 'uuid-user-001') {
  return jwt.sign({ sub, name: 'Test User', role }, JWT_SECRET, { expiresIn: '1h' });
}

function makeStaff(overrides: Record<string, unknown> = {}) {
  return {
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    userId: 'f6a7b8c9-d0e1-4345-9bfa-456789012345',
    user: null,
    department: 'Cardiologia',
    position: 'Médico',
    contractType: ContractType.CLT,
    weeklyHours: 40,
    hiredAt: new Date('2024-01-15'),
    terminatedAt: null,
    createdAt: new Date('2024-01-15'),
    schedules: [],
    leaves: [],
    ...overrides,
  };
}

// ── App ───────────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/hr', humanResourcesRouter);
app.use(errorMiddleware);

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('GET /api/hr/staff', () => {
  beforeAll(() => {
    process.env['JWT_SECRET'] = JWT_SECRET;
  });

  beforeEach(() => {
    mockExecute.mockReset();
  });

  // ── Sucesso ───────────────────────────────────────────────────────────────
  describe('quando a requisição é válida', () => {
    it('deve retornar 200 com a lista de funcionários', async () => {
      const staff = [makeStaff(), makeStaff({ id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901', department: 'UTI' })];
      mockExecute.mockResolvedValue(staff);

      const res = await request(app)
        .get('/api/hr/staff')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toMatchObject({ department: 'Cardiologia', position: 'Médico' });
    });

    it('deve retornar array vazio quando não há funcionários', async () => {
      mockExecute.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/hr/staff')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('deve chamar o service sem parâmetros', async () => {
      mockExecute.mockResolvedValue([]);

      await request(app)
        .get('/api/hr/staff')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(mockExecute).toHaveBeenCalledWith();
    });

    it('deve serializar os campos em snake_case na resposta', async () => {
      mockExecute.mockResolvedValue([makeStaff()]);

      const res = await request(app)
        .get('/api/hr/staff')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.body[0]).toHaveProperty('user_id');
      expect(res.body[0]).toHaveProperty('contract_type');
      expect(res.body[0]).toHaveProperty('weekly_hours');
      expect(res.body[0]).toHaveProperty('hired_at');
      expect(res.body[0]).toHaveProperty('created_at');
    });
  });

  // ── Autenticação ──────────────────────────────────────────────────────────
  describe('autenticação', () => {
    it('deve retornar 401 sem Authorization header', async () => {
      const res = await request(app).get('/api/hr/staff');
      expect(res.status).toBe(401);
    });

    it('deve retornar 401 com token inválido', async () => {
      const res = await request(app)
        .get('/api/hr/staff')
        .set('Authorization', 'Bearer token-invalido');
      expect(res.status).toBe(401);
    });
  });

  // ── Autorização ───────────────────────────────────────────────────────────
  describe('autorização', () => {
    it('deve permitir apenas role ADMIN', async () => {
      mockExecute.mockResolvedValue([]);
      const res = await request(app)
        .get('/api/hr/staff')
        .set('Authorization', `Bearer ${makeToken('ADMIN')}`);
      expect(res.status).toBe(200);
    });

    it.each(['DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST', 'PATIENT', 'FINANCIAL'] as const)(
      'deve retornar 403 para role "%s"',
      async (role) => {
        const res = await request(app)
          .get('/api/hr/staff')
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
        .get('/api/hr/staff')
        .set('Authorization', `Bearer ${makeToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });
});
