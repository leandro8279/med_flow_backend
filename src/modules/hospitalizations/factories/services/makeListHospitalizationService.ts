import { makeHospitalizationsRepository } from '@/modules/hospitalizations/factories/repositories';
import {
  IListHospitalizationService,
  ListHospitalizationService,
} from '@/modules/hospitalizations/services/ListHospitalizationService';

export function makeListHospitalizationService(): IListHospitalizationService {
  return new ListHospitalizationService(makeHospitalizationsRepository());
}
