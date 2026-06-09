import { Gender, Patient } from '@/modules/patients/entities/Patient';
import { PatientHistory } from '@/modules/patients/entities/PatientHistory';
import {
  IPatientHistoryRepository,
  PatientHistoryRepository,
} from '@/modules/patients/repositories/PatientHistoryRepository';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IUpdatePatientService } from './IUpdatePatientService';
import { UpdatePatientService } from './UpdatePatientService';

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

function makeHistory(overrides: Partial<PatientHistory> = {}): PatientHistory {
  return {
    id: 'uuid-hist-001',
    patientId: 'uuid-pat-001',
    patient: null as any,
    changedBy: 'uuid-user-001',
    field: 'name',
    oldValue: 'João Silva',
    newValue: 'João M. Silva',
    createdAt: new Date('2026-06-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IUpdatePatientService.Params> = {},
): IUpdatePatientService.Params => ({
  id: 'uuid-pat-001',
  userId: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('UpdatePatientService', () => {
  let patientsRepository: IPatientsRepository;
  let patientHistoryRepository: IPatientHistoryRepository;
  let service: IUpdatePatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    patientHistoryRepository = new PatientHistoryRepository();
    service = new UpdatePatientService(patientsRepository, patientHistoryRepository);
  });

  describe('quando o paciente existe', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ name: 'João Silva' }));
      vi.spyOn(patientsRepository, 'update').mockResolvedValue(makePatient({ name: 'João M. Silva' }));
      vi.spyOn(patientHistoryRepository, 'create').mockResolvedValue(makeHistory());
    });

    it('deve retornar o paciente atualizado', async () => {
      const result = await service.execute(makeParams({ name: 'João M. Silva' }));

      expect(result).toMatchObject({ id: 'uuid-pat-001' });
    });

    it('deve chamar update com o id do paciente encontrado', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ id: 'uuid-pat-real' }));

      await service.execute(makeParams({ name: 'Novo Nome' }));

      expect(patientsRepository.update).toHaveBeenCalledWith('uuid-pat-real', expect.anything());
    });

    it('deve criar entrada de histórico para cada campo alterado', async () => {
      await service.execute(
        makeParams({ name: 'João M. Silva', phone: '11999990000' }),
      );

      expect(patientHistoryRepository.create).toHaveBeenCalledTimes(2);
    });

    it('não deve criar histórico para campos não alterados', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ name: 'João Silva', phone: null }));

      await service.execute(makeParams({ name: 'João Silva', phone: null }));

      expect(patientHistoryRepository.create).not.toHaveBeenCalled();
    });

    it('deve registrar o oldValue e newValue corretos no histórico', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ name: 'João Silva' }));

      await service.execute(makeParams({ name: 'João M. Silva' }));

      expect(patientHistoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ field: 'name', oldValue: 'João Silva', newValue: 'João M. Silva' }),
      );
    });

    it('deve registrar o changedBy com o userId recebido', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001', name: 'Novo' }));

      expect(patientHistoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ changedBy: 'uuid-user-001' }),
      );
    });

    it('deve chamar update exatamente uma vez', async () => {
      await service.execute(makeParams({ name: 'Novo' }));

      expect(patientsRepository.update).toHaveBeenCalledTimes(1);
    });

    it('não deve incluir id e userId nos campos passados ao update', async () => {
      await service.execute(makeParams({ name: 'Novo' }));

      const updatePayload = vi.mocked(patientsRepository.update).mock.calls[0][1];
      expect(updatePayload).not.toHaveProperty('id');
      expect(updatePayload).not.toHaveProperty('userId');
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
