import { CreateAppointmentSchemaType } from '@/modules/appointments/schemas';
import { ICreateAppointmentService } from '@/modules/appointments/services/CreateAppointmentService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateAppointmentController implements IController {
  constructor(private readonly createAppointmentService: ICreateAppointmentService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const idempotencyKey = request.headers['idempotency-key'];
    const body: CreateAppointmentSchemaType = request.body;

    const appointment = await this.createAppointmentService.execute({ ...body, idempotencyKey });

    return { statusCode: 201, body: appointment };
  }
}
