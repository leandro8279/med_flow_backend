import { authConfig } from '@/config/auth';

import { User } from '@/modules/users/entities/User';

import { AppError } from '@/shared/errors/AppError';
import { appDataSource } from '@/shared/infra/database/typeorm';

import dayjs from 'dayjs';
import { In, IsNull, Like, Repository } from 'typeorm';

import { IUsersRepository } from './IUsersRepository';

export class UsersRepository implements IUsersRepository {
  private readonly repository: Repository<User>;

  constructor() {
    this.repository = appDataSource.getRepository(User);
  }

  public async resetFailedLogin(id: string): Promise<void> {
    await this.repository.update(
      { id },
      { failedLoginCount: 0, isBlocked: false, blockedUntil: null, lastLoginAt: new Date() },
    );
  }

  public async findByCPF(cpf: string): Promise<IUsersRepository.Result | null> {
    return this.repository.findOne({ where: { cpf } });
  }

  public async findById(id: string): Promise<IUsersRepository.Result | null> {
    return this.repository.findOneBy({ id });
  }

  public async incrementFailedLogin(id: string): Promise<IUsersRepository.Result> {
    const user = await this.findById(id);

    if (!user) {
      throw new AppError('NOT_FOUND', 'Usuário não encontado.');
    }

    await this.repository.update({ id }, { failedLoginCount: user.failedLoginCount + 1 });

    if (user.failedLoginCount >= authConfig.auth.MAX_FAILED_ATTEMPTS) {
      return this.blockUser(id, dayjs().add(authConfig.auth.BLOCK_DURATION_MINUTES, 'minute').toDate());
    }

    return user;
  }

  public async blockUser(id: string, until: Date): Promise<IUsersRepository.Result> {
    await this.repository.update({ id }, { isBlocked: true, blockedUntil: until });

    return this.repository.findOneBy({ id }) as Promise<User>;
  }

  public async create(params: IUsersRepository.Params): Promise<IUsersRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findByEmail(email: string): Promise<IUsersRepository.Result | null> {
    return this.repository.findOne({ where: { email: Like(email) } });
  }

  public async list(params: IUsersRepository.ListParams): Promise<{ users: IUsersRepository.Result[]; total: number }> {
    const [users, total] = await this.repository.findAndCount({
      where: {
        deletedAt: IsNull(),
        ...(params.role ? { role: params.role } : {}),
      },
      order: { name: 'desc' },
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    });

    return { users, total };
  }

  public async update(id: string, params: IUsersRepository.UpdateParams): Promise<IUsersRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<IUsersRepository.Result>;
  }

  public async delete(id: string): Promise<void> {
    await this.repository.update({ id }, { deletedAt: new Date() });
  }

  public async listByIds(ids: string[]): Promise<IUsersRepository.Result[]> {
    return this.repository.find({ where: { id: In(ids) }, select: { id: true, name: true, role: true } });
  }
}
