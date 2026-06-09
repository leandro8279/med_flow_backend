import { makeAppointmentsRepository } from '@/modules/appointments/factories/repositories';
import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories';
import { makeExamOrdersRepository } from '@/modules/exams/factories/repositories';
import { makeHospitalizationsRepository } from '@/modules/hospitalizations/factories/repositories';
import {
  makeMedicalRecordsRepository,
  makePrescriptionsRepository,
} from '@/modules/medical-records/factories/repositories';
import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import { ExportPatientService, IExportPatientService } from '@/modules/patients/services/ExportPatientService';
import { makeDispensationsRepository } from '@/modules/pharmacies/factories/repositories';

export function makeExportPatientService(): IExportPatientService {
  return new ExportPatientService(
    makePatientsRepository(),
    makeAppointmentsRepository(),
    makeHospitalizationsRepository(),
    makeMedicalRecordsRepository(),
    makePrescriptionsRepository(),
    makeExamOrdersRepository(),
    makeDispensationsRepository(),
    makeAuditLogsRepository(),
  );
}
