import { MedicalEntry } from '@/modules/medical-records/entities/MedicalEntry';

export namespace ISignMedicalEntryService {
  export type Params = {
    entryId: string;
    userId: string;
  };
  export type Response = MedicalEntry;
}

export interface ISignMedicalEntryService {
  execute(params: ISignMedicalEntryService.Params): Promise<ISignMedicalEntryService.Response>;
}
