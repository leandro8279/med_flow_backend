import { medicationConfig } from '@/config/medication';

import { IMedicationsRepository } from '@/modules/medications/repositories';
import { IBatchRepository } from '@/modules/pharmacies/repositories';

import dayjs from 'dayjs';

import { IListMedicationAlertsServiceService } from './IListMedicationAlertsServiceService';

export class ListMedicationAlertsServiceService implements IListMedicationAlertsServiceService {
  constructor(
    private readonly medicationsRepository: IMedicationsRepository,
    private readonly batchRepository: IBatchRepository,
  ) {}

  public async execute(): Promise<IListMedicationAlertsServiceService.Response> {
    const alertDate = dayjs().add(medicationConfig.EXPIRY_ALERT_DAYS, 'day').toDate();

    const [lowStock, expiring, blocked] = await Promise.all([
      this.medicationsRepository.listLowStock(),
      this.batchRepository.listExpiringUntil(alertDate),
      this.batchRepository.listBlocked(),
    ]);

    return { lowStock, expiring, blocked };
  }
}
