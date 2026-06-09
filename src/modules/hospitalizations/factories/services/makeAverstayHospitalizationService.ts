import { makeHospitalizationsRepository } from '@/modules/hospitalizations/factories/repositories';
import { AverstayHospitalizationService, IAverstayHospitalizationService } from '@/modules/hospitalizations/services/AverstayHospitalizationService';

export function makeAverstayHospitalizationService(): IAverstayHospitalizationService {
  return new AverstayHospitalizationService(makeHospitalizationsRepository());
}
