import { IPatientsRepository, PatientsRepository } from '@/modules/patients/repositories/PatientsRepository';

export function makePatientsRepository(): IPatientsRepository {
  return new PatientsRepository();
}
