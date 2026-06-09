import { Appointment } from '@/modules/appointments/entities/Appointment';
import { IAppointmentsRepository } from '@/modules/appointments/repositories';
import { ExamOrder } from '@/modules/exams/entities/ExamOrder';
import { IExamOrdersRepository } from '@/modules/exams/repositories';
import { Hospitalization } from '@/modules/hospitalizations/entities/Hospitalization';
import { IHospitalizationsRepository } from '@/modules/hospitalizations/repositories';
import { MedicalEntry } from '@/modules/medical-records/entities/MedicalEntry';
import { Prescription } from '@/modules/medical-records/entities/Prescription';
import {
  IMedicalEntriesRepository,
  IMedicalRecordsRepository,
  IPrescriptionsRepository,
} from '@/modules/medical-records/repositories';
import { IPatientsRepository } from '@/modules/patients/repositories';
import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';
import { IDispensationsRepository } from '@/modules/pharmacies/repositories';
import { Role } from '@/modules/users/enums/Role';

import { ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { IGetTimelinePatientService } from './IGetTimelinePatientService';

export class GetTimelinePatientService implements IGetTimelinePatientService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly medicalRecordsRepository: IMedicalRecordsRepository,
    private readonly appointmentsRepository: IAppointmentsRepository,
    private readonly hospitalizationsRepository: IHospitalizationsRepository,
    private readonly medicalEntriesRepository: IMedicalEntriesRepository,
    private readonly prescriptionsRepository: IPrescriptionsRepository,
    private readonly examOrdersRepository: IExamOrdersRepository,
    private readonly dispensationsRepository: IDispensationsRepository,
  ) {}

  public async execute(params: IGetTimelinePatientService.Params): Promise<IGetTimelinePatientService.Response> {
    const types = params.types.split(',').map((t) => t.trim().toUpperCase());
    const patient = await this.patientsRepository.findById(params.patientId);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    if (params.role === Role.PATIENT && params.userId !== patient.userId) {
      throw new ForbiddenError();
    }

    const medicalRecord = await this.medicalRecordsRepository.findByPatientId(patient.id);

    const medicalRecordId = medicalRecord?.id || null;

    const include = (t: string) => !types || types.includes(t);

    const [appointments, hospitalizations, entries, prescriptions, examOrders, dispensations] = await Promise.all([
      include('APPOINTMENT') ? this.appointmentsRepository.listByPatientId(patient.id) : [],
      include('HOSPITALIZATION') ? this.hospitalizationsRepository.listByPatientId(patient.id) : [],
      include('MEDICAL_ENTRY') && medicalRecordId
        ? this.medicalEntriesRepository.listByMedicalRecordId(medicalRecordId)
        : [],
      include('PRESCRIPTION') && medicalRecordId
        ? this.prescriptionsRepository.listByMedicalRecordId(medicalRecordId)
        : [],
      include('EXAM_ORDER') && medicalRecordId ? this.examOrdersRepository.listByMedicalRecordId(medicalRecordId) : [],
      include('DISPENSATION') ? this.dispensationsRepository.listByPatientId(patient.id) : [],
    ]);

    const events: IGetTimelinePatientService.TimelineEvent[] = [
      ...appointments.map((a: Appointment) => ({
        type: 'APPOINTMENT',
        date: a.scheduledAt,
        summary: `Consulta ${a.status.toLowerCase()} — Dr. ${(a as { doctor?: { name: string } }).doctor?.name ?? 'N/A'}`,
        data: a,
      })),
      ...hospitalizations.map((h: Hospitalization) => ({
        type: 'HOSPITALIZATION',
        date: h.admittedAt,
        summary: `Internação ${h.status.toLowerCase()} — ${(h as { bed?: { ward?: { name: string } } }).bed?.ward?.name ?? ''}`,
        data: h,
      })),
      ...entries.map((e: MedicalEntry) => ({
        type: 'MEDICAL_ENTRY',
        date: e.createdAt,
        summary: `Registro clínico (${e.type.toLowerCase().replace(/_/g, ' ')}) por ${(e as { author?: { name: string } }).author?.name ?? 'N/A'}`,
        data: e,
      })),
      ...prescriptions.map((p: Prescription) => ({
        type: 'PRESCRIPTION',
        date: p.createdAt,
        summary: `Prescrição por Dr. ${(p as { prescriber?: { name: string } }).prescriber?.name ?? 'N/A'} — ${(p as { items?: unknown[] }).items?.length ?? 0} item(s)`,
        data: p,
      })),
      ...examOrders.map((e: ExamOrder) => ({
        type: 'EXAM_ORDER',
        date: e.createdAt,
        summary: `Pedido de exame: ${(e as { examType?: { name: string } }).examType?.name ?? 'N/A'} (${e.status.toLowerCase()})`,
        data: e,
      })),
      ...dispensations.map((d: Dispensation) => ({
        type: 'DISPENSATION',
        date: d.createdAt,
        summary: `Dispensação: ${(d as { medication?: { name: string } }).medication?.name ?? 'N/A'} — ${d.quantity} unid.`,
        data: d,
      })),
    ];

    events.sort((a, b) => b.date.getTime() - a.date.getTime());

    const total = events.length;
    const results = events.slice((params.page - 1) * params.limit, params.page * params.limit);

    return { results, total };
  }
}
