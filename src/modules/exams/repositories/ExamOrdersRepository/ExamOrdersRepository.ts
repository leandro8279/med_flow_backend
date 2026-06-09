import { ExamOrder } from '@/modules/exams/entities/ExamOrder';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IExamOrdersRepository } from './IExamOrdersRepository';

export class ExamOrdersRepository implements IExamOrdersRepository {
  private readonly repository: Repository<ExamOrder>;

  constructor() {
    this.repository = appDataSource.getRepository(ExamOrder);
  }

  public async create(params: IExamOrdersRepository.Params): Promise<IExamOrdersRepository.Result> {
    const examOrder = await this.repository.save(this.repository.create(params));

    return this.repository.findOne({
      where: { id: examOrder.id },
      relations: { examType: true },
      select: { requester: { id: true, name: true } },
    });
  }

  public async findById(id: string, relations?: Record<string, any>): Promise<IExamOrdersRepository.Result | null> {
    return this.repository.findOne({ where: { id }, relations });
  }

  public async update(id: string, params: IExamOrdersRepository.UpdateParams): Promise<IExamOrdersRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<IExamOrdersRepository.Result>;
  }

  public async list(params: IExamOrdersRepository.ListParams): Promise<IExamOrdersRepository.Result[]> {
    return this.repository.find({
      take: 50,
      order: { createdAt: 'desc' },
      relations: { examType: true, result: true },
      select: { requester: { id: true, name: true } },
      where: { status: params.status, medicalRecordId: params.medicalRecordId },
    });
  }

  public async listByMedicalRecordId(medicalRecordId: string): Promise<IExamOrdersRepository.Result[]> {
    return this.repository.find({
      where: { medicalRecordId },
      order: { createdAt: 'desc' },
      select: {
        requester: { id: true, name: true },
        examType: { id: true, name: true, category: true },
        result: { id: true, isCritical: true, validatedAt: true },
      },
    });
  }

  public async listByPatientId(patientId: string): Promise<IExamOrdersRepository.Result[]> {
    return this.repository.find({
      where: { medicalRecord: { patientId } },
      relations: { medicalRecord: { patient: true } },
    });
  }
}
