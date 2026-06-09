import { ChronicCondition } from '@/modules/patients/entities/ChronicCondition';

export namespace IAddChronicConditionPatientService {
  export type Params = {
    patientId: string;
    condition: string;
    cid10?: string;
    diagnosedAt?: string;
  };
  export type Response = ChronicCondition;
}

export interface IAddChronicConditionPatientService {
  execute(params: IAddChronicConditionPatientService.Params): Promise<IAddChronicConditionPatientService.Response>;
}
