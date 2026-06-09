import { IHashProvider } from '@/modules/auth/providers/HashProvider';
import { IUsersRepository } from '@/modules/users/repositories';

import { ConflictError, ValidationError } from '@/shared/errors/AppError';
import * as cpfUtils from '@/shared/utils/cpf';

import { IRegisterService } from './IRegisterService';

export class RegisterService implements IRegisterService {
  constructor(
    private readonly usersRepository: IUsersRepository,
    private readonly hashProvider: IHashProvider,
  ) {}

  public async execute(params: IRegisterService.Params): Promise<IRegisterService.Result> {
    const cleanedCPF = cpfUtils.cleanCPF(params.cpf);

    if (!cpfUtils.validateCPF(cleanedCPF)) {
      throw new ValidationError('CPF inválido');
    }

    const existingCPF = await this.usersRepository.findByCPF(cleanedCPF);

    if (existingCPF) {
      throw new ConflictError('USER_CPF_CONFLICT', 'CPF já cadastrado');
    }

    const existingEmail = await this.usersRepository.findByEmail(params.email);

    if (existingEmail) {
      throw new ConflictError('USER_EMAIL_CONFLICT', 'E-mail já cadastrado');
    }

    params.password = await this.hashProvider.generateHash(params.password);

    const { passwordHash, ...user } = await this.usersRepository.create({
      ...params,
      cpf: cleanedCPF,
      passwordHash: params.password,
    });

    return user;
  }
}
