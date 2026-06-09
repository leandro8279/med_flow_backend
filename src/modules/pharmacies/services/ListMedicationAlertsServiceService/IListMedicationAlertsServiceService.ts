import { Medication } from '@/modules/medications/entities/Medication';
import { Batch } from '@/modules/pharmacies/entities/Batch';

export namespace IListMedicationAlertsServiceService {
  export type Response = {
    blocked: Batch[];
    expiring: Batch[];
    lowStock: Medication[];
  };
}

export interface IListMedicationAlertsServiceService {
  execute(): Promise<IListMedicationAlertsServiceService.Response>;
}
