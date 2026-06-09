import { makeBedsRepository, makeHospitalizationsRepository } from '@/modules/hospitalizations/factories/repositories';
import {
  IUpdateBedStatusService,
  UpdateBedStatusService,
} from '@/modules/hospitalizations/services/UpdateBedStatusService';

export function makeUpdateBedStatusService(): IUpdateBedStatusService {
  return new UpdateBedStatusService(makeBedsRepository(), makeHospitalizationsRepository());
}
