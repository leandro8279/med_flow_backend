import { AuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';
import { IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository/IAuditLogsRepository';
import {
  AppointmentsRepository,
  IAppointmentsRepository,
} from '@/modules/appointments/repositories/AppointmentsRepository';
import {
  ExamOrdersRepository,
  IExamOrdersRepository,
} from '@/modules/exams/repositories/ExamOrdersRepository';
import {
  HospitalizationsRepository,
  IHospitalizationsRepository,
} from '@/modules/hospitalizations/repositories/HospitalizationsRepository';
import {
  IMedicalRecordsRepository,
  MedicalRecordsRepository,
} from '@/modules/medical-records/repositories/MedicalRecordsRepository';
import {
  IPrescriptionsRepository,
  PrescriptionsRepository,
} from '@/modules/medical-records/repositories/PrescriptionsRepository';
import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';
import {
  DispensationsRepository,
  IDispensationsRepository,
} from '@/modules/pharmacies/repositories/DispensationsRepository';
import { Role } from '@/modules/users/enums/Role';

import { ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IExportPatientService } from './IExportPatientService';
import { ExportPatientService } from './ExportPatientService';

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
  overrides: Partial<IExportPatientService.Params> = {},
): IExportPatientService.Params => ({
  role: 'DOCTOR' as any,
  userId: 'uuid-user-001',
  patientId: 'uuid-pat-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ExportPatientService', () => {
  let patientsRepository: IPatientsRepository;
  let appointmentsRepository: IAppointmentsRepository;
  let hospitalizationsRepository: IHospitalizationsRepository;
  let medicalRecordsRepository: IMedicalRecordsRepository;
  let prescriptionsRepository: IPrescriptionsRepository;
  let examOrdersRepository: IExamOrdersRepository;
  let dispensationsRepository: IDispensationsRepository;
  let auditLogsRepository: IAuditLogsRepository;
  let service: IExportPatientService;

  beforeEach(() => {
    vi.restoreAllMocks();

    patientsRepository = new PatientsRepository();
    appointmentsRepository = new AppointmentsRepository();
    hospitalizationsRepository = new HospitalizationsRepository();
    medicalRecordsRepository = new MedicalRecordsRepository();
    prescriptionsRepository = new PrescriptionsRepository();
    examOrdersRepository = new ExamOrdersRepository();
    dispensationsRepository = new DispensationsRepository();
    auditLogsRepository = new AuditLogsRepository();

    service = new ExportPatientService(
      patientsRepository,
      appointmentsRepository,
      hospitalizationsRepository,
      medicalRecordsRepository,
      prescriptionsRepository,
      examOrdersRepository,
      dispensationsRepository,
      auditLogsRepository,
    );
  });

  // ── Setup comum ──────────────────────────────────────────────────────────────
  function setupHappyPath(patient: Patient = makePatient()) {
    vi.spyOn(patientsRepository, 'findById').mockResolvedValue(patient);
    vi.spyOn(appointmentsRepository, 'listByPatientId').mockResolvedValue([]);
    vi.spyOn(hospitalizationsRepository, 'listByPatientId').mockResolvedValue([]);
    vi.spyOn(medicalRecordsRepository, 'listByPatientId').mockResolvedValue([]);
    vi.spyOn(prescriptionsRepository, 'listByPatientId').mockResolvedValue([]);
    vi.spyOn(examOrdersRepository, 'listByPatientId').mockResolvedValue([]);
    vi.spyOn(dispensationsRepository, 'listByPatientId').mockResolvedValue([]);
    vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
  }

  // ── Caso feliz — roles não-PATIENT ────────────────────────────────────────────
  describe('quando role não é PATIENT', () => {
    it.each([Role.DOCTOR, Role.ADMIN, Role.NURSE])('deve exportar dados para role %s', async (role) => {
      setupHappyPath();

      const result = await service.execute(makeParams({ role: role as any }));

      expect(result).toHaveProperty('patient');
      expect(result).toHaveProperty('exportedAt');
    });

    it('deve retornar exportedAt como string ISO', async () => {
      setupHappyPath();

      const result = await service.execute(makeParams());

      expect(typeof result.exportedAt).toBe('string');
      expect(() => new Date(result.exportedAt)).not.toThrow();
    });

    it('deve mascarar os últimos 5 dígitos do CPF na resposta', async () => {
      setupHappyPath(makePatient({ cpf: '52998224725' }));

      const result = await service.execute(makeParams());

      expect((result.patient as any).cpf).toBe('***.***.24725');
    });

    it('deve criar log de auditoria com action LGPD_DATA_EXPORT', async () => {
      setupHappyPath();

      await service.execute(makeParams());

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'LGPD_DATA_EXPORT', resource: 'patient' }),
      );
    });

    it('deve retornar as 6 coleções de dados na resposta', async () => {
      setupHappyPath();

      const result = await service.execute(makeParams());

      expect(result).toHaveProperty('appointments');
      expect(result).toHaveProperty('hospitalizations');
      expect(result).toHaveProperty('medicalEntries');
      expect(result).toHaveProperty('prescriptions');
      expect(result).toHaveProperty('examOrders');
      expect(result).toHaveProperty('dispensations');
    });

    it('deve buscar paciente com relations guardian, allergies e chronicConditions', async () => {
      setupHappyPath();

      await service.execute(makeParams());

      expect(patientsRepository.findById).toHaveBeenCalledWith(
        'uuid-pat-001',
        expect.objectContaining({ guardian: true, allergies: true, chronicConditions: true }),
      );
    });
  });

  // ── Role PATIENT — próprio registro ───────────────────────────────────────────
  describe('quando role é PATIENT e o userId corresponde ao próprio paciente', () => {
    it('deve exportar os dados corretamente', async () => {
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(makePatient({ id: 'uuid-pat-001' }));
      setupHappyPath();

      const result = await service.execute(makeParams({ role: Role.PATIENT as any, userId: 'uuid-user-001', patientId: 'uuid-pat-001' }));

      expect(result).toHaveProperty('patient');
    });
  });

  // ── Role PATIENT — outro registro ─────────────────────────────────────────────
  describe('quando role é PATIENT e tenta exportar dados de outro paciente', () => {
    it('deve lançar ForbiddenError', async () => {
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(makePatient({ id: 'uuid-pat-outro' }));

      await expect(
        service.execute(makeParams({ role: Role.PATIENT as any, userId: 'uuid-user-001', patientId: 'uuid-pat-001' })),
      ).rejects.toThrowError(ForbiddenError);
    });

    it('deve lançar ForbiddenError quando findByUserId retorna null', async () => {
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(null);

      await expect(
        service.execute(makeParams({ role: Role.PATIENT as any })),
      ).rejects.toThrowError(ForbiddenError);
    });
  });

  // ── Paciente não encontrado ───────────────────────────────────────────────────
  describe('quando o paciente não é encontrado', () => {
    it('deve lançar NotFoundError', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);

      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve criar log de auditoria quando paciente não existe', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(auditLogsRepository.create).not.toHaveBeenCalled();
    });
  });
});
