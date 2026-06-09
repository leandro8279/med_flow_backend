import { IGlosaRepository } from '@/modules/billing/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { ICreateGlosaService } from './ICreateGlosaService';

export class CreateGlosaService implements ICreateGlosaService {
  constructor(private readonly glosaRepository: IGlosaRepository) {}

  public async execute(params: ICreateGlosaService.Params): Promise<ICreateGlosaService.Response> {
    return this.glosaRepository.create(params);
  }
}
