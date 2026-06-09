import { medicationConfig } from '@/config/medication';

import { IMedicationsRepository } from '@/modules/medications/repositories';
import { IBatchRepository } from '@/modules/pharmacies/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import dayjs from 'dayjs';

import { ICreateBatchService } from './ICreateBatchService';

export class CreateBatchService implements ICreateBatchService {
  constructor(
    private readonly batchRepository: IBatchRepository,
    private readonly medicationsRepository: IMedicationsRepository,
  ) {}

  public async execute(params: ICreateBatchService.Params): Promise<ICreateBatchService.Response> {
    const medication = await this.medicationsRepository.findById(params.medicationId);

    if (!medication) {
      throw new NotFoundError('MEDICATION_NOT_FOUND', 'Medicamento não encontrado');
    }

    const expirationDate = new Date(params.expirationDate);
    const isExpiring = dayjs(expirationDate).diff(dayjs(), 'day') <= medicationConfig.EXPIRY_ALERT_DAYS;

    const [batch] = await Promise.all([
      this.batchRepository.create({
        expirationDate,
        quantity: params.quantity,
        medicationId: medication.id,
        supplierId: params.supplierId,
        batchNumber: params.batchNumber,
        remainingQuantity: params.quantity,
        purchasePrice: params.purchasePrice,
        manufacturingDate: params.manufacturingDate ? new Date(params.manufacturingDate) : undefined,
      }),
      this.medicationsRepository.increment(medication.id, params.quantity),
    ]);

    return {
      batch: batch,
      warnings: isExpiring
        ? [
            {
              code: 'BATCH_EXPIRING_SOON',
              message: `Lote vence em menos de ${medicationConfig.EXPIRY_ALERT_DAYS} dias`,
            },
          ]
        : [],
    };
  }
}
