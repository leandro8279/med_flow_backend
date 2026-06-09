import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';
import { Role } from '@/modules/users/entities/User';

export namespace IGetMedicalRecordByPatientIdService {
  export type Params = {
    role: Role;
    patientId: string;
  };
  export type Response = Partial<MedicalRecord>;
}

export interface IGetMedicalRecordByPatientIdService {
  execute(params: IGetMedicalRecordByPatientIdService.Params): Promise<IGetMedicalRecordByPatientIdService.Response>;
}
