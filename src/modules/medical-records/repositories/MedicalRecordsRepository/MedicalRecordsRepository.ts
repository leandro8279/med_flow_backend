import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IMedicalRecordsRepository } from './IMedicalRecordsRepository';

export class MedicalRecordsRepository implements IMedicalRecordsRepository {
  private readonly repository: Repository<MedicalRecord>;

  constructor() {
    this.repository = appDataSource.getRepository(MedicalRecord);
  }

  public async create(params: IMedicalRecordsRepository.Params): Promise<IMedicalRecordsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IMedicalRecordsRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async list(
    params: IMedicalRecordsRepository.ListParams,
  ): Promise<{ items: IMedicalRecordsRepository.Result[]; total: number }> {
    const [items, total] = await this.repository.findAndCount({
      // where: { deletedAt: null },
      order: { createdAt: 'desc' },
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    });

    return { items, total };
  }

  public async update(
    id: string,
    params: IMedicalRecordsRepository.UpdateParams,
  ): Promise<IMedicalRecordsRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<IMedicalRecordsRepository.Result>;
  }

  public async delete(id: string): Promise<void> {
    // await this.repository.update({ id }, { deletedAt: new Date() });
  }

  public async findByPatientId(patientId: string): Promise<IMedicalRecordsRepository.Result | null> {
    return this.repository
      .createQueryBuilder('mr')
      .leftJoinAndSelect('mr.entries', 'entry')
      .leftJoinAndSelect('entry.author', 'entryAuthor')
      .leftJoinAndSelect('entry.amendments', 'amendment')
      .leftJoinAndSelect('amendment.author', 'amendmentAuthor')
      .leftJoinAndSelect('mr.prescriptions', 'prescription', 'prescription.isActive = :isActive', { isActive: true })
      .leftJoinAndSelect('prescription.items', 'item')
      .leftJoinAndSelect('item.medication', 'medication')
      .leftJoinAndSelect('prescription.prescriber', 'prescriber')
      .leftJoinAndSelect('mr.examOrders', 'examOrder')
      .leftJoinAndSelect('examOrder.examType', 'examType')
      .leftJoinAndSelect('examOrder.result', 'result')
      .leftJoinAndSelect('examOrder.requester', 'requester')
      .where('mr.patientId = :patientId', { patientId })
      .orderBy('entry.createdAt', 'DESC')
      .addOrderBy('examOrder.createdAt', 'DESC')
      .getOne();
  }

  public async listByPatientId(patientId: string): Promise<IMedicalRecordsRepository.Result[]> {
    return this.repository.find({ where: { patientId } });
  }
}
