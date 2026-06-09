import { UpdateUserSchemaType } from '@/modules/users/schemas';
import { IUpdateUserService } from '@/modules/users/services/UpdateUserService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class UpdateUserController implements IController {
  constructor(private readonly updateUserService: IUpdateUserService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body: UpdateUserSchemaType = request.body;
    const { id } = request.params;
    const actorId = request.user.sub;

    const user = await this.updateUserService.execute({ ...body, targetId: id, actorId });

    return { statusCode: 200, body: user };
  }
}
