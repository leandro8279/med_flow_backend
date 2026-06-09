import { IController } from '@/shared/infra/http/protocols/IController';
import { IRequest } from '@/shared/infra/http/protocols/IHTTP';
import { camelToSnakeCase } from '@/shared/utils/camelToSnakeCase';

import { Request, Response } from 'express';

export const ExpressControllerAdapter = (controller: IController) => async (req: Request, res: Response) => {
  const httpRequest: IRequest = {
    body: req.body,
    params: req.params,
    ip: req.ip,
    query: req.query,
    // files: req.files,
    headers: req.headers,
    user: req.user,
  };

  const httpResponse = await controller.handle(httpRequest);

  if (httpResponse.statusCode >= 200 && httpResponse.statusCode <= 299) {
    res.status(httpResponse.statusCode).json(await camelToSnakeCase(httpResponse.body));
  } else {
    res.status(httpResponse.statusCode).json(await camelToSnakeCase({ error: httpResponse.body.message }));
  }
};
