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

import { IRemoveAllergyPatientService } from './IRemoveAllergyPatientService';
import { RemoveAllergyPatientService } from './RemoveAllergyPatientService';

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
    reaction: null,
    isAlert: true,
    createdAt: new Date('2026-06-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IRemoveAllergyPatientService.Params> = {},
): IRemoveAllergyPatientService.Params => ({
  patientId: 'uuid-pat-001',
  allergyId: 'uuid-allergy-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('RemoveAllergyPatientService', () => {
  let patientsRepository: IPatientsRepository;
  let allergiesRepository: IAllergiesRepository;
  let service: IRemoveAllergyPatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    allergiesRepository = new AllergiesRepository();
    service = new RemoveAllergyPatientService(patientsRepository, allergiesRepository);
  });

  describe('quando paciente e alergia existem', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(allergiesRepository, 'findById').mockResolvedValue(makeAllergy());
      vi.spyOn(allergiesRepository, 'delete').mockResolvedValue(undefined);
    });

    it('deve deletar a alergia pelo id encontrado', async () => {
      await service.execute(makeParams());

      expect(allergiesRepository.delete).toHaveBeenCalledWith('uuid-allergy-001');
    });

    it('deve usar o id real da alergia encontrada para deletar', async () => {
      vi.spyOn(allergiesRepository, 'findById').mockResolvedValue(makeAllergy({ id: 'uuid-allergy-real' }));

      await service.execute(makeParams());

      expect(allergiesRepository.delete).toHaveBeenCalledWith('uuid-allergy-real');
    });

    it('deve retornar void', async () => {
      const result = await service.execute(makeParams());

      expect(result).toBeUndefined();
    });

    it('deve verificar a existência do paciente pelo patientId recebido', async () => {
      await service.execute(makeParams({ patientId: 'uuid-pat-001' }));

      expect(patientsRepository.findById).toHaveBeenCalledWith('uuid-pat-001');
    });

    it('deve verificar a existência da alergia pelo allergyId recebido', async () => {
      await service.execute(makeParams({ allergyId: 'uuid-allergy-001' }));

      expect(allergiesRepository.findById).toHaveBeenCalledWith('uuid-allergy-001');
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

    it('não deve buscar a alergia quando paciente não existe', async () => {
      vi.spyOn(allergiesRepository, 'findById').mockResolvedValue(makeAllergy());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(allergiesRepository.findById).not.toHaveBeenCalled();
    });

    it('não deve deletar quando paciente não existe', async () => {
      vi.spyOn(allergiesRepository, 'delete').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(allergiesRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('quando a alergia não é encontrada', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(allergiesRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve deletar quando alergia não existe', async () => {
      vi.spyOn(allergiesRepository, 'delete').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(allergiesRepository.delete).not.toHaveBeenCalled();
    });
  });
});
