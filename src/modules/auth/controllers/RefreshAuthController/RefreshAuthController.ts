import { IRefreshAuthService } from '@/modules/auth/services/RefreshAuthService';
import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class RefreshAuthController implements IController {
  constructor(private readonly refreshAuthService: IRefreshAuthService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body = request.body;

    const auth = await this.refreshAuthService.execute({
      ipAddress: request.ip,
      refreshToken: body.refreshToken,
      userAgent: request.headers['user-agent'],
    });

    return { statusCode: 200, body: { auth } };
  }
}
