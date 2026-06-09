import { ChronicCondition } from '@/modules/patients/entities/ChronicCondition';

export interface IChronicConditionsRepository {
  create(params: IChronicConditionsRepository.Params): Promise<IChronicConditionsRepository.Result>;
}

export namespace IChronicConditionsRepository {
  export type Params = {
    patientId: string;
    condition: string;
    cid10?: string;
    diagnosedAt?: string;
  };

  export type Result = ChronicCondition;
}
