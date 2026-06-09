import { AuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';
import { IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository/IAuditLogsRepository';
import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IAnonymizePatientService } from './IAnonymizePatientService';
import { AnonymizePatientService } from './AnonymizePatientService';

// ── Factories ────────────────────────────────────────────────────────────────

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 'uuid-pat-001',
    medicalRecordNumber: 'HOSP-2026-000001',
    userId: null,
    user: null,
    name: 'João Silva',
    cpf: '52998224725',
    birthDate: new Date('1990-01-01'),
    gender: Gender.MALE,
    phone: '11999990000',
    email: 'joao@email.com',
    address: null,
    bloodType: null,
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IAnonymizePatientService.Params> = {},
): IAnonymizePatientService.Params => ({
  patientId: 'uuid-pat-001',
  userId: 'uuid-user-001',
  reason: 'Solicitação do titular dos dados',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('AnonymizePatientService', () => {
  let patientsRepository: IPatientsRepository;
  let auditLogsRepository: IAuditLogsRepository;
  let service: IAnonymizePatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    auditLogsRepository = new AuditLogsRepository();
    service = new AnonymizePatientService(patientsRepository, auditLogsRepository);
  });

  describe('quando o paciente existe', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(patientsRepository, 'update').mockResolvedValue(makePatient({ isActive: false }));
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
    });

    it('deve retornar void', async () => {
      const result = await service.execute(makeParams());

      expect(result).toBeUndefined();
    });

    it('deve anonimizar o nome do paciente com o padrão ANONIMIZADO-{id8}', async () => {
      await service.execute(makeParams());

      expect(patientsRepository.update).toHaveBeenCalledWith(
        'uuid-pat-001',
        expect.objectContaining({ name: 'ANONIMIZADO-UUID-PAT' }),
      );
    });

    it('deve substituir o CPF por 000.000.000-00', async () => {
      await service.execute(makeParams());

      expect(patientsRepository.update).toHaveBeenCalledWith(
        'uuid-pat-001',
        expect.objectContaining({ cpf: '000.000.000-00' }),
      );
    });

    it('deve apagar email e telefone', async () => {
      await service.execute(makeParams());

      expect(patientsRepository.update).toHaveBeenCalledWith(
        'uuid-pat-001',
        expect.objectContaining({ email: null, phone: null }),
      );
    });

    it('deve desativar o paciente (isActive = false)', async () => {
      await service.execute(makeParams());

      expect(patientsRepository.update).toHaveBeenCalledWith(
        'uuid-pat-001',
        expect.objectContaining({ isActive: false }),
      );
    });

    it('deve criar log de auditoria com action LGPD_ANONYMIZE', async () => {
      await service.execute(makeParams());

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'LGPD_ANONYMIZE', resource: 'patient' }),
      );
    });

    it('deve incluir o nome original e o motivo nos detalhes do log', async () => {
      await service.execute(makeParams({ reason: 'Solicitação do titular dos dados' }));

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            originalName: 'João Silva',
            reason: 'Solicitação do titular dos dados',
          }),
        }),
      );
    });

    it('deve usar o motivo padrão quando reason não fornecido', async () => {
      await service.execute(makeParams({ reason: undefined as any }));

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({ reason: 'Solicitação LGPD' }),
        }),
      );
    });

    it('deve passar o userId ao log de auditoria', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'uuid-user-001' }),
      );
    });

    it('deve executar update e create de auditoria em paralelo', async () => {
      const calls: string[] = [];
      vi.spyOn(patientsRepository, 'update').mockImplementation(async () => {
        calls.push('update');
        return makePatient();
      });
      vi.spyOn(auditLogsRepository, 'create').mockImplementation(async () => {
        calls.push('audit');
      });

      await service.execute(makeParams());

      expect(calls).toHaveLength(2);
      expect(calls).toContain('update');
      expect(calls).toContain('audit');
    });
  });

  describe('quando o paciente não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve chamar update quando paciente não existe', async () => {
      vi.spyOn(patientsRepository, 'update').mockResolvedValue(makePatient());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(patientsRepository.update).not.toHaveBeenCalled();
    });

    it('não deve criar log de auditoria quando paciente não existe', async () => {
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(auditLogsRepository.create).not.toHaveBeenCalled();
    });
  });
});
