import { PatientHistory } from '@/modules/patients/entities/PatientHistory';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IPatientHistoryRepository } from './IPatientHistoryRepository';

export class PatientHistoryRepository implements IPatientHistoryRepository {
  private readonly repository: Repository<PatientHistory>;

  constructor() {
    this.repository = appDataSource.getRepository(PatientHistory);
  }

  public async create(params: IPatientHistoryRepository.CreateParams): Promise<IPatientHistoryRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async list(patientId: string): Promise<IPatientHistoryRepository.Result[]> {
    return this.repository.find({
      where: { patientId },
      order: { createdAt: 'desc' },
      take: 50,
    });
  }
}
