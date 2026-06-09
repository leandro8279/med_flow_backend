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

import { IGetHistoryPatientService } from './IGetHistoryPatientService';
import { GetHistoryPatientService } from './GetHistoryPatientService';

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
    oldValue: 'João',
    newValue: 'João Silva',
    createdAt: new Date('2026-06-01T10:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IGetHistoryPatientService.Params> = {},
): IGetHistoryPatientService.Params => ({
  id: 'uuid-pat-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetHistoryPatientService', () => {
  let patientsRepository: IPatientsRepository;
  let patientHistoryRepository: IPatientHistoryRepository;
  let service: IGetHistoryPatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    patientHistoryRepository = new PatientHistoryRepository();
    service = new GetHistoryPatientService(patientsRepository, patientHistoryRepository);
  });

  describe('quando o paciente existe', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(patientHistoryRepository, 'list').mockResolvedValue([makeHistory(), makeHistory({ id: 'uuid-hist-002' })]);
    });

    it('deve retornar o histórico do paciente', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(2);
    });

    it('deve chamar list com o id do paciente encontrado', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ id: 'uuid-pat-real' }));

      await service.execute(makeParams());

      expect(patientHistoryRepository.list).toHaveBeenCalledWith('uuid-pat-real');
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const history = [makeHistory(), makeHistory({ id: 'uuid-hist-002' })];
      vi.spyOn(patientHistoryRepository, 'list').mockResolvedValue(history);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(history);
    });

    it('deve retornar lista vazia quando não há histórico', async () => {
      vi.spyOn(patientHistoryRepository, 'list').mockResolvedValue([]);

      const result = await service.execute(makeParams());

      expect(result).toHaveLength(0);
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

    it('não deve consultar histórico quando paciente não existe', async () => {
      vi.spyOn(patientHistoryRepository, 'list').mockResolvedValue([]);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(patientHistoryRepository.list).not.toHaveBeenCalled();
    });
  });
});
