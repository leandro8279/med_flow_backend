import { PrescriptionItem } from '@/modules/medical-records/entities/PrescriptionItem';

export interface IPrescriptionItemsRepository {
  create(params: IPrescriptionItemsRepository.Params): Promise<void>;
}

export namespace IPrescriptionItemsRepository {
  export type Params = {
    dosage: string;
    frequency: string;
    quantity: number;
    duration?: string;
    medicationId: string;
    instructions?: string;
    prescriptionId: string;
  }[];

  export type Result = PrescriptionItem;
}
