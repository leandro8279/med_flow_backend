import { RefreshToken } from '@/modules/auth/entities/RefreshToken';

export interface IRefreshTokenRepository {
  create(params: IRefreshTokenRepository.Create): Promise<void>;
  update(userId: string, params: IRefreshTokenRepository.Update): Promise<void>;
  findByToken(token: string): Promise<IRefreshTokenRepository.Result | null>;
  updateById(id: string, params: Partial<RefreshToken>): Promise<void>;
  updateByTokenAndUserId(token: string, userId: string, params: Partial<RefreshToken>): Promise<void>;
}

export namespace IRefreshTokenRepository {
  export type Create = {
    token: string;
    userId: string;
    expiresAt: Date;
    ipAddress: string;
    userAgent: string;
  };

  export type Update = {
    revokedAt: Date;
  };

  export type Result = RefreshToken;
}
