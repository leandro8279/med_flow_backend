import { IDeleteUserService } from '@/modules/users/services/DeleteUserService';

import { ForbiddenError } from '@/shared/errors/AppError';
import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class DeleteUserController implements IController {
  constructor(private readonly deleteUserService: IDeleteUserService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };

    if (id === request.user.sub) {
      throw new ForbiddenError('Administrador não pode excluir a própria conta');
    }

    await this.deleteUserService.execute({ id });

    return { statusCode: 204, body: null };
  }
}
