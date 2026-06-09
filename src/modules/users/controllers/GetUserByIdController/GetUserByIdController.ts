import { IGetUserByIdService } from '@/modules/users/services/GetUserByIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetUserByIdController implements IController {
  constructor(private readonly getUserByIdService: IGetUserByIdService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };

    const user = await this.getUserByIdService.execute({ id });

    return { statusCode: 200, body: user };
  }
}
