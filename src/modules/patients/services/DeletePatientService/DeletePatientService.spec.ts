import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';
import { Gender, Patient } from '@/modules/patients/entities/Patient';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IDeletePatientService } from './IDeletePatientService';
import { DeletePatientService } from './DeletePatientService';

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
    isActive: true,
    deletedAt: null,
    deletedBy: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IDeletePatientService.Params> = {},
): IDeletePatientService.Params => ({
  id: 'uuid-pat-001',
  userId: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('DeletePatientService', () => {
  let patientsRepository: IPatientsRepository;
  let service: IDeletePatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    service = new DeletePatientService(patientsRepository);
  });

  describe('quando o paciente existe', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(patientsRepository, 'delete').mockResolvedValue(undefined);
    });

    it('deve chamar delete com o id do paciente encontrado e o userId', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(patientsRepository.delete).toHaveBeenCalledWith('uuid-pat-001', 'uuid-user-001');
    });

    it('deve usar o id real do paciente encontrado', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ id: 'uuid-pat-real' }));

      await service.execute(makeParams());

      expect(patientsRepository.delete).toHaveBeenCalledWith('uuid-pat-real', expect.any(String));
    });

    it('deve retornar void', async () => {
      const result = await service.execute(makeParams());

      expect(result).toBeUndefined();
    });

    it('deve chamar delete exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(patientsRepository.delete).toHaveBeenCalledTimes(1);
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

    it('não deve chamar delete quando paciente não existe', async () => {
      vi.spyOn(patientsRepository, 'delete').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(patientsRepository.delete).not.toHaveBeenCalled();
    });
  });
});
