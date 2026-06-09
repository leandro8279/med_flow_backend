import { IGetAppointmentByIdService } from '@/modules/appointments/services/GetAppointmentByIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetAppointmentByIdController implements IController {
  constructor(private readonly getAppointmentByIdService: IGetAppointmentByIdService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { role, sub: userId } = request.user;
    const { id } = request.params as { id: string };

    const result = await this.getAppointmentByIdService.execute({ userId, role, appointmentId: id });

    return { statusCode: 200, body: result };
  }
}
