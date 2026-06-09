import { MedicalEntry } from '@/modules/medical-records/entities/MedicalEntry';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IMedicalEntriesRepository } from './IMedicalEntriesRepository';

export class MedicalEntriesRepository implements IMedicalEntriesRepository {
  private readonly repository: Repository<MedicalEntry>;

  constructor() {
    this.repository = appDataSource.getRepository(MedicalEntry);
  }

  public async create(params: IMedicalEntriesRepository.CreateParams): Promise<IMedicalEntriesRepository.Result> {
    const medicalEntry = await this.repository.save(this.repository.create(params));

    return this.repository.findOne({
      where: { id: medicalEntry.id },
      select: { author: { id: true, name: true, crm: true, role: true } },
    });
  }

  public async findById(id: string): Promise<IMedicalEntriesRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async update(
    id: string,
    params: IMedicalEntriesRepository.UpdateParams,
  ): Promise<IMedicalEntriesRepository.Result | null> {
    await this.repository.update(id, params);

    return this.repository.findOne({ where: { id } });
  }

  public async listByMedicalRecordId(medicalRecordId: string): Promise<IMedicalEntriesRepository.Result[]> {
    return this.repository.find({
      where: { medicalRecordId },
      order: { createdAt: 'desc' },
      select: { author: { id: true, name: true, role: true, crm: true } },
    });
  }
}
