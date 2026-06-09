import { IAppointmentsRepository } from '@/modules/appointments/repositories';
import { IAuditLogsRepository } from '@/modules/audit-logs/repositories';
import { IExamOrdersRepository } from '@/modules/exams/repositories';
import { IHospitalizationsRepository } from '@/modules/hospitalizations/repositories';
import { IMedicalRecordsRepository, IPrescriptionsRepository } from '@/modules/medical-records/repositories';
import { IPatientsRepository } from '@/modules/patients/repositories';
import { IDispensationsRepository } from '@/modules/pharmacies/repositories';
import { Role } from '@/modules/users/enums/Role';

import { ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { IExportPatientService } from './IExportPatientService';

export class ExportPatientService implements IExportPatientService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly appointmentsRepository: IAppointmentsRepository,
    private readonly hospitalizationsRepository: IHospitalizationsRepository,
    private readonly medicalRecordsRepository: IMedicalRecordsRepository,
    private readonly prescriptionsRepository: IPrescriptionsRepository,
    private readonly examOrdersRepository: IExamOrdersRepository,
    private readonly dispensationsRepository: IDispensationsRepository,
    private readonly auditLogsRepository: IAuditLogsRepository,
  ) {}

  public async execute(params: IExportPatientService.Params): Promise<IExportPatientService.Response> {
    if (params.role === Role.PATIENT) {
      const ownPatient = await this.patientsRepository.findByUserId(params.userId);

      if (!ownPatient || ownPatient.id !== params.patientId) {
        throw new ForbiddenError('Acesso negado aos dados de outro paciente');
      }
    }

    const patient = await this.patientsRepository.findById(params.patientId, {
      guardian: true,
      allergies: true,
      chronicConditions: true,
    });

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    const [appointments, hospitalizations, medicalEntries, prescriptions, examOrders, dispensations] =
      await Promise.all([
        this.appointmentsRepository.listByPatientId(patient.id),
        this.hospitalizationsRepository.listByPatientId(patient.id),
        this.medicalRecordsRepository.listByPatientId(patient.id),
        this.prescriptionsRepository.listByPatientId(patient.id),
        this.examOrdersRepository.listByPatientId(patient.id),
        this.dispensationsRepository.listByPatientId(patient.id),
      ]);

    await this.auditLogsRepository.create({
      resource: 'patient',
      userId: params.userId,
      resourceId: patient.id,
      action: 'LGPD_DATA_EXPORT',
      details: { requestedBy: params.userId },
    });

    return {
      exportedAt: new Date().toISOString(),
      patient: { ...patient, cpf: `***.***.${patient.cpf.slice(-5)}` },
      appointments,
      hospitalizations,
      medicalEntries,
      prescriptions,
      examOrders,
      dispensations,
    };
  }
}
