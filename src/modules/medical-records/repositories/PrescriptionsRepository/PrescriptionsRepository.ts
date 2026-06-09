import { Prescription } from '@/modules/medical-records/entities/Prescription';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IPrescriptionsRepository } from './IPrescriptionsRepository';

export class PrescriptionsRepository implements IPrescriptionsRepository {
  private readonly repository: Repository<Prescription>;

  constructor() {
    this.repository = appDataSource.getRepository(Prescription);
  }

  public async create(params: IPrescriptionsRepository.Params): Promise<IPrescriptionsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IPrescriptionsRepository.Result | null> {
    return this.repository.findOne({ where: { id }, relations: { items: true } });
  }

  public async listByMedicalRecordId(medicalRecordId: string): Promise<IPrescriptionsRepository.Result[]> {
    return this.repository.find({
      order: { createdAt: 'desc' },
      where: { medicalRecordId, isActive: true },
      select: { items: { medication: { id: true, name: true } }, prescriber: { id: true, name: true, crm: true } },
    });
  }
  public async listByPatientId(patientId: string): Promise<IPrescriptionsRepository.Result[]> {
    return this.repository.find({
      order: { createdAt: 'desc' },
      where: { medicalRecord: { patientId } },
      relations: { items: { medication: true, prescription: true } },
    });
  }
}
