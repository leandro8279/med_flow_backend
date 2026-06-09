import { authConfig } from '@/config/auth';

import { ITokenPayload } from '@/shared/infra/http/protocols';

import jwt from 'jsonwebtoken';

import { ITokenProvider } from './ITokenProvider';

export class TokenProvider implements ITokenProvider {
  public async generateSignature(payload: ITokenPayload): Promise<string> {
    return jwt.sign(payload, authConfig.jwt.SECRET, { expiresIn: authConfig.jwt.ACCESS_TOKEN_EXPIRES_IN });
  }

  public async validateSignature(token: string): Promise<ITokenPayload> {
    return jwt.verify(token, authConfig.jwt.SECRET) as ITokenPayload;
  }
}
