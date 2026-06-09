import { makeBedsRepository, makeHospitalizationsRepository } from '@/modules/hospitalizations/factories/repositories';
import {
  DischargeHospitalizationService,
  IDischargeHospitalizationService,
} from '@/modules/hospitalizations/services/DischargeHospitalizationService';

export function makeDischargeHospitalizationService(): IDischargeHospitalizationService {
  return new DischargeHospitalizationService(makeHospitalizationsRepository(), makeBedsRepository());
}
