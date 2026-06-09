import { Allergy, AllergySeverity } from '@/modules/patients/entities/Allergy';
import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  AllergiesRepository,
  IAllergiesRepository,
} from '@/modules/patients/repositories/AllergiesRepository';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IAddAllergyPatientService } from './IAddAllergyPatientService';
import { AddAllergyPatientService } from './AddAllergyPatientService';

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

function makeAllergy(overrides: Partial<Allergy> = {}): Allergy {
  return {
    id: 'uuid-allergy-001',
    patientId: 'uuid-pat-001',
    patient: null as any,
    substance: 'Penicilina',
    severity: AllergySeverity.MODERATE,
    reaction: 'Urticária',
    isAlert: true,
    createdAt: new Date('2026-06-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IAddAllergyPatientService.Params> = {},
): IAddAllergyPatientService.Params => ({
  patientId: 'uuid-pat-001',
  substance: 'Penicilina',
  severity: AllergySeverity.MODERATE,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('AddAllergyPatientService', () => {
  let patientsRepository: IPatientsRepository;
  let allergiesRepository: IAllergiesRepository;
  let service: IAddAllergyPatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    allergiesRepository = new AllergiesRepository();
    service = new AddAllergyPatientService(patientsRepository, allergiesRepository);
  });

  describe('quando o paciente existe', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(allergiesRepository, 'create').mockResolvedValue(makeAllergy());
    });

    it('deve retornar a alergia criada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-allergy-001', patientId: 'uuid-pat-001' });
    });

    it('deve criar a alergia com o patientId do paciente encontrado', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ id: 'uuid-pat-real' }));

      await service.execute(makeParams());

      expect(allergiesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ patientId: 'uuid-pat-real' }),
      );
    });

    it('deve repassar substance, severity e reaction ao repositório', async () => {
      await service.execute(
        makeParams({ substance: 'Dipirona', severity: AllergySeverity.SEVERE, reaction: 'Choque anafilático' }),
      );

      expect(allergiesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          substance: 'Dipirona',
          severity: AllergySeverity.SEVERE,
          reaction: 'Choque anafilático',
        }),
      );
    });

    it.each(Object.values(AllergySeverity))(
      'deve criar alergia com severidade %s',
      async (severity) => {
        vi.spyOn(allergiesRepository, 'create').mockResolvedValue(makeAllergy({ severity }));

        await service.execute(makeParams({ severity }));

        expect(allergiesRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({ severity }),
        );
      },
    );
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

    it('não deve criar alergia quando paciente não existe', async () => {
      vi.spyOn(allergiesRepository, 'create').mockResolvedValue(makeAllergy());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(allergiesRepository.create).not.toHaveBeenCalled();
    });
  });
});
