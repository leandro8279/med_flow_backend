import { IConfirmAppointmentService } from '@/modules/appointments/services/ConfirmAppointmentService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ConfirmAppointmentController implements IController {
  constructor(private readonly confirmAppointmentService: IConfirmAppointmentService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };

    const result = await this.confirmAppointmentService.execute({ appointmentId: id });

    return { statusCode: 200, body: result };
  }
}
