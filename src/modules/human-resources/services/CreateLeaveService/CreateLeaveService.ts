import { ILeaveRepository } from '@/modules/human-resources/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { ICreateLeaveService } from './ICreateLeaveService';

export class CreateLeaveService implements ICreateLeaveService {
  constructor(private readonly leaveRepository: ILeaveRepository) {}

  public async execute(params: ICreateLeaveService.Params): Promise<ICreateLeaveService.Response> {
    return this.leaveRepository.create(params);
  }
}
