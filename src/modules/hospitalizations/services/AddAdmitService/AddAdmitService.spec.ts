import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';
import { Hospitalization, HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';
import { Ward, WardType } from '@/modules/hospitalizations/entities/Ward';
import {
  BedsRepository,
  IBedsRepository,
} from '@/modules/hospitalizations/repositories/BedsRepository';
import {
  HospitalizationsRepository,
  IHospitalizationsRepository,
} from '@/modules/hospitalizations/repositories/HospitalizationsRepository';
import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  PatientsRepository,
  IPatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';
import { Role, User } from '@/modules/users/entities/User';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { IQueueProvider } from '@/shared/infra/events';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IAddAdmitService } from './IAddAdmitService';
import { AddAdmitService } from './AddAdmitService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeWard(overrides: Partial<Ward> = {}): Ward {
  return {
    id: 'uuid-ward-001',
    name: 'Enfermaria Geral',
    type: WardType.GENERAL,
    floor: 1,
    building: 'Bloco A',
    isActive: true,
    beds: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeBed(overrides: Partial<Bed> = {}): Bed {
  return {
    id: 'uuid-bed-001',
    wardId: 'uuid-ward-001',
    ward: makeWard(),
    number: '101',
    type: BedType.STANDARD,
    status: BedStatus.AVAILABLE,
    isActive: true,
    hospitalizations: [],
    transfersFrom: [],
    transfersTo: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 'uuid-patient-001',
    medicalRecordNumber: 'MR-2026-001',
    userId: null,
    user: null,
    name: 'João Silva',
    cpf: '98765432100',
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

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'uuid-user-001',
    name: 'Dr. Carlos Silva',
    cpf: '12345678901',
    email: 'carlos@hospital.com',
    passwordHash: 'hash',
    role: 'DOCTOR' as Role,
    isActive: true,
    isBlocked: false,
    blockedUntil: null,
    failedLoginCount: 0,
    lastLoginAt: null,
    crm: 'CRM-12345',
    crmState: 'SP',
    crmExpiresAt: null,
    coren: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  };
}

function makeHospitalization(overrides: Partial<Hospitalization> = {}): Hospitalization {
  return {
    id: 'uuid-hosp-001',
    patientId: 'uuid-patient-001',
    patient: null as any,
    bedId: 'uuid-bed-001',
    bed: null as any,
    admittingDoctorId: 'uuid-user-001',
    admittingDoctor: null as any,
    admittedAt: new Date('2026-01-01T00:00:00.000Z'),
    authorizedDays: null,
    insurancePlanId: null,
    insurancePlan: null as any,
    status: HospitalizationStatus.ACTIVE,
    diagnosisAtAdmission: null,
    dischargedAt: null,
    dischargedBy: null,
    dischargeReason: null,
    dischargeCondition: null,
    dailyRate: 500,
    bedTransfers: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeQueueProvider(): IQueueProvider {
  return {
    connect: async () => {},
    close: async () => {},
    publish: async () => true,
    consume: async () => {},
    isAvailable: () => true,
  };
}

const makeParams = (overrides: Partial<IAddAdmitService.Params> = {}): IAddAdmitService.Params => ({
  bedId: 'uuid-bed-001',
  dailyRate: 500,
  patientId: 'uuid-patient-001',
  admittingDoctorId: 'uuid-user-001',
  admittedAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('AddAdmitService', () => {
  let bedsRepository: IBedsRepository;
  let patientsRepository: IPatientsRepository;
  let usersRepository: IUsersRepository;
  let hospitalizationsRepository: IHospitalizationsRepository;
  let queueProvider: IQueueProvider;
  let service: IAddAdmitService;

  beforeEach(() => {
    vi.restoreAllMocks();

    bedsRepository = new BedsRepository();
    patientsRepository = new PatientsRepository();
    usersRepository = new UsersRepository();
    hospitalizationsRepository = new HospitalizationsRepository();
    queueProvider = makeQueueProvider();

    service = new AddAdmitService(
      bedsRepository,
      patientsRepository,
      usersRepository,
      hospitalizationsRepository,
      queueProvider,
    );
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando todos os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed());
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(hospitalizationsRepository, 'create').mockResolvedValue(makeHospitalization());
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed({ status: BedStatus.OCCUPIED }));
    });

    it('deve retornar a internação criada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-hosp-001', patientId: 'uuid-patient-001' });
    });

    it('deve criar a internação com os params recebidos', async () => {
      await service.execute(makeParams());

      expect(hospitalizationsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ bedId: 'uuid-bed-001', patientId: 'uuid-patient-001' }),
      );
    });

    it('deve atualizar o leito para OCCUPIED', async () => {
      await service.execute(makeParams());

      expect(bedsRepository.update).toHaveBeenCalledWith(
        'uuid-bed-001',
        expect.objectContaining({ status: BedStatus.OCCUPIED }),
      );
    });

    it('não deve publicar evento na fila quando authorizedDays não é fornecido', async () => {
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      await service.execute(makeParams());

      expect(queueProvider.publish).not.toHaveBeenCalled();
    });
  });

  // ── Leito não encontrado ──────────────────────────────────────────────────────
  describe('quando o leito não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve consultar o paciente quando o leito não existe', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(patientsRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Leito não disponível ──────────────────────────────────────────────────────
  describe.each([BedStatus.OCCUPIED, BedStatus.CLEANING, BedStatus.MAINTENANCE, BedStatus.RESERVED])(
    'quando o leito está com status %s',
    (status) => {
      beforeEach(() => {
        vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ status }));
      });

      it('deve lançar BusinessRuleError com code BED_UNAVAILABLE', async () => {
        await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BED_UNAVAILABLE' });
      });

      it('não deve criar a internação', async () => {
        vi.spyOn(hospitalizationsRepository, 'create').mockResolvedValue(makeHospitalization());

        await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

        expect(hospitalizationsRepository.create).not.toHaveBeenCalled();
      });
    },
  );

  // ── Paciente não encontrado ───────────────────────────────────────────────────
  describe('quando o paciente não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed());
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  // ── Paciente falecido ─────────────────────────────────────────────────────────
  describe('quando o paciente está falecido', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed());
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ isDeceased: true }));
    });

    it('deve lançar BusinessRuleError com code PATIENT_DECEASED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'PATIENT_DECEASED' });
    });

    it('não deve criar a internação', async () => {
      vi.spyOn(hospitalizationsRepository, 'create').mockResolvedValue(makeHospitalization());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(hospitalizationsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Leito UTI sem vagas ───────────────────────────────────────────────────────
  describe('quando o leito é UTI e não há vagas disponíveis', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ type: BedType.ICU }));
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(bedsRepository, 'countAvailableICUBeds').mockResolvedValue(0);
    });

    it('deve lançar BusinessRuleError com code NO_ICU_BED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'NO_ICU_BED' });
    });

    it('não deve criar a internação', async () => {
      vi.spyOn(hospitalizationsRepository, 'create').mockResolvedValue(makeHospitalization());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(hospitalizationsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── UTI com vagas disponíveis ─────────────────────────────────────────────────
  describe('quando o leito é UTI e há vagas disponíveis', () => {
    it('deve criar a internação sem lançar erro', async () => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ type: BedType.ICU }));
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(bedsRepository, 'countAvailableICUBeds').mockResolvedValue(3);
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(hospitalizationsRepository, 'create').mockResolvedValue(makeHospitalization());
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed());

      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });
  });

  // ── Médico inválido ───────────────────────────────────────────────────────────
  describe('quando o médico não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed());
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar BusinessRuleError com code INVALID_DOCTOR', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'INVALID_DOCTOR' });
    });
  });

  describe('quando o usuário não tem role DOCTOR', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed());
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ role: 'NURSE' as Role }));
    });

    it('deve lançar BusinessRuleError com code INVALID_DOCTOR', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'INVALID_DOCTOR' });
    });
  });

  describe('quando o médico não possui CRM', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed());
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ crm: null }));
    });

    it('deve lançar BusinessRuleError com code DOCTOR_NO_CRM', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'DOCTOR_NO_CRM' });
    });
  });

  // ── authorizedDays — publicação de alerta ─────────────────────────────────────
  describe('quando authorizedDays é fornecido', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed());
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(hospitalizationsRepository, 'create').mockResolvedValue(makeHospitalization());
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed());
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('deve publicar evento "hospitalization.overstay_check" na fila', async () => {
      await service.execute(makeParams({ authorizedDays: 5 }));

      expect(queueProvider.publish).toHaveBeenCalledWith(
        'hospitalization.overstay_check',
        expect.objectContaining({
          patientId: 'uuid-patient-001',
          hospitalizationId: 'uuid-hosp-001',
          authorizedDays: 5,
        }),
      );
    });

    it('deve incluir alertAt calculado como admittedAt + authorizedDays', async () => {
      const admittedAt = new Date('2026-01-01T00:00:00.000Z');

      await service.execute(makeParams({ authorizedDays: 3, admittedAt }));

      const call = vi.mocked(queueProvider.publish).mock.calls[0][1] as any;
      const alertAt = new Date(call.alertAt);
      const expected = new Date('2026-01-04T00:00:00.000Z');

      expect(alertAt.toDateString()).toBe(expected.toDateString());
    });

    it('deve publicar o evento exatamente uma vez', async () => {
      await service.execute(makeParams({ authorizedDays: 5 }));

      expect(queueProvider.publish).toHaveBeenCalledTimes(1);
    });
  });
});
