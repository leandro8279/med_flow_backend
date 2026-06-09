import { RefreshToken } from '@/modules/auth/entities/RefreshToken';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { IsNull, Repository } from 'typeorm';

import { IRefreshTokenRepository } from './IRefreshTokenRepository';

export class RefreshTokenRepository implements IRefreshTokenRepository {
  private readonly repository: Repository<RefreshToken>;

  constructor() {
    this.repository = appDataSource.getRepository(RefreshToken);
  }

  public async create(params: IRefreshTokenRepository.Create): Promise<void> {
    await this.repository.save(this.repository.create(params));
  }

  public async update(userId: string, params: IRefreshTokenRepository.Update): Promise<void> {
    await this.repository.update({ userId, revokedAt: IsNull() }, { revokedAt: params.revokedAt });
  }

  public async findByToken(token: string): Promise<IRefreshTokenRepository.Result | null> {
    return this.repository.findOne({ where: { token }, relations: { user: true } });
  }

  public async updateById(id: string, params: Partial<RefreshToken>): Promise<void> {
    await this.repository.update({ id }, params);
  }

  public async updateByTokenAndUserId(token: string, userId: string, params: Partial<RefreshToken>): Promise<void> {
    await this.repository.update({ token, userId }, params);
  }
}
