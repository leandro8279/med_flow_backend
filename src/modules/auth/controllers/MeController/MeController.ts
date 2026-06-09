import { IMeService } from '@/modules/auth/services/MeService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class MeController implements IController {
  constructor(private readonly meService: IMeService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const user = await this.meService.execute({ userId: request.user.sub });

    return { statusCode: 200, body: user };
  }
}
