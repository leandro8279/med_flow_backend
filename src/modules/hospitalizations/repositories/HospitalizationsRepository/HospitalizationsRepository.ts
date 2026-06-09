import { Hospitalization, HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { MoreThan, Repository } from 'typeorm';

import { IHospitalizationsRepository } from './IHospitalizationsRepository';

export class HospitalizationsRepository implements IHospitalizationsRepository {
  private readonly repository: Repository<Hospitalization>;

  constructor() {
    this.repository = appDataSource.getRepository(Hospitalization);
  }

  public async create(params: IHospitalizationsRepository.Params): Promise<IHospitalizationsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(
    id: string,
    relations?: Record<string, boolean>,
  ): Promise<IHospitalizationsRepository.Result | null> {
    return this.repository.findOne({ where: { id }, relations });
  }

  public async list(params: IHospitalizationsRepository.ListParams) {
    const [hospitalizations, total] = await this.repository.findAndCount({
      take: params.limit,
      order: { admittedAt: 'desc' },
      skip: (params.page - 1) * params.limit,
      where: { status: params.status, patientId: params.patientId },
    });

    return { hospitalizations, total };
  }

  public async update(
    id: string,
    params: IHospitalizationsRepository.UpdateParams,
  ): Promise<IHospitalizationsRepository.Result> {
    await this.repository.update(id, params);

    return this.repository.findOneBy({ id }) as Promise<IHospitalizationsRepository.Result>;
  }

  public async delete(id: string): Promise<void> {}

  public async findActiveHospitalizations(): Promise<IHospitalizationsRepository.Result[]> {
    return this.repository.find({
      where: { status: HospitalizationStatus.ACTIVE, authorizedDays: MoreThan(0) },
      relations: { patient: true, bed: { ward: true }, admittingDoctor: true },
      select: {
        bed: { ward: true },
        admittingDoctor: { id: true, name: true, crm: true },
        patient: { id: true, name: true, medicalRecordNumber: true },
      },
    });
  }

  public async findByBedId(bedId: string): Promise<IHospitalizationsRepository.Result | null> {
    return this.repository.findOne({ where: { bedId, status: HospitalizationStatus.ACTIVE } });
  }

  public async listByPatientId(patientId: string): Promise<IHospitalizationsRepository.Result[]> {
    return this.repository.find({
      where: { patientId },
      order: { admittedAt: 'desc' },
      relations: { bed: { ward: true }, admittingDoctor: true },
    });
  }
}
