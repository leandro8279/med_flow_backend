import { makePatientsRepository, makePatientHistoryRepository } from "@/modules/patients/factories/repositories";
import { UpdatePatientService, IUpdatePatientService } from "@/modules/patients/services/UpdatePatientService";

export function makeUpdatePatientService(): IUpdatePatientService {
  const patientsRepository = makePatientsRepository();
  const patientHistoryRepository = makePatientHistoryRepository();
  return new UpdatePatientService(patientsRepository, patientHistoryRepository);
}
