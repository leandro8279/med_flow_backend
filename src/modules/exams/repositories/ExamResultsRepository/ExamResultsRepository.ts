import { ExamResult } from '@/modules/exams/entities/ExamResult';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IExamResultsRepository } from './IExamResultsRepository';

export class ExamResultsRepository implements IExamResultsRepository {
  private readonly repository: Repository<ExamResult>;

  constructor() {
    this.repository = appDataSource.getRepository(ExamResult);
  }

  public async create(params: IExamResultsRepository.Params): Promise<IExamResultsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IExamResultsRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async update(id: string, params: IExamResultsRepository.UpdateParams): Promise<IExamResultsRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<IExamResultsRepository.Result>;
  }
}
