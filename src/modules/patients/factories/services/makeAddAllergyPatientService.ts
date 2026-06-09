import {
    makeAllergiesRepository, makePatientsRepository
} from '@/modules/patients/factories/repositories';
import {
    AddAllergyPatientService, IAddAllergyPatientService
} from '@/modules/patients/services/AddAllergyPatientService';

export function makeAddAllergyPatientService(): IAddAllergyPatientService {
  return new AddAllergyPatientService(makePatientsRepository(), makeAllergiesRepository());
}
