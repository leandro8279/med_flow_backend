import { authConfig } from '@/config/auth';

import bcrypt from 'bcryptjs';

import { IHashProvider } from './IHashProvider';

export class HashProvider implements IHashProvider {
  public async generateHash(payload: string): Promise<string> {
    return bcrypt.hash(payload, authConfig.auth.BCRYPT_SALT_ROUNDS);
  }

  public async compareHash(payload: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(payload, hashed);
  }
}
