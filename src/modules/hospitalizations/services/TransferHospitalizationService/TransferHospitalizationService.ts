import { BedStatus } from '@/modules/hospitalizations/entities/Bed';
import {
  IBedsRepository,
  IBedTransfersRepository,
  IHospitalizationsRepository,
} from '@/modules/hospitalizations/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { ITransferHospitalizationService } from './ITransferHospitalizationService';

export class TransferHospitalizationService implements ITransferHospitalizationService {
  constructor(
    private readonly hospitalizationsRepository: IHospitalizationsRepository,
    private readonly bedsRepository: IBedsRepository,
    private readonly bedTransfersRepository: IBedTransfersRepository,
  ) {}

  public async execute(
    params: ITransferHospitalizationService.Params,
  ): Promise<ITransferHospitalizationService.Response> {
    const hospitalization = await this.hospitalizationsRepository.findById(params.hospitalizationId);

    if (!hospitalization) {
      throw new NotFoundError('HOSPITALIZATION_NOT_FOUND', 'Internação não encontrado');
    }

    const newBed = await this.bedsRepository.findById(params.toBedId);
    if (!newBed || newBed.status !== BedStatus.AVAILABLE) {
      throw new BusinessRuleError('BED_UNAVAILABLE', 'Leito de destino não disponível');
    }

    await Promise.all([
      this.hospitalizationsRepository.update(hospitalization.id, { bedId: newBed.id }),
      this.bedsRepository.update(hospitalization.bedId, { status: BedStatus.CLEANING }),
      this.bedsRepository.update(newBed.id, { status: BedStatus.OCCUPIED }),
      this.bedTransfersRepository.create({
        toBedId: newBed.id,
        reason: params.reason,
        transferredBy: params.userId,
        fromBedId: hospitalization.bedId,
        hospitalizationId: hospitalization.id,
      }),
    ]);

    return this.hospitalizationsRepository.findById(params.hospitalizationId, { ward: true });
  }
}
