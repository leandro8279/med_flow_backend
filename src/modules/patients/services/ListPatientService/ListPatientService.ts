import { IPatientsRepository } from '@/modules/patients/repositories/PatientsRepository';

import { IListPatientService } from './IListPatientService';

export class ListPatientService implements IListPatientService {
  constructor(private readonly patientsRepository: IPatientsRepository) {}

  public async execute(params: IListPatientService.Params): Promise<IListPatientService.Response> {
    return this.patientsRepository.list(params);
  }
}
