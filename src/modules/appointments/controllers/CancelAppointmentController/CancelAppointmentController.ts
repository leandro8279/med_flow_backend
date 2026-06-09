import { CancelAppointmentSchemaType } from '@/modules/appointments/schemas';
import { ICancelAppointmentService } from '@/modules/appointments/services/CancelAppointmentService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CancelAppointmentController implements IController {
  constructor(private readonly cancelAppointmentService: ICancelAppointmentService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const { id } = request.params as { id: string };
    const body: CancelAppointmentSchemaType = request.body;

    const result = await this.cancelAppointmentService.execute({
      appointmentId: id,
      cancelledBy: userId,
      reason: body.reason,
      addToWaitList: body.addToWaitList,
    });

    return { statusCode: 200, body: result };
  }
}
