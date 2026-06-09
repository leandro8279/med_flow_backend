import { RegisterSchemaType } from '@/modules/auth/schemas';
import { IRegisterService } from '@/modules/auth/services/RegisterService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class RegisterController implements IController {
  constructor(private readonly registerService: IRegisterService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body: RegisterSchemaType = request.body;

    const response = await this.registerService.execute(body);

    return { body: response, statusCode: 201 };
  }
}
