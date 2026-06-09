import { IAnonymizePatientService } from '@/modules/patients/services/AnonymizePatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class AnonymizePatientController implements IController {
  constructor(private readonly anonymizePatientService: IAnonymizePatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body = request.body;
    const userId = request.user.sub;
    const { id } = request.params as { id: string };

    await this.anonymizePatientService.execute({ patientId: id, userId, reason: body.reason });

    return { statusCode: 200, body: { message: 'Dados pessoais anonimizados com sucesso', patientId: id } };
  }
}
