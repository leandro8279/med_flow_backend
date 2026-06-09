import { IRefreshTokenRepository, RefreshTokenRepository } from '@/modules/auth/repositories/RefreshTokenRepository';

export function makeRefreshTokenRepository(): IRefreshTokenRepository {
  return new RefreshTokenRepository();
}
