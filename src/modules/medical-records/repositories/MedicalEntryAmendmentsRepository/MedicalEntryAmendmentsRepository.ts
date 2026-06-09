import { MedicalEntryAmendment } from '@/modules/medical-records/entities/MedicalEntryAmendment';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IMedicalEntryAmendmentsRepository } from './IMedicalEntryAmendmentsRepository';

export class MedicalEntryAmendmentsRepository implements IMedicalEntryAmendmentsRepository {
  private readonly repository: Repository<MedicalEntryAmendment>;

  constructor() {
    this.repository = appDataSource.getRepository(MedicalEntryAmendment);
  }

  public async create(
    params: IMedicalEntryAmendmentsRepository.Params,
  ): Promise<IMedicalEntryAmendmentsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }
}
