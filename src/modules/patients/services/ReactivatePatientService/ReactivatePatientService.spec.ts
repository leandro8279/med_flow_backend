import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IReactivatePatientService } from './IReactivatePatientService';
import { ReactivatePatientService } from './ReactivatePatientService';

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
    phone: null,
    email: null,
    address: null,
    bloodType: null,
    isDeceased: false,
    deceasedAt: null,
    isActive: false,
    deletedAt: new Date('2026-03-01T00:00:00.000Z'),
    deletedBy: 'uuid-user-admin',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IReactivatePatientService.Params> = {},
): IReactivatePatientService.Params => ({
  id: 'uuid-pat-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ReactivatePatientService', () => {
  let patientsRepository: IPatientsRepository;
  let service: IReactivatePatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    service = new ReactivatePatientService(patientsRepository);
  });

  describe('quando o paciente existe', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(patientsRepository, 'update').mockResolvedValue(
        makePatient({ isActive: true, deletedAt: null, deletedBy: null }),
      );
    });

    it('deve retornar o paciente reativado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-pat-001' });
    });

    it('deve atualizar com isActive = true', async () => {
      await service.execute(makeParams());

      expect(patientsRepository.update).toHaveBeenCalledWith(
        'uuid-pat-001',
        expect.objectContaining({ isActive: true }),
      );
    });

    it('deve atualizar com deletedAt = null', async () => {
      await service.execute(makeParams());

      expect(patientsRepository.update).toHaveBeenCalledWith(
        'uuid-pat-001',
        expect.objectContaining({ deletedAt: null }),
      );
    });

    it('deve atualizar com deletedBy = null', async () => {
      await service.execute(makeParams());

      expect(patientsRepository.update).toHaveBeenCalledWith(
        'uuid-pat-001',
        expect.objectContaining({ deletedBy: null }),
      );
    });

    it('deve usar o id real do paciente encontrado', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ id: 'uuid-pat-real' }));

      await service.execute(makeParams());

      expect(patientsRepository.update).toHaveBeenCalledWith('uuid-pat-real', expect.anything());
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
  });
});
