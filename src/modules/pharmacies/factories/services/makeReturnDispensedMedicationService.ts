import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories/makeAuditLogsRepository';
import { makeMedicationsRepository } from '@/modules/medications/factories/repositories/makeMedicationsRepository';
import { makeBatchRepository, makeDispensationsRepository } from '@/modules/pharmacies/factories/repositories';
import {
  IReturnDispensedMedicationService,
  ReturnDispensedMedicationService,
} from '@/modules/pharmacies/services/ReturnDispensedMedicationService';

export function makeReturnDispensedMedicationService(): IReturnDispensedMedicationService {
  return new ReturnDispensedMedicationService(
    makeDispensationsRepository(),
    makeBatchRepository(),
    makeMedicationsRepository(),
    makeAuditLogsRepository(),
  );
}
