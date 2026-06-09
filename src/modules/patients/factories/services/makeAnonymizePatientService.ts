import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories/makeAuditLogsRepository';
import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import { AnonymizePatientService, IAnonymizePatientService } from '@/modules/patients/services/AnonymizePatientService';

export function makeAnonymizePatientService(): IAnonymizePatientService {
  return new AnonymizePatientService(makePatientsRepository(), makeAuditLogsRepository());
}
