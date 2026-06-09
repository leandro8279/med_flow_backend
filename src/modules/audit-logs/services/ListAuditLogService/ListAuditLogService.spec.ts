import { AuditLog } from '@/modules/audit-logs/entities/AuditLog';
import { AuditLogsRepository, IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListAuditLogService } from './IListAuditLogService';
import { ListAuditLogService } from './ListAuditLogService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeAuditLog(overrides: Partial<AuditLog> = {}): AuditLog {
  return {
    id: 'uuid-log-001',
    userId: 'uuid-user-001',
    user: null,
    actorId: 'uuid-actor-001',
    actor: null,
    action: 'LOGIN',
    resource: 'auth',
    resourceId: null,
    details: null,
    ipAddress: '127.0.0.1',
    userAgent: 'Mozilla/5.0',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IListAuditLogService.Params> = {}): IListAuditLogService.Params => ({
  page: 1,
  limit: 10,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListAuditLogService', () => {
  let auditLogsRepository: IAuditLogsRepository;
  let service: IListAuditLogService;

  beforeEach(() => {
    vi.restoreAllMocks();

    auditLogsRepository = new AuditLogsRepository();

    service = new ListAuditLogService(auditLogsRepository);
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando existem logs cadastrados', () => {
    beforeEach(() => {
      vi.spyOn(auditLogsRepository, 'list').mockResolvedValue({
        logs: [makeAuditLog(), makeAuditLog({ id: 'uuid-log-002', action: 'LOGOUT' })],
        total: 2,
      });
    });

    it('deve retornar a lista de logs e o total', async () => {
      const result = await service.execute(makeParams());

      expect(result.logs).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('deve repassar os params diretamente ao repositório', async () => {
      const params = makeParams({ page: 2, limit: 20 });
      await service.execute(params);

      expect(auditLogsRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(auditLogsRepository.list).toHaveBeenCalledTimes(1);
    });

    it('deve retornar os logs com as propriedades esperadas', async () => {
      const result = await service.execute(makeParams());

      expect(result.logs[0]).toMatchObject({
        id: 'uuid-log-001',
        action: 'LOGIN',
        resource: 'auth',
      });
      expect(result.logs[1]).toMatchObject({
        id: 'uuid-log-002',
        action: 'LOGOUT',
      });
    });
  });

  // ── Lista vazia ─────────────────────────────────────────────────────────────
  describe('quando não existem logs', () => {
    beforeEach(() => {
      vi.spyOn(auditLogsRepository, 'list').mockResolvedValue({ logs: [], total: 0 });
    });

    it('deve retornar lista vazia e total zero', async () => {
      const result = await service.execute(makeParams());

      expect(result.logs).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  // ── Paginação ────────────────────────────────────────────────────────────────
  describe('paginação', () => {
    it('deve repassar page e limit ao repositório', async () => {
      vi.spyOn(auditLogsRepository, 'list').mockResolvedValue({ logs: [], total: 0 });

      await service.execute(makeParams({ page: 3, limit: 5 }));

      expect(auditLogsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ page: 3, limit: 5 }),
      );
    });

    it('deve retornar o total geral independente da página atual', async () => {
      vi.spyOn(auditLogsRepository, 'list').mockResolvedValue({ logs: [makeAuditLog()], total: 50 });

      const result = await service.execute(makeParams({ page: 5, limit: 10 }));

      expect(result.total).toBe(50);
    });
  });

  // ── Filtros ──────────────────────────────────────────────────────────────────
  describe('filtros opcionais', () => {
    beforeEach(() => {
      vi.spyOn(auditLogsRepository, 'list').mockResolvedValue({ logs: [], total: 0 });
    });

    it('deve repassar o filtro de actorId ao repositório', async () => {
      await service.execute(makeParams({ actorId: 'uuid-actor-001' }));

      expect(auditLogsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ actorId: 'uuid-actor-001' }),
      );
    });

    it('deve repassar o filtro de resource ao repositório', async () => {
      await service.execute(makeParams({ resource: 'patient' }));

      expect(auditLogsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ resource: 'patient' }),
      );
    });

    it('deve repassar o filtro de resourceId ao repositório', async () => {
      await service.execute(makeParams({ resourceId: 'uuid-patient-001' }));

      expect(auditLogsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ resourceId: 'uuid-patient-001' }),
      );
    });

    it('deve repassar o filtro de action ao repositório', async () => {
      await service.execute(makeParams({ action: 'UPDATE' }));

      expect(auditLogsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'UPDATE' }),
      );
    });

    it('deve repassar os filtros de data from e to ao repositório', async () => {
      const from = '2026-01-01T00:00:00.000Z';
      const to = '2026-01-31T23:59:59.000Z';

      await service.execute(makeParams({ from, to }));

      expect(auditLogsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ from, to }),
      );
    });

    it('deve repassar o filtro de statusCode ao repositório', async () => {
      await service.execute(makeParams({ statusCode: 403 }));

      expect(auditLogsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 403 }),
      );
    });

    it('deve repassar o filtro de ip ao repositório', async () => {
      await service.execute(makeParams({ ip: '192.168.1.1' }));

      expect(auditLogsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ ip: '192.168.1.1' }),
      );
    });

    it('deve repassar múltiplos filtros combinados ao repositório', async () => {
      const params = makeParams({
        actorId: 'uuid-actor-001',
        resource: 'appointment',
        action: 'CANCEL',
        from: '2026-01-01',
        to: '2026-06-30',
      });

      await service.execute(params);

      expect(auditLogsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'uuid-actor-001',
          resource: 'appointment',
          action: 'CANCEL',
          from: '2026-01-01',
          to: '2026-06-30',
        }),
      );
    });
  });
});
