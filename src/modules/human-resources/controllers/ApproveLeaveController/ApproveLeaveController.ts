import { IApproveLeaveService } from '@/modules/human-resources/services/ApproveLeaveService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ApproveLeaveController implements IController {
  constructor(private readonly approveLeaveService: IApproveLeaveService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const { id: leaveId } = request.params as { id: string };

    const result = await this.approveLeaveService.execute({ leaveId, userId });

    return { statusCode: 200, body: result };
  }
}
