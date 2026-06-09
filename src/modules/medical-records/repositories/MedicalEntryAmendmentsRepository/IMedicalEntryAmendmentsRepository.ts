import { MedicalEntryAmendment } from '@/modules/medical-records/entities/MedicalEntryAmendment';

export interface IMedicalEntryAmendmentsRepository {
  create(params: IMedicalEntryAmendmentsRepository.Params): Promise<IMedicalEntryAmendmentsRepository.Result>;
}

export namespace IMedicalEntryAmendmentsRepository {
  export type Params = {
    entryId: string;
    authorId: string;
    content: string;
  };

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type Result = MedicalEntryAmendment;
}
