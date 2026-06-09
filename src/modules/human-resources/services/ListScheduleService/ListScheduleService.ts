import { ISchedulesRepository } from '@/modules/human-resources/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IListScheduleService } from './IListScheduleService';

export class ListScheduleService implements IListScheduleService {
  constructor(private readonly schedulesRepository: ISchedulesRepository) {}

  public async execute(params: IListScheduleService.Params): Promise<IListScheduleService.Response> {
    return this.schedulesRepository.list(params);
  }
}
