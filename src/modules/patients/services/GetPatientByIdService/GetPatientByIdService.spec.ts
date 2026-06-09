import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';
import { Role } from '@/modules/users/entities/User';

import { ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IGetPatientByIdService } from './IGetPatientByIdService';
import { GetPatientByIdService } from './GetPatientByIdService';

// ── Factories ────────────────────────────────────────────────────────────────

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 'uuid-pat-001',
    medicalRecordNumber: 'HOSP-2026-000001',
    userId: 'uuid-user-001',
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
  overrides: Partial<IGetPatientByIdService.Params> = {},
): IGetPatientByIdService.Params => ({
  id: 'uuid-pat-001',
  role: 'DOCTOR' as Role,
  userId: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetPatientByIdService', () => {
  let patientsRepository: IPatientsRepository;
  let service: IGetPatientByIdService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    service = new GetPatientByIdService(patientsRepository);
  });

  describe('quando o paciente existe', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
    });

    it('deve retornar o paciente encontrado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-pat-001', name: 'João Silva' });
    });

    it('deve buscar pelo id recebido', async () => {
      await service.execute(makeParams({ id: 'uuid-pat-001' }));

      expect(patientsRepository.findById).toHaveBeenCalledWith('uuid-pat-001');
    });

    it.each(['DOCTOR', 'ADMIN', 'NURSE', 'RECEPTIONIST'] as Role[])(
      'deve permitir acesso ao role %s sem restrição',
      async (role) => {
        await expect(service.execute(makeParams({ role }))).resolves.not.toThrow();
      },
    );
  });

  describe('quando role é PATIENT', () => {
    it('deve permitir acesso quando userId corresponde ao userId do paciente', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ userId: 'uuid-user-001' }));

      await expect(
        service.execute(makeParams({ role: 'PATIENT' as Role, userId: 'uuid-user-001' })),
      ).resolves.not.toThrow();
    });

    it('deve lançar ForbiddenError quando userId não corresponde ao userId do paciente', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ userId: 'uuid-user-owner' }));

      await expect(
        service.execute(makeParams({ role: 'PATIENT' as Role, userId: 'uuid-user-outro' })),
      ).rejects.toThrowError(ForbiddenError);
    });

    it('deve lançar ForbiddenError com statusCode 403', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ userId: 'uuid-user-owner' }));

      await expect(
        service.execute(makeParams({ role: 'PATIENT' as Role, userId: 'uuid-user-outro' })),
      ).rejects.toMatchObject({ statusCode: 403 });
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
  });
});
