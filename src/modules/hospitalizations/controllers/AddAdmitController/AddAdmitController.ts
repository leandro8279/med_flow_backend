import { AddAdmitSchemaType } from '@/modules/hospitalizations/schemas';
import { IAddAdmitService } from '@/modules/hospitalizations/services/AddAdmitService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class AddAdmitController implements IController {
  constructor(private readonly addAdmitService: IAddAdmitService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body: AddAdmitSchemaType = request.body;

    const result = await this.addAdmitService.execute(body);

    return { statusCode: 201, body: result };
  }
}
