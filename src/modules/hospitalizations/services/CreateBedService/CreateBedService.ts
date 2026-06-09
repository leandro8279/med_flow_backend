import { IBedsRepository, IWardsRepository } from '@/modules/hospitalizations/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { ICreateBedService } from './ICreateBedService';

export class CreateBedService implements ICreateBedService {
  constructor(
    private readonly bedsRepository: IBedsRepository,
    private readonly wardsRepository: IWardsRepository,
  ) {}

  public async execute(params: ICreateBedService.Params): Promise<ICreateBedService.Response> {
    const ward = await this.wardsRepository.findById(params.wardId);

    if (!ward) {
      throw new NotFoundError('WARD_NOT_FOUND', 'Enfermaria não encontrado');
    }

    const existing = await this.bedsRepository.findByWartIdAndNumber(params.wardId, params.number);
    if (existing) {
      throw new BusinessRuleError('BED_NUMBER_EXISTS', `Leito ${params.number} já existe nesta ala`);
    }

    return this.bedsRepository.create(params);
  }
}
