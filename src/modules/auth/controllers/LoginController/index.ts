import { LoginSchemaType } from '@/modules/auth/schemas/loginSchema';
import { ILoginService } from '@/modules/auth/services/LoginService';

import { IRequest, IResponse } from '@/shared/infra/http/protocols';
import { IController } from '@/shared/infra/http/protocols/IController';

export class LoginController implements IController {
  constructor(private readonly loginService: ILoginService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { cpf, password }: LoginSchemaType = request.body;

    const body = await this.loginService.execute({
      cpf,
      password,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
    });

    return { body, statusCode: 200 };
  }
}
