import { MedicalEntryAmendment } from '@/modules/medical-records/entities/MedicalEntryAmendment';

export namespace IAddMedicalEntryAmendmentService {
  export type Params = {
    userId: string;
    content: string;
    entryId: string;
  };
  export type Response = MedicalEntryAmendment;
}

export interface IAddMedicalEntryAmendmentService {
  execute(params: IAddMedicalEntryAmendmentService.Params): Promise<IAddMedicalEntryAmendmentService.Response>;
}
