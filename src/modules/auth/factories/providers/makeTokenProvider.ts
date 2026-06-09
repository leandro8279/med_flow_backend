import { ITokenProvider, TokenProvider } from '@/modules/auth/providers/TokenProvider';

export function makeTokenProvider(): ITokenProvider {
  return new TokenProvider();
}
