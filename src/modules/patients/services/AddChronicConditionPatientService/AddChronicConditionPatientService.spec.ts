import { ChronicCondition } from '@/modules/patients/entities/ChronicCondition';
import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  ChronicConditionsRepository,
  IChronicConditionsRepository,
} from '@/modules/patients/repositories/ChronicConditionsRepository';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IAddChronicConditionPatientService } from './IAddChronicConditionPatientService';
import { AddChronicConditionPatientService } from './AddChronicConditionPatientService';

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

function makeCondition(overrides: Partial<ChronicCondition> = {}): ChronicCondition {
  return {
    id: 'uuid-cond-001',
    patientId: 'uuid-pat-001',
    patient: null as any,
    condition: 'Hipertensão arterial',
    cid10: 'I10',
    isAlert: true,
    diagnosedAt: null,
    createdAt: new Date('2026-06-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IAddChronicConditionPatientService.Params> = {},
): IAddChronicConditionPatientService.Params => ({
  patientId: 'uuid-pat-001',
  condition: 'Hipertensão arterial',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('AddChronicConditionPatientService', () => {
  let patientsRepository: IPatientsRepository;
  let chronicConditionsRepository: IChronicConditionsRepository;
  let service: IAddChronicConditionPatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    chronicConditionsRepository = new ChronicConditionsRepository();
    service = new AddChronicConditionPatientService(patientsRepository, chronicConditionsRepository);
  });

  describe('quando o paciente existe', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(chronicConditionsRepository, 'create').mockResolvedValue(makeCondition());
    });

    it('deve retornar a condição crônica criada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-cond-001', patientId: 'uuid-pat-001' });
    });

    it('deve criar a condição com o patientId do paciente encontrado', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ id: 'uuid-pat-real' }));

      await service.execute(makeParams());

      expect(chronicConditionsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ patientId: 'uuid-pat-real' }),
      );
    });

    it('deve repassar condition, cid10 e diagnosedAt ao repositório', async () => {
      await service.execute(
        makeParams({ condition: 'Diabetes mellitus', cid10: 'E11', diagnosedAt: '2020-01-15' }),
      );

      expect(chronicConditionsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ condition: 'Diabetes mellitus', cid10: 'E11', diagnosedAt: '2020-01-15' }),
      );
    });

    it('deve criar a condição mesmo sem cid10 e diagnosedAt', async () => {
      await service.execute(makeParams({ condition: 'Asma brônquica' }));

      expect(chronicConditionsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ condition: 'Asma brônquica' }),
      );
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

    it('não deve criar condição quando paciente não existe', async () => {
      vi.spyOn(chronicConditionsRepository, 'create').mockResolvedValue(makeCondition());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(chronicConditionsRepository.create).not.toHaveBeenCalled();
    });
  });
});
