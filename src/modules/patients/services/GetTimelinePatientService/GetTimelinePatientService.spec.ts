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
  IMedicalEntriesRepository,
  MedicalEntriesRepository,
} from '@/modules/medical-records/repositories/MedicalEntriesRepository';
import {
  IMedicalRecordsRepository,
  MedicalRecordsRepository,
} from '@/modules/medical-records/repositories/MedicalRecordsRepository';
import {
  IPrescriptionsRepository,
  PrescriptionsRepository,
} from '@/modules/medical-records/repositories/PrescriptionsRepository';
import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';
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

import { IGetTimelinePatientService } from './IGetTimelinePatientService';
import { GetTimelinePatientService } from './GetTimelinePatientService';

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

function makeMedicalRecord(overrides: Partial<MedicalRecord> = {}): MedicalRecord {
  return {
    id: 'uuid-record-001',
    patientId: 'uuid-pat-001',
    patient: null as any,
    entries: [],
    prescriptions: [],
    examOrders: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeAppointment(date: Date) {
  return { id: 'uuid-appt-001', scheduledAt: date, status: 'SCHEDULED', doctor: { name: 'Dr. Ana' } } as any;
}

function makeDispensation(date: Date) {
  return { id: 'uuid-disp-001', createdAt: date, quantity: 10, medication: { name: 'Dipirona' } } as any;
}

const makeParams = (
  overrides: Partial<IGetTimelinePatientService.Params> = {},
): IGetTimelinePatientService.Params => ({
  patientId: 'uuid-pat-001',
  role: 'DOCTOR' as any,
  userId: 'uuid-user-001',
  types: 'APPOINTMENT,HOSPITALIZATION,MEDICAL_ENTRY,PRESCRIPTION,EXAM_ORDER,DISPENSATION',
  page: 1,
  limit: 10,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetTimelinePatientService', () => {
  let patientsRepository: IPatientsRepository;
  let medicalRecordsRepository: IMedicalRecordsRepository;
  let appointmentsRepository: IAppointmentsRepository;
  let hospitalizationsRepository: IHospitalizationsRepository;
  let medicalEntriesRepository: IMedicalEntriesRepository;
  let prescriptionsRepository: IPrescriptionsRepository;
  let examOrdersRepository: IExamOrdersRepository;
  let dispensationsRepository: IDispensationsRepository;
  let service: IGetTimelinePatientService;

  beforeEach(() => {
    vi.restoreAllMocks();

    patientsRepository = new PatientsRepository();
    medicalRecordsRepository = new MedicalRecordsRepository();
    appointmentsRepository = new AppointmentsRepository();
    hospitalizationsRepository = new HospitalizationsRepository();
    medicalEntriesRepository = new MedicalEntriesRepository();
    prescriptionsRepository = new PrescriptionsRepository();
    examOrdersRepository = new ExamOrdersRepository();
    dispensationsRepository = new DispensationsRepository();

    service = new GetTimelinePatientService(
      patientsRepository,
      medicalRecordsRepository,
      appointmentsRepository,
      hospitalizationsRepository,
      medicalEntriesRepository,
      prescriptionsRepository,
      examOrdersRepository,
      dispensationsRepository,
    );
  });

  function setupEmptyTimeline(patient: Patient = makePatient()) {
    vi.spyOn(patientsRepository, 'findById').mockResolvedValue(patient);
    vi.spyOn(medicalRecordsRepository, 'findByPatientId').mockResolvedValue(makeMedicalRecord());
    vi.spyOn(appointmentsRepository, 'listByPatientId').mockResolvedValue([]);
    vi.spyOn(hospitalizationsRepository, 'listByPatientId').mockResolvedValue([]);
    vi.spyOn(medicalEntriesRepository, 'listByMedicalRecordId').mockResolvedValue([]);
    vi.spyOn(prescriptionsRepository, 'listByMedicalRecordId').mockResolvedValue([]);
    vi.spyOn(examOrdersRepository, 'listByMedicalRecordId').mockResolvedValue([]);
    vi.spyOn(dispensationsRepository, 'listByPatientId').mockResolvedValue([]);
  }

  // ── Paciente não encontrado ───────────────────────────────────────────────────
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

  // ── Role PATIENT — acesso negado ──────────────────────────────────────────────
  describe('quando role é PATIENT', () => {
    it('deve lançar ForbiddenError quando userId não corresponde ao userId do paciente', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ userId: 'uuid-user-dono' }));

      await expect(
        service.execute(makeParams({ role: Role.PATIENT as any, userId: 'uuid-user-outro' })),
      ).rejects.toThrowError(ForbiddenError);
    });

    it('deve permitir acesso quando userId corresponde ao userId do paciente', async () => {
      setupEmptyTimeline(makePatient({ userId: 'uuid-user-001' }));

      await expect(
        service.execute(makeParams({ role: Role.PATIENT as any, userId: 'uuid-user-001' })),
      ).resolves.not.toThrow();
    });
  });

  // ── Estrutura da resposta ────────────────────────────────────────────────────
  describe('estrutura da resposta', () => {
    beforeEach(() => {
      setupEmptyTimeline();
    });

    it('deve retornar results e total', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveProperty('results');
      expect(result).toHaveProperty('total');
    });

    it('deve retornar total = 0 quando não há eventos', async () => {
      const result = await service.execute(makeParams());

      expect(result.total).toBe(0);
      expect(result.results).toHaveLength(0);
    });
  });

  // ── Ordenação por data DESC ──────────────────────────────────────────────────
  describe('ordenação dos eventos', () => {
    it('deve retornar eventos ordenados por data decrescente', async () => {
      setupEmptyTimeline();
      const older = new Date('2026-01-01T00:00:00.000Z');
      const newer = new Date('2026-06-01T00:00:00.000Z');
      vi.spyOn(appointmentsRepository, 'listByPatientId').mockResolvedValue([
        makeAppointment(older),
        makeAppointment(newer),
      ]);

      const result = await service.execute(makeParams({ types: 'APPOINTMENT' }));

      expect(result.results[0].date.getTime()).toBeGreaterThan(result.results[1].date.getTime());
    });
  });

  // ── Paginação ─────────────────────────────────────────────────────────────────
  describe('paginação', () => {
    it('deve retornar apenas o número de eventos igual ao limit', async () => {
      setupEmptyTimeline();
      vi.spyOn(appointmentsRepository, 'listByPatientId').mockResolvedValue(
        Array.from({ length: 5 }, (_, i) =>
          makeAppointment(new Date(`2026-0${i + 1}-01T00:00:00.000Z`)),
        ),
      );

      const result = await service.execute(makeParams({ types: 'APPOINTMENT', page: 1, limit: 3 }));

      expect(result.results).toHaveLength(3);
      expect(result.total).toBe(5);
    });

    it('deve retornar a segunda página corretamente', async () => {
      setupEmptyTimeline();
      vi.spyOn(appointmentsRepository, 'listByPatientId').mockResolvedValue(
        Array.from({ length: 5 }, (_, i) =>
          makeAppointment(new Date(`2026-0${i + 1}-01T00:00:00.000Z`)),
        ),
      );

      const result = await service.execute(makeParams({ types: 'APPOINTMENT', page: 2, limit: 3 }));

      expect(result.results).toHaveLength(2);
    });
  });

  // ── Filtro de tipos ───────────────────────────────────────────────────────────
  describe('filtro de tipos', () => {
    it('deve chamar apenas appointmentsRepository quando types = APPOINTMENT', async () => {
      setupEmptyTimeline();

      await service.execute(makeParams({ types: 'APPOINTMENT' }));

      expect(appointmentsRepository.listByPatientId).toHaveBeenCalled();
      expect(hospitalizationsRepository.listByPatientId).not.toHaveBeenCalled();
      expect(dispensationsRepository.listByPatientId).not.toHaveBeenCalled();
    });

    it('deve chamar apenas dispensationsRepository quando types = DISPENSATION', async () => {
      setupEmptyTimeline();

      await service.execute(makeParams({ types: 'DISPENSATION' }));

      expect(dispensationsRepository.listByPatientId).toHaveBeenCalled();
      expect(appointmentsRepository.listByPatientId).not.toHaveBeenCalled();
    });

    it('deve retornar empty quando prontuário não existe e types inclui MEDICAL_ENTRY', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(medicalRecordsRepository, 'findByPatientId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'listByPatientId').mockResolvedValue([]);
      vi.spyOn(hospitalizationsRepository, 'listByPatientId').mockResolvedValue([]);
      vi.spyOn(dispensationsRepository, 'listByPatientId').mockResolvedValue([]);
      const entriesSpy = vi.spyOn(medicalEntriesRepository, 'listByMedicalRecordId').mockResolvedValue([]);
      vi.spyOn(prescriptionsRepository, 'listByMedicalRecordId').mockResolvedValue([]);
      vi.spyOn(examOrdersRepository, 'listByMedicalRecordId').mockResolvedValue([]);

      const result = await service.execute(makeParams({ types: 'MEDICAL_ENTRY,PRESCRIPTION,EXAM_ORDER' }));

      expect(result.results).toHaveLength(0);
      expect(entriesSpy).not.toHaveBeenCalled();
    });
  });

  // ── Tipo de evento mapeado ────────────────────────────────────────────────────
  describe('mapeamento de eventos', () => {
    it('deve incluir o type correto nos eventos de consulta', async () => {
      setupEmptyTimeline();
      vi.spyOn(appointmentsRepository, 'listByPatientId').mockResolvedValue([
        makeAppointment(new Date('2026-06-01T00:00:00.000Z')),
      ]);

      const result = await service.execute(makeParams({ types: 'APPOINTMENT' }));

      expect(result.results[0].type).toBe('APPOINTMENT');
    });

    it('deve incluir type DISPENSATION para dispensações', async () => {
      setupEmptyTimeline();
      vi.spyOn(dispensationsRepository, 'listByPatientId').mockResolvedValue([
        makeDispensation(new Date('2026-06-01T00:00:00.000Z')),
      ]);

      const result = await service.execute(makeParams({ types: 'DISPENSATION' }));

      expect(result.results[0].type).toBe('DISPENSATION');
    });
  });
});
