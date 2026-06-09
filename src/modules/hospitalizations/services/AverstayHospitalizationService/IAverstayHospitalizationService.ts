import { Hospitalization } from '@/modules/hospitalizations/entities/Hospitalization';

export namespace IAverstayHospitalizationService {
  export type Response = {
    meta: { total: number };
    hospitalizations: (Hospitalization & { elapsedDays: number; daysOver: number })[];
  };
}

export interface IAverstayHospitalizationService {
  execute(): Promise<IAverstayHospitalizationService.Response>;
}
