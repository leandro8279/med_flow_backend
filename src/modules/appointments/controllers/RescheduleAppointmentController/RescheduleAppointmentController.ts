import { RescheduleAppointmentSchemaType } from '@/modules/appointments/schemas';
import { IRescheduleAppointmentService } from '@/modules/appointments/services/RescheduleAppointmentService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class RescheduleAppointmentController implements IController {
  constructor(private readonly rescheduleAppointmentService: IRescheduleAppointmentService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const rescheduledBy = request.user.sub;
    const body: RescheduleAppointmentSchemaType = request.body;
    const { id: appointmentId } = request.params as { id: string };

    const result = await this.rescheduleAppointmentService.execute({ ...body, rescheduledBy, appointmentId });

    return { statusCode: 201, body: result };
  }
}
