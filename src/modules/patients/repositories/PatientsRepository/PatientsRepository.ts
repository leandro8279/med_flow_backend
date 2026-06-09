import { Patient } from '@/modules/patients/entities/Patient';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { FindOptionsRelations, IsNull, Like, Repository } from 'typeorm';

import { IPatientsRepository } from './IPatientsRepository';

export class PatientsRepository implements IPatientsRepository {
  private readonly repository: Repository<Patient>;

  constructor() {
    this.repository = appDataSource.getRepository(Patient);
  }

  public async create(params: IPatientsRepository.CreateParams): Promise<IPatientsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findByCPF(cpf: string): Promise<IPatientsRepository.Result | null> {
    return this.repository.findOne({ where: { cpf } });
  }

  public async findById(id: string, relations?: Record<string, boolean>): Promise<IPatientsRepository.Result | null> {
    return this.repository.findOne({ where: { id, deletedAt: IsNull() }, relations });
  }

  public async getNextSequential(year: number): Promise<number> {
    const prefix = `HOSP-${year}-`;

    const last = await this.repository.findOne({
      where: { medicalRecordNumber: Like(`${prefix}%`) },
      order: { createdAt: 'desc' },
    });

    if (!last) return 1;
    const seq = parseInt(last.medicalRecordNumber.replace(prefix, ''), 10);
    return isNaN(seq) ? 1 : seq + 1;
  }

  public async list(
    params: IPatientsRepository.ListParams,
  ): Promise<{ patients: IPatientsRepository.Result[]; total: number }> {
    let where: Record<string, unknown> | Record<string, unknown>[] = { deletedAt: IsNull() };

    if (params.isActive !== undefined) where['isActive'] = params.isActive;

    if (params.search) {
      where = [
        { ...where, name: Like(params.search) },
        { ...where, email: Like(params.search) },
        { ...where, medicalRecordNumber: params.search },
      ];
    }

    const [patients, total] = await this.repository.findAndCount({
      where: where,
      take: params.limit,
      order: { name: 'asc' },
      skip: (params.page - 1) * params.limit,
    });

    return { patients, total };
  }

  public async delete(id: string, userId: string): Promise<void> {
    await this.repository.update({ id }, { isActive: false, deletedAt: new Date(), userId });
  }

  public async update(id: string, params: IPatientsRepository.UpdateParams): Promise<IPatientsRepository.Result> {
    await this.repository.update(id, params);

    return this.repository.findOneBy({ id });
  }

  public async findByUserId(userId: string): Promise<IPatientsRepository.Result | null> {
    return this.repository.findOne({ where: { userId } });
  }
}
