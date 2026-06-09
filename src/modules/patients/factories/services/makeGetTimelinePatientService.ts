import { makeAppointmentsRepository } from '@/modules/appointments/factories/repositories';
import { makeExamOrdersRepository } from '@/modules/exams/factories/repositories';
import { makeHospitalizationsRepository } from '@/modules/hospitalizations/factories/repositories';
import {
  makeMedicalEntriesRepository,
  makeMedicalRecordsRepository,
  makePrescriptionsRepository,
} from '@/modules/medical-records/factories/repositories';
import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import {
  GetTimelinePatientService,
  IGetTimelinePatientService,
} from '@/modules/patients/services/GetTimelinePatientService';
import { makeDispensationsRepository } from '@/modules/pharmacies/factories/repositories';

export function makeGetTimelinePatientService(): IGetTimelinePatientService {
  return new GetTimelinePatientService(
    makePatientsRepository(),
    makeMedicalRecordsRepository(),
    makeAppointmentsRepository(),
    makeHospitalizationsRepository(),
    makeMedicalEntriesRepository(),
    makePrescriptionsRepository(),
    makeExamOrdersRepository(),
    makeDispensationsRepository(),
  );
}
