import { Allergy, AllergySeverity } from '@/modules/patients/entities/Allergy';

export namespace IAddAllergyPatientService {
  export type Params = {
    patientId: string;
    substance: string;
    severity: AllergySeverity;
    reaction?: string;
  };
  export type Response = Allergy;
}

export interface IAddAllergyPatientService {
  execute(params: IAddAllergyPatientService.Params): Promise<IAddAllergyPatientService.Response>;
}
