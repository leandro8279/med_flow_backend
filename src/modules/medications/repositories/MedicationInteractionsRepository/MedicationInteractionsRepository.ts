import { MedicationInteraction } from '@/modules/medications/entities/MedicationInteraction';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IMedicationInteractionsRepository } from './IMedicationInteractionsRepository';

export class MedicationInteractionsRepository implements IMedicationInteractionsRepository {
  private readonly repository: Repository<MedicationInteraction>;

  constructor() {
    this.repository = appDataSource.getRepository(MedicationInteraction);
  }

  public async create(
    params: IMedicationInteractionsRepository.Params,
  ): Promise<IMedicationInteractionsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IMedicationInteractionsRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async listByMedicationId(id: string): Promise<IMedicationInteractionsRepository.Result[]> {
    return this.repository.find({
      where: [{ medication1Id: id }, { medication2Id: id }],
      relations: { medication1: true, medication2: true },
    });
  }
}
