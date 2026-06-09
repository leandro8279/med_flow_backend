import { LeaveStatus } from '@/modules/human-resources/entities/Leave';
import { ILeaveRepository } from '@/modules/human-resources/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IApproveLeaveService } from './IApproveLeaveService';

export class ApproveLeaveService implements IApproveLeaveService {
  constructor(private readonly leaveRepository: ILeaveRepository) {}

  public async execute(params: IApproveLeaveService.Params): Promise<IApproveLeaveService.Response> {
    const leave = await this.leaveRepository.findById(params.leaveId);

    if (!leave) {
      throw new NotFoundError('LEAVE_NOT_FOUND', 'Licença não encontrado');
    }

    return this.leaveRepository.update(leave.id, { status: LeaveStatus.APPROVED, approvedBy: params.userId });
  }
}
