import { ExamCategory, ExamType } from '@/modules/exams/entities/ExamType';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IExamTypesRepository } from './IExamTypesRepository';

export class ExamTypesRepository implements IExamTypesRepository {
  private readonly repository: Repository<ExamType>;

  constructor() {
    this.repository = appDataSource.getRepository(ExamType);
  }

  public async create(params: IExamTypesRepository.Params): Promise<IExamTypesRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IExamTypesRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async list(
    params: IExamTypesRepository.ListParams,
  ): Promise<{ examTypes: IExamTypesRepository.Result[]; total: number }> {
    const [examTypes, total] = await this.repository.findAndCount({
      where: {},
      order: { createdAt: 'desc' },
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    });

    return { examTypes, total };
  }

  public async update(id: string, params: IExamTypesRepository.UpdateParams): Promise<IExamTypesRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<IExamTypesRepository.Result>;
  }

  public async listByCategory(category: ExamCategory): Promise<IExamTypesRepository.Result[]> {
    return this.repository.find({ where: { isActive: true, category } });
  }
}
