import { ITokenPayload } from './ITokenPayload';

export type IResponse = {
  statusCode: number;
  body: any;
};

interface IRequestUser {
  user?: ITokenPayload;
}

interface IAnyRequest extends IRequestUser {
  body?: any;
  ip?: any;
  headers?: any;
  params?: any;
  query?: any;
  files?: any;
}

type IResponseType<T> = IRequestUser & T;

export type IRequest<T = void> = T extends void ? IAnyRequest : IResponseType<T>;
