import { ITokenPayload } from '@/shared/infra/http/protocols';

declare global {
  namespace Express {
    interface Request {
      user: ITokenPayload;
      correlationId: string;
    }
  }
}
