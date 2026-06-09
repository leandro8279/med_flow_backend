import { Medication } from '@/modules/medications/entities/Medication';
import { Batch } from '@/modules/pharmacies/entities/Batch';

export namespace IListMedicationStockAlertsService {
  export type Response = {
    blocked: Batch[];
    expiring: Batch[];
    lowStock: Medication[];
  };
}

export interface IListMedicationStockAlertsService {
  execute(): Promise<IListMedicationStockAlertsService.Response>;
}
