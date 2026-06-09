import { HashProvider, IHashProvider } from '@/modules/auth/providers/HashProvider';

export function makeHashProvider(): IHashProvider {
  return new HashProvider();
}
