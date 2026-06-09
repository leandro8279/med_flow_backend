import { AuditLog } from '@/modules/audit-logs/entities/AuditLog';
import { AuditLogsRepository, IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IGetAuditLogByIdService } from './IGetAuditLogByIdService';
import { GetAuditLogByIdService } from './GetAuditLogByIdService';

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

const makeParams = (overrides: Partial<IGetAuditLogByIdService.Params> = {}): IGetAuditLogByIdService.Params => ({
  id: 'uuid-log-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetAuditLogByIdService', () => {
  let auditLogsRepository: IAuditLogsRepository;
  let service: IGetAuditLogByIdService;

  beforeEach(() => {
    vi.restoreAllMocks();

    auditLogsRepository = new AuditLogsRepository();

    service = new GetAuditLogByIdService(auditLogsRepository);
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando o log existe', () => {
    beforeEach(() => {
      vi.spyOn(auditLogsRepository, 'findById').mockResolvedValue(makeAuditLog());
    });

    it('deve retornar o log de auditoria encontrado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({
        id: 'uuid-log-001',
        action: 'LOGIN',
        resource: 'auth',
      });
    });

    it('deve consultar o repositório com o id recebido nos params', async () => {
      await service.execute(makeParams({ id: 'uuid-log-001' }));

      expect(auditLogsRepository.findById).toHaveBeenCalledWith('uuid-log-001');
    });

    it('deve chamar findById exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(auditLogsRepository.findById).toHaveBeenCalledTimes(1);
    });

    it('deve retornar o log com todos os campos esperados', async () => {
      const log = makeAuditLog({
        userId: 'uuid-user-002',
        actorId: 'uuid-actor-002',
        action: 'UPDATE',
        resource: 'patient',
        resourceId: 'uuid-patient-001',
        ipAddress: '192.168.0.1',
        userAgent: 'Chrome/100',
      });
      vi.spyOn(auditLogsRepository, 'findById').mockResolvedValue(log);

      const result = await service.execute(makeParams());

      expect(result).toMatchObject({
        userId: 'uuid-user-002',
        actorId: 'uuid-actor-002',
        action: 'UPDATE',
        resource: 'patient',
        resourceId: 'uuid-patient-001',
        ipAddress: '192.168.0.1',
        userAgent: 'Chrome/100',
      });
    });

    it('deve retornar o log mesmo quando userId é null', async () => {
      vi.spyOn(auditLogsRepository, 'findById').mockResolvedValue(makeAuditLog({ userId: null }));

      const result = await service.execute(makeParams());

      expect(result.userId).toBeNull();
    });

    it('deve retornar o log mesmo quando actorId é null', async () => {
      vi.spyOn(auditLogsRepository, 'findById').mockResolvedValue(makeAuditLog({ actorId: null }));

      const result = await service.execute(makeParams());

      expect(result.actorId).toBeNull();
    });

    it('deve retornar o log com details preenchido quando presente', async () => {
      const details = { statusCode: 200, method: 'POST' };
      vi.spyOn(auditLogsRepository, 'findById').mockResolvedValue(makeAuditLog({ details }));

      const result = await service.execute(makeParams());

      expect(result.details).toEqual(details);
    });
  });

  // ── Log não encontrado ───────────────────────────────────────────────────────
  describe('quando o log não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(auditLogsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com code AUDIT_LOG_NOT_FOUND_NOT_FOUND', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'AUDIT_LOG_NOT_FOUND_NOT_FOUND' });
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('deve lançar erro com mensagem contendo "Log não encontrado"', async () => {
      await expect(service.execute(makeParams())).rejects.toThrow('Log não encontrado');
    });

    it('deve consultar o repositório antes de lançar o erro', async () => {
      await expect(service.execute(makeParams({ id: 'uuid-inexistente' }))).rejects.toThrowError(NotFoundError);

      expect(auditLogsRepository.findById).toHaveBeenCalledWith('uuid-inexistente');
    });
  });

  // ── Diferentes IDs ──────────────────────────────────────────────────────────
  describe('consulta com diferentes ids', () => {
    it.each(['uuid-log-001', 'uuid-log-002', 'uuid-log-003'])(
      'deve consultar o repositório com o id "%s"',
      async (id) => {
        vi.spyOn(auditLogsRepository, 'findById').mockResolvedValue(makeAuditLog({ id }));

        const result = await service.execute(makeParams({ id }));

        expect(auditLogsRepository.findById).toHaveBeenCalledWith(id);
        expect(result.id).toBe(id);
      },
    );
  });
});
