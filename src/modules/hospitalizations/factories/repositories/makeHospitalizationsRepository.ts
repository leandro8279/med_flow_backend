import { HospitalizationsRepository, IHospitalizationsRepository } from '@/modules/hospitalizations/repositories';

export function makeHospitalizationsRepository(): IHospitalizationsRepository {
  return new HospitalizationsRepository();
}
