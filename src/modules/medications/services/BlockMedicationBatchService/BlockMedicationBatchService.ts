import { IMedicationsRepository } from '@/modules/medications/repositories';
import { IBatchRepository } from '@/modules/pharmacies/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { IBlockMedicationBatchService } from './IBlockMedicationBatchService';

export class BlockMedicationBatchService implements IBlockMedicationBatchService {
  constructor(
    private readonly batchRepository: IBatchRepository,
    private readonly medicationsRepository: IMedicationsRepository,
  ) {}

  public async execute(params: IBlockMedicationBatchService.Params): Promise<IBlockMedicationBatchService.Response> {
    const batch = await this.batchRepository.findById(params.batchId);

    if (!batch) {
      throw new NotFoundError('BATCH_NOT_FOUND', 'Lote não encontrado');
    }

    if (batch.medicationId !== params.medicationId) {
      throw new BusinessRuleError('BATCH_MISMATCH', 'Lote não pertence a este medicamento');
    }

    const medication = await this.medicationsRepository.findById(params.medicationId);

    if (!medication) {
      throw new NotFoundError('MEDICATION_NOT_FOUND', 'Medicamento não encontrado');
    }

    return this.batchRepository.update(batch.id, {
      isBlocked: true,
      blockReason: params.reason ?? 'Bloqueado manualmente',
    });
  }
}
