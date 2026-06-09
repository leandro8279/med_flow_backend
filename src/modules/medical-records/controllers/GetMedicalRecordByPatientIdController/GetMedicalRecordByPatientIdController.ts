import { IGetMedicalRecordByPatientIdService } from '@/modules/medical-records/services/GetMedicalRecordByPatientIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetMedicalRecordByPatientIdController implements IController {
  constructor(private readonly getMedicalRecordByPatientIdService: IGetMedicalRecordByPatientIdService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const role = request.user.role;
    const { patientId } = request.params as { patientId: string };

    const result = await this.getMedicalRecordByPatientIdService.execute({ patientId, role });

    return { statusCode: 200, body: result };
  }
}
