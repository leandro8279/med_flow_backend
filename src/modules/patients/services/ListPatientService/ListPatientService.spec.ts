import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListPatientService } from './IListPatientService';
import { ListPatientService } from './ListPatientService';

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
  overrides: Partial<IListPatientService.Params> = {},
): IListPatientService.Params => ({
  page: 1,
  limit: 10,
  search: undefined,
  isActive: undefined,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListPatientService', () => {
  let patientsRepository: IPatientsRepository;
  let service: IListPatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    service = new ListPatientService(patientsRepository);
  });

  describe('quando existem pacientes', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'list').mockResolvedValue({
        patients: [makePatient(), makePatient({ id: 'uuid-pat-002', name: 'Maria' })],
        total: 2,
      });
    });

    it('deve retornar a lista de pacientes e o total', async () => {
      const result = await service.execute(makeParams());

      expect(result.patients).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('deve delegar ao repositório com os params recebidos', async () => {
      const params = makeParams({ page: 2, limit: 5, search: 'joão', isActive: true });

      await service.execute(params);

      expect(patientsRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const repoResult = { patients: [makePatient()], total: 1 };
      vi.spyOn(patientsRepository, 'list').mockResolvedValue(repoResult);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(repoResult);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(patientsRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  describe('quando não há pacientes', () => {
    it('deve retornar lista vazia e total zero', async () => {
      vi.spyOn(patientsRepository, 'list').mockResolvedValue({ patients: [], total: 0 });

      const result = await service.execute(makeParams());

      expect(result.patients).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('filtros', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'list').mockResolvedValue({ patients: [], total: 0 });
    });

    it.each([true, false])('deve repassar isActive=%s ao repositório', async (isActive) => {
      await service.execute(makeParams({ isActive }));

      expect(patientsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ isActive }));
    });

    it('deve repassar o termo de busca ao repositório', async () => {
      await service.execute(makeParams({ search: 'ana' }));

      expect(patientsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ search: 'ana' }));
    });
  });
});
