import { MedicalEntry } from '@/modules/medical-records/entities/MedicalEntry';
import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';
import { Prescription } from '@/modules/medical-records/entities/Prescription';
import {
  IMedicalRecordsRepository,
  MedicalRecordsRepository,
} from '@/modules/medical-records/repositories/MedicalRecordsRepository';
import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';
import { Role } from '@/modules/users/entities/User';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IGetMedicalRecordByPatientIdService } from './IGetMedicalRecordByPatientIdService';
import { GetMedicalRecordByPatientIdService } from './GetMedicalRecordByPatientIdService';

// ── Factories ────────────────────────────────────────────────────────────────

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

function makeMedicalRecord(overrides: Partial<MedicalRecord> = {}): MedicalRecord {
  return {
    id: 'uuid-record-001',
    patientId: 'uuid-patient-001',
    patient: null as any,
    entries: [] as MedicalEntry[],
    prescriptions: [] as Prescription[],
    examOrders: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IGetMedicalRecordByPatientIdService.Params> = {},
): IGetMedicalRecordByPatientIdService.Params => ({
  patientId: 'uuid-patient-001',
  role: 'DOCTOR' as Role,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetMedicalRecordByPatientIdService', () => {
  let medicalRecordsRepository: IMedicalRecordsRepository;
  let patientsRepository: IPatientsRepository;
  let service: IGetMedicalRecordByPatientIdService;

  beforeEach(() => {
    vi.restoreAllMocks();

    medicalRecordsRepository = new MedicalRecordsRepository();
    patientsRepository = new PatientsRepository();

    service = new GetMedicalRecordByPatientIdService(medicalRecordsRepository, patientsRepository);
  });

  // ── Prontuário já existe ─────────────────────────────────────────────────────
  describe('quando o prontuário já existe', () => {
    describe('para role DOCTOR', () => {
      it('deve retornar o prontuário completo incluindo prescrições', async () => {
        const record = makeMedicalRecord({
          prescriptions: [{ id: 'uuid-rx-001' } as Prescription],
        });
        vi.spyOn(medicalRecordsRepository, 'findByPatientId').mockResolvedValue(record);

        const result = await service.execute(makeParams({ role: 'DOCTOR' as Role }));

        expect(result).toMatchObject({ id: 'uuid-record-001' });
        expect((result as any).prescriptions).toBeDefined();
      });

      it('deve retornar o prontuário sem criar novo registro', async () => {
        vi.spyOn(medicalRecordsRepository, 'findByPatientId').mockResolvedValue(makeMedicalRecord());
        vi.spyOn(medicalRecordsRepository, 'create').mockResolvedValue(makeMedicalRecord());

        await service.execute(makeParams());

        expect(medicalRecordsRepository.create).not.toHaveBeenCalled();
      });
    });

    describe('para role NURSE', () => {
      it('deve retornar o prontuário sem o campo prescriptions', async () => {
        const record = makeMedicalRecord({
          prescriptions: [{ id: 'uuid-rx-001' } as Prescription],
        });
        vi.spyOn(medicalRecordsRepository, 'findByPatientId').mockResolvedValue(record);

        const result = await service.execute(makeParams({ role: 'NURSE' as Role }));

        expect((result as any).prescriptions).toBeUndefined();
      });

      it('deve retornar os demais campos do prontuário quando role é NURSE', async () => {
        vi.spyOn(medicalRecordsRepository, 'findByPatientId').mockResolvedValue(makeMedicalRecord());

        const result = await service.execute(makeParams({ role: 'NURSE' as Role }));

        expect(result).toMatchObject({ id: 'uuid-record-001', patientId: 'uuid-patient-001' });
      });
    });

    it.each(['DOCTOR', 'ADMIN', 'RECEPTIONIST'] as Role[])(
      'deve retornar o prontuário completo para role %s',
      async (role) => {
        const record = makeMedicalRecord({ prescriptions: [{ id: 'uuid-rx-001' } as Prescription] });
        vi.spyOn(medicalRecordsRepository, 'findByPatientId').mockResolvedValue(record);

        const result = await service.execute(makeParams({ role }));

        expect((result as any).prescriptions).toBeDefined();
      },
    );
  });

  // ── Prontuário não existe ainda ───────────────────────────────────────────────
  describe('quando o prontuário não existe', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findByPatientId').mockResolvedValue(null);
    });

    describe('e o paciente existe', () => {
      beforeEach(() => {
        vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
        vi.spyOn(medicalRecordsRepository, 'create').mockResolvedValue(makeMedicalRecord());
      });

      it('deve criar um novo prontuário para o paciente', async () => {
        await service.execute(makeParams());

        expect(medicalRecordsRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({ patientId: 'uuid-patient-001' }),
        );
      });

      it('deve retornar o novo prontuário com arrays vazios', async () => {
        const result = await service.execute(makeParams());

        expect((result as any).entries).toStrictEqual([]);
        expect((result as any).prescriptions).toStrictEqual([]);
        expect((result as any).examOrders).toStrictEqual([]);
      });

      it('deve buscar o paciente pelo patientId recebido', async () => {
        await service.execute(makeParams({ patientId: 'uuid-patient-001' }));

        expect(patientsRepository.findById).toHaveBeenCalledWith('uuid-patient-001');
      });

      it('não deve consultar paciente quando prontuário já existe', async () => {
        vi.spyOn(medicalRecordsRepository, 'findByPatientId').mockResolvedValue(makeMedicalRecord());

        await service.execute(makeParams());

        expect(patientsRepository.findById).not.toHaveBeenCalled();
      });
    });

    describe('e o paciente também não existe', () => {
      beforeEach(() => {
        vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);
      });

      it('deve lançar NotFoundError', async () => {
        await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
      });

      it('deve lançar erro com statusCode 404', async () => {
        await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
      });

      it('não deve criar prontuário quando paciente não existe', async () => {
        vi.spyOn(medicalRecordsRepository, 'create').mockResolvedValue(makeMedicalRecord());

        await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

        expect(medicalRecordsRepository.create).not.toHaveBeenCalled();
      });
    });
  });
});
