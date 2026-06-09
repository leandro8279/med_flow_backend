import { ITokenPayload } from '@/shared/infra/http/protocols';

export interface ITokenProvider {
  generateSignature(payload: ITokenPayload): Promise<string>;

  validateSignature(token: string): Promise<ITokenPayload>;
}
