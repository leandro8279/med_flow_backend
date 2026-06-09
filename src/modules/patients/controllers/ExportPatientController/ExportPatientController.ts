import { IExportPatientService } from '@/modules/patients/services/ExportPatientService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ExportPatientController implements IController {
  constructor(private readonly exportPatientService: IExportPatientService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { sub: userId, role } = request.user;
    const { id } = request.params as { id: string };

    const result = await this.exportPatientService.execute({ patientId: id, role, userId });

    return { statusCode: 200, body: result };
  }
}
