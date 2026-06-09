import { IAuditLogsRepository, AuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';
import { User } from '@/modules/users/entities/User';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IGetAuditLogSummaryService } from './IGetAuditLogSummaryService';
import { GetAuditLogSummaryService } from './GetAuditLogSummaryService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'uuid-actor-001',
    name: 'João Silva',
    cpf: '52998224725',
    email: 'joao@hospital.com',
    passwordHash: 'hashed',
    role: 'ADMIN',
    isActive: true,
    isBlocked: false,
    blockedUntil: null,
    failedLoginCount: 0,
    lastLoginAt: null,
    crm: null,
    crmState: null,
    crmExpiresAt: null,
    coren: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  };
}

function makeStatistics(
  overrides: Partial<IAuditLogsRepository.AuditStatistics> = {},
): IAuditLogsRepository.AuditStatistics {
  return {
    byResource: [{ resource: 'auth', _count: { _all: 10 } }, { resource: 'patient', _count: { _all: 5 } }],
    byAction: [{ action: 'LOGIN', _count: { _all: 8 } }, { action: 'UPDATE', _count: { _all: 7 } }],
    byActor: [
      { actorId: 'uuid-actor-001', _count: { _all: 15 } },
      { actorId: 'uuid-actor-002', _count: { _all: 6 } },
    ],
    deniedCount: 3,
    totalCount: 20,
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IGetAuditLogSummaryService.Params> = {}): IGetAuditLogSummaryService.Params => ({
  from: new Date('2026-01-01T00:00:00.000Z'),
  to: new Date('2026-01-31T23:59:59.000Z'),
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetAuditLogSummaryService', () => {
  let auditLogsRepository: IAuditLogsRepository;
  let usersRepository: IUsersRepository;
  let service: IGetAuditLogSummaryService;

  beforeEach(() => {
    vi.restoreAllMocks();

    auditLogsRepository = new AuditLogsRepository();
    usersRepository = new UsersRepository();

    service = new GetAuditLogSummaryService(auditLogsRepository, usersRepository);
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando existem estatísticas de auditoria', () => {
    beforeEach(() => {
      vi.spyOn(auditLogsRepository, 'getAuditStatistics').mockResolvedValue(makeStatistics());
      vi.spyOn(usersRepository, 'listByIds').mockResolvedValue([
        makeUser({ id: 'uuid-actor-001' }),
        makeUser({ id: 'uuid-actor-002', name: 'Maria Souza' }),
      ]);
    });

    it('deve retornar totalEvents e deniedEvents corretamente', async () => {
      const result = await service.execute(makeParams());

      expect(result.totalEvents).toBe(20);
      expect(result.deniedEvents).toBe(3);
    });

    it('deve retornar byResource com resource e count mapeados', async () => {
      const result = await service.execute(makeParams());

      expect(result.byResource).toEqual([
        { resource: 'auth', count: 10 },
        { resource: 'patient', count: 5 },
      ]);
    });

    it('deve retornar byAction com action e count mapeados', async () => {
      const result = await service.execute(makeParams());

      expect(result.byAction).toEqual([
        { action: 'LOGIN', count: 8 },
        { action: 'UPDATE', count: 7 },
      ]);
    });

    it('deve retornar topActors com os dados do usuário resolvidos', async () => {
      const result = await service.execute(makeParams());

      expect(result.topActors).toHaveLength(2);
      expect(result.topActors[0]).toMatchObject({
        actor: expect.objectContaining({ id: 'uuid-actor-001', name: 'João Silva' }),
        count: 15,
      });
      expect(result.topActors[1]).toMatchObject({
        actor: expect.objectContaining({ id: 'uuid-actor-002', name: 'Maria Souza' }),
        count: 6,
      });
    });

    it('deve chamar getAuditStatistics com os params de data recebidos', async () => {
      const params = makeParams();
      await service.execute(params);

      expect(auditLogsRepository.getAuditStatistics).toHaveBeenCalledWith(params);
    });

    it('deve chamar listByIds com os actorIds extraídos das estatísticas', async () => {
      await service.execute(makeParams());

      expect(usersRepository.listByIds).toHaveBeenCalledWith(['uuid-actor-001', 'uuid-actor-002']);
    });

    it('deve chamar getAuditStatistics e listByIds exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(auditLogsRepository.getAuditStatistics).toHaveBeenCalledTimes(1);
      expect(usersRepository.listByIds).toHaveBeenCalledTimes(1);
    });
  });

  // ── Atores sem usuário vinculado ─────────────────────────────────────────────
  describe('quando um ator não possui usuário vinculado', () => {
    it('deve retornar actor com apenas o id quando o usuário não é encontrado', async () => {
      vi.spyOn(auditLogsRepository, 'getAuditStatistics').mockResolvedValue(
        makeStatistics({
          byActor: [{ actorId: 'uuid-actor-desconhecido', _count: { _all: 5 } }],
        }),
      );
      vi.spyOn(usersRepository, 'listByIds').mockResolvedValue([]);

      const result = await service.execute(makeParams());

      expect(result.topActors[0]).toMatchObject({
        actor: { id: 'uuid-actor-desconhecido' },
        count: 5,
      });
    });
  });

  // ── Atores nulos ─────────────────────────────────────────────────────────────
  describe('quando byActor contém actorId nulo', () => {
    it('não deve incluir actorId nulo na chamada ao listByIds', async () => {
      vi.spyOn(auditLogsRepository, 'getAuditStatistics').mockResolvedValue(
        makeStatistics({
          byActor: [
            { actorId: 'uuid-actor-001', _count: { _all: 10 } },
            { actorId: null, _count: { _all: 3 } },
          ],
        }),
      );
      vi.spyOn(usersRepository, 'listByIds').mockResolvedValue([makeUser({ id: 'uuid-actor-001' })]);

      await service.execute(makeParams());

      expect(usersRepository.listByIds).toHaveBeenCalledWith(['uuid-actor-001']);
    });
  });

  // ── Sem eventos ─────────────────────────────────────────────────────────────
  describe('quando não há eventos no período', () => {
    beforeEach(() => {
      vi.spyOn(auditLogsRepository, 'getAuditStatistics').mockResolvedValue(
        makeStatistics({
          byResource: [],
          byAction: [],
          byActor: [],
          deniedCount: 0,
          totalCount: 0,
        }),
      );
      vi.spyOn(usersRepository, 'listByIds').mockResolvedValue([]);
    });

    it('deve retornar totalEvents zero', async () => {
      const result = await service.execute(makeParams());

      expect(result.totalEvents).toBe(0);
    });

    it('deve retornar deniedEvents zero', async () => {
      const result = await service.execute(makeParams());

      expect(result.deniedEvents).toBe(0);
    });

    it('deve retornar arrays vazios para byResource, byAction e topActors', async () => {
      const result = await service.execute(makeParams());

      expect(result.byResource).toEqual([]);
      expect(result.byAction).toEqual([]);
      expect(result.topActors).toEqual([]);
    });

    it('deve chamar listByIds com array vazio quando não há atores', async () => {
      await service.execute(makeParams());

      expect(usersRepository.listByIds).toHaveBeenCalledWith([]);
    });
  });

  // ── Filtro de data ───────────────────────────────────────────────────────────
  describe('filtro de período', () => {
    it('deve repassar o from e to corretamente ao repositório', async () => {
      vi.spyOn(auditLogsRepository, 'getAuditStatistics').mockResolvedValue(makeStatistics());
      vi.spyOn(usersRepository, 'listByIds').mockResolvedValue([]);

      const from = new Date('2026-06-01T00:00:00.000Z');
      const to = new Date('2026-06-30T23:59:59.000Z');

      await service.execute({ from, to });

      expect(auditLogsRepository.getAuditStatistics).toHaveBeenCalledWith({ from, to });
    });
  });
});
