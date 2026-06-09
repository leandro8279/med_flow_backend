import { BedStatus } from '@/modules/hospitalizations/entities/Bed';
import { IBedsRepository, IHospitalizationsRepository } from '@/modules/hospitalizations/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { IUpdateBedStatusService } from './IUpdateBedStatusService';

export class UpdateBedStatusService implements IUpdateBedStatusService {
  constructor(
    private readonly bedsRepository: IBedsRepository,
    private readonly hospitalizationsRepository: IHospitalizationsRepository,
  ) {}

  public async execute(params: IUpdateBedStatusService.Params): Promise<IUpdateBedStatusService.Response> {
    const bed = await this.bedsRepository.findById(params.bedId);

    if (!bed) {
      throw new NotFoundError('BED_NOT_FOUND', 'Leito não encontrado');
    }

    if (bed.status === BedStatus.OCCUPIED && params.status !== BedStatus.OCCUPIED) {
      const activeHosp = await this.hospitalizationsRepository.findByBedId(bed.id);

      if (activeHosp) {
        throw new BusinessRuleError('BED_OCCUPIED', 'Não é possível alterar status de leito com paciente internado');
      }
    }

    return this.bedsRepository.update(bed.id, { status: params.status });
  }
}
