import { EntryType, MedicalEntry } from '@/modules/medical-records/entities/MedicalEntry';
import { Role } from '@/modules/users/entities/User';

export namespace IAddMedicalEntryService {
  export type Params = {
    role: Role;
    userId: string;
    type: EntryType;
    content: string;
    cid10?: string;
    medicalRecordId: string;
  };
  export type Response = MedicalEntry;
}

export interface IAddMedicalEntryService {
  execute(params: IAddMedicalEntryService.Params): Promise<IAddMedicalEntryService.Response>;
}
