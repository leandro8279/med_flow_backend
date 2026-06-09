import { ILogoutService } from '@/modules/auth/services/LogoutService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class LogoutController implements IController {
  constructor(private readonly logoutService: ILogoutService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body = request.body;

    await this.logoutService.execute({ userId: request.user.sub, refreshToken: body.refreshToken });

    return { statusCode: 204, body: null };
  }
}
