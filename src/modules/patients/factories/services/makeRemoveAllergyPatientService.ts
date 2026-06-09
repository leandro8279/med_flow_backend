import {
    makeAllergiesRepository, makePatientsRepository
} from '@/modules/patients/factories/repositories';
import {
    IRemoveAllergyPatientService, RemoveAllergyPatientService
} from '@/modules/patients/services/RemoveAllergyPatientService';

export function makeRemoveAllergyPatientService(): IRemoveAllergyPatientService {
  return new RemoveAllergyPatientService(makePatientsRepository(), makeAllergiesRepository());
}
