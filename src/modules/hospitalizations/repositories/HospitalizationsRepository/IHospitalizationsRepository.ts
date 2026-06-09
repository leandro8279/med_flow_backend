import { Hospitalization, HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';

import { EntityManager } from 'typeorm';

export interface IHospitalizationsRepository {
  create(params: IHospitalizationsRepository.Params): Promise<IHospitalizationsRepository.Result>;
  findById(id: string, relations?: Record<string, boolean>): Promise<IHospitalizationsRepository.Result | null>;
  findByBedId(bedId: string): Promise<IHospitalizationsRepository.Result | null>;
  listByPatientId(patientId: string): Promise<IHospitalizationsRepository.Result[]>;
  list(
    params: IHospitalizationsRepository.ListParams,
  ): Promise<{ hospitalizations: IHospitalizationsRepository.Result[]; total: number }>;
  update(id: string, params: IHospitalizationsRepository.UpdateParams): Promise<IHospitalizationsRepository.Result>;
  update(id: string, params: IHospitalizationsRepository.UpdateParams): Promise<IHospitalizationsRepository.Result>;
  findActiveHospitalizations(): Promise<IHospitalizationsRepository.Result[]>;
  delete(id: string): Promise<void>;
}

export namespace IHospitalizationsRepository {
  export type Params = {
    bedId: string;
    dailyRate: number;
    patientId: string;
    insurancePlanId?: string;
    authorizedDays?: number;
    admittingDoctorId: string;
    diagnosisAtAdmission?: string;
  };

  export type ListParams = {
    page: number;
    limit: number;
    patientId: string;
    status: HospitalizationStatus;
  };

  export type Result = Hospitalization;

  export type UpdateParams = Partial<Hospitalization>;
}
