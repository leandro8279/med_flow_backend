import { IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';
import { IMedicationsRepository } from '@/modules/medications/repositories';
import { IBatchRepository, IDispensationsRepository } from '@/modules/pharmacies/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { IReturnDispensedMedicationService } from './IReturnDispensedMedicationService';

export class ReturnDispensedMedicationService implements IReturnDispensedMedicationService {
  constructor(
    private readonly dispensationsRepository: IDispensationsRepository,
    private readonly batchRepository: IBatchRepository,
    private readonly medicationsRepository: IMedicationsRepository,
    private readonly auditLogsRepository: IAuditLogsRepository,
  ) {}

  public async execute(
    params: IReturnDispensedMedicationService.Params,
  ): Promise<IReturnDispensedMedicationService.Response> {
    const dispensation = await this.dispensationsRepository.findById(params.dispensationId, {
      items: { batch: true },
      medication: true,
    });

    if (!dispensation) {
      throw new NotFoundError('DISPENSATION_NOT_FOUND', 'Dispensação não encontrado');
    }

    if (dispensation.isReturned) {
      throw new BusinessRuleError('ALREADY_RETURNED', 'Esta dispensação já foi devolvida');
    }

    if (params.quantity > dispensation.quantity) {
      throw new BusinessRuleError('RETURN_QTY_EXCEEDS', 'Quantidade a devolver excede a dispensada');
    }

    const batchItem = dispensation.items?.[0];

    await this.dispensationsRepository.update(dispensation.id, {
      isReturned: true,
      returnedAt: new Date(),
      returnReason: params.reason,
    });

    if (params.destination === 'RESTOCK' && batchItem) {
      await Promise.all([
        this.batchRepository.increment(batchItem.batchId, params.quantity),
        this.medicationsRepository.increment(dispensation.medicationId, params.quantity),
        this.auditLogsRepository.create({
          userId: params.userId,
          resource: 'dispensation',
          action: 'MEDICATION_RETURN',
          resourceId: params.dispensationId,
          details: {
            reason: params.reason,
            quantity: params.quantity,
            destination: params.destination,
            medicationName: dispensation.medication?.name,
          },
        }),
      ]);
    }
  }
}
