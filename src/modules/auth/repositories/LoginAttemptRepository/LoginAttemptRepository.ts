import { LoginAttempt } from '@/modules/auth/entities/LoginAttempt';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { lLoginAttemptRepository } from './lLoginAttemptRepository';

export class LoginAttemptRepository implements lLoginAttemptRepository {
  private readonly repository: Repository<LoginAttempt>;

  constructor() {
    this.repository = appDataSource.getRepository(LoginAttempt);
  }

  public async create(params: lLoginAttemptRepository.CreateParams): Promise<void> {
    await this.repository.save(this.repository.create(params));
  }
}
