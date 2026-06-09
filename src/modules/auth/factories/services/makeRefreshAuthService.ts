import { makeTokenProvider } from '@/modules/auth/factories/providers/makeTokenProvider';
import { makeRefreshTokenRepository } from '@/modules/auth/factories/repositories/makeRefreshTokenRepository';
import { IRefreshAuthService, RefreshAuthService } from '@/modules/auth/services/RefreshAuthService';

export function makeRefreshAuthService(): IRefreshAuthService {
  return new RefreshAuthService(makeRefreshTokenRepository(), makeTokenProvider());
}
