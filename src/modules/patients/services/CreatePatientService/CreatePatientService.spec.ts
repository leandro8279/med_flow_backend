import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  GuardiansRepository,
  IGuardiansRepository,
} from '@/modules/patients/repositories/GuardiansRepository';
import {
  IPatientHistoryRepository,
  PatientHistoryRepository,
} from '@/modules/patients/repositories/PatientHistoryRepository';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';

import { BusinessRuleError, ConflictError, ValidationError } from '@/shared/errors/AppError';

import dayjs from 'dayjs';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreatePatientService } from './ICreatePatientService';
import { CreatePatientService } from './CreatePatientService';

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
  overrides: Partial<ICreatePatientService.Params> = {},
): ICreatePatientService.Params => ({
  userId: 'uuid-user-001',
  name: 'João Silva',
  cpf: '529.982.247-25',
  birthDate: '1990-01-01',
  gender: Gender.MALE,
  ...overrides,
});

const makeGuardianParams = () => ({
  name: 'Maria Silva',
  cpf: '529.982.247-25',
  relationship: 'Mãe',
  phone: '11999990000',
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreatePatientService', () => {
  let patientsRepository: IPatientsRepository;
  let guardiansRepository: IGuardiansRepository;
  let patientHistoryRepository: IPatientHistoryRepository;
  let service: ICreatePatientService;

  beforeEach(() => {
    vi.restoreAllMocks();
    patientsRepository = new PatientsRepository();
    guardiansRepository = new GuardiansRepository();
    patientHistoryRepository = new PatientHistoryRepository();

    service = new CreatePatientService(patientsRepository, guardiansRepository, patientHistoryRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando os dados são válidos e o paciente é adulto', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findByCPF').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'getNextSequential').mockResolvedValue(1);
      vi.spyOn(patientsRepository, 'create').mockResolvedValue(makePatient());
      vi.spyOn(guardiansRepository, 'create').mockResolvedValue(null as any);
      vi.spyOn(patientHistoryRepository, 'create').mockResolvedValue(null as any);
    });

    it('deve retornar o paciente criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-pat-001' });
    });

    it('deve gerar medicalRecordNumber com prefixo HOSP e ano atual', async () => {
      const year = dayjs().year();

      await service.execute(makeParams());

      expect(patientsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ medicalRecordNumber: `HOSP-${year}-000001` }),
      );
    });

    it('deve usar o sequential com padding de 6 dígitos', async () => {
      vi.spyOn(patientsRepository, 'getNextSequential').mockResolvedValue(42);
      const year = dayjs().year();

      await service.execute(makeParams());

      expect(patientsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ medicalRecordNumber: `HOSP-${year}-000042` }),
      );
    });

    it('deve criar entrada de histórico CREATED', async () => {
      await service.execute(makeParams());

      expect(patientHistoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ field: 'CREATED', oldValue: null }),
      );
    });

    it('deve repassar name, gender e birthDate ao repositório', async () => {
      await service.execute(makeParams({ name: 'Maria', gender: Gender.FEMALE, birthDate: '1985-05-20' }));

      expect(patientsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Maria', gender: Gender.FEMALE }),
      );
    });

    it('não deve criar guardian quando não fornecido', async () => {
      await service.execute(makeParams());

      expect(guardiansRepository.create).not.toHaveBeenCalled();
    });

    it('deve criar guardian quando fornecido', async () => {
      await service.execute(makeParams({ guardian: makeGuardianParams() }));

      expect(guardiansRepository.create).toHaveBeenCalledTimes(1);
    });

    it('deve passar o patientId criado ao guardian', async () => {
      vi.spyOn(patientsRepository, 'create').mockResolvedValue(makePatient({ id: 'uuid-pat-real' }));

      await service.execute(makeParams({ guardian: makeGuardianParams() }));

      expect(guardiansRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ patientId: 'uuid-pat-real' }),
      );
    });

    it('deve limpar o CPF antes de verificar duplicata', async () => {
      await service.execute(makeParams({ cpf: '529.982.247-25' }));

      expect(patientsRepository.findByCPF).toHaveBeenCalledWith('52998224725');
    });
  });

  // ── CPF inválido ──────────────────────────────────────────────────────────────
  describe('quando o CPF é inválido', () => {
    it('deve lançar ValidationError para CPF com dígitos repetidos', async () => {
      await expect(service.execute(makeParams({ cpf: '111.111.111-11' }))).rejects.toThrowError(ValidationError);
    });

    it('deve lançar ValidationError para CPF com formato inválido', async () => {
      await expect(service.execute(makeParams({ cpf: '000.000.000-00' }))).rejects.toThrowError(ValidationError);
    });

    it('não deve consultar repositório com CPF inválido', async () => {
      vi.spyOn(patientsRepository, 'findByCPF').mockResolvedValue(null);

      await expect(service.execute(makeParams({ cpf: '111.111.111-11' }))).rejects.toThrowError(ValidationError);

      expect(patientsRepository.findByCPF).not.toHaveBeenCalled();
    });
  });

  // ── CPF duplicado ─────────────────────────────────────────────────────────────
  describe('quando já existe paciente com o mesmo CPF', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findByCPF').mockResolvedValue(makePatient());
    });

    it('deve lançar ConflictError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(ConflictError);
    });

    it('deve lançar ConflictError com statusCode 409', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 409 });
    });

    it('não deve criar paciente quando CPF é duplicado', async () => {
      vi.spyOn(patientsRepository, 'create').mockResolvedValue(makePatient());

      await expect(service.execute(makeParams())).rejects.toThrowError(ConflictError);

      expect(patientsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Data de nascimento inválida ────────────────────────────────────────────────
  describe('quando a data de nascimento é inválida', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findByCPF').mockResolvedValue(null);
    });

    it('deve lançar ValidationError para data inválida', async () => {
      await expect(service.execute(makeParams({ birthDate: 'data-invalida' }))).rejects.toThrowError(ValidationError);
    });
  });

  // ── Menor sem responsável ─────────────────────────────────────────────────────
  describe('quando o paciente é menor de 18 anos sem responsável', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findByCPF').mockResolvedValue(null);
    });

    it('deve lançar BusinessRuleError com code GUARDIAN_REQUIRED', async () => {
      const minorBirthDate = dayjs().subtract(10, 'year').format('YYYY-MM-DD');

      await expect(
        service.execute(makeParams({ birthDate: minorBirthDate })),
      ).rejects.toMatchObject({ code: 'GUARDIAN_REQUIRED' });
    });

    it('deve permitir criar menor quando responsável é fornecido', async () => {
      vi.spyOn(patientsRepository, 'getNextSequential').mockResolvedValue(1);
      vi.spyOn(patientsRepository, 'create').mockResolvedValue(makePatient());
      vi.spyOn(guardiansRepository, 'create').mockResolvedValue(null as any);
      vi.spyOn(patientHistoryRepository, 'create').mockResolvedValue(null as any);

      const minorBirthDate = dayjs().subtract(10, 'year').format('YYYY-MM-DD');

      await expect(
        service.execute(makeParams({ birthDate: minorBirthDate, guardian: makeGuardianParams() })),
      ).resolves.not.toThrow();
    });
  });
});
