import {
    makeChronicConditionsRepository, makePatientsRepository
} from '@/modules/patients/factories/repositories';
import {
    AddChronicConditionPatientService, IAddChronicConditionPatientService
} from '@/modules/patients/services/AddChronicConditionPatientService';

export function makeAddChronicConditionPatientService(): IAddChronicConditionPatientService {
  return new AddChronicConditionPatientService(makePatientsRepository(), makeChronicConditionsRepository());
}
