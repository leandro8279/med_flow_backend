import { medicationConfig } from '@/config/medication';

import { IMedicationsRepository } from '@/modules/medications/repositories';
import { IBatchRepository } from '@/modules/pharmacies/repositories';

import dayjs from 'dayjs';

import { IListMedicationStockAlertsService } from './IListMedicationStockAlertsService';

export class ListMedicationStockAlertsService implements IListMedicationStockAlertsService {
  constructor(
    private readonly batchRepository: IBatchRepository,
    private readonly medicationsRepository: IMedicationsRepository,
  ) {}

  public async execute(): Promise<IListMedicationStockAlertsService.Response> {
    const alertDate = dayjs().add(medicationConfig.EXPIRY_ALERT_DAYS, 'day').toDate();

    const [expiring, blocked, lowStock] = await Promise.all([
      this.batchRepository.listExpiringBatches(alertDate),
      this.batchRepository.listBlockedBatches(),
      this.medicationsRepository.listLowStock(),
    ]);

    return { blocked, expiring, lowStock };
  }
}
