import { Appointment, AppointmentStatus } from '@/modules/appointments/entities/Appointment';

import { appDataSource } from '@/shared/infra/database/typeorm';

import dayjs from 'dayjs';
import { Between, FindOptionsWhere, In, LessThanOrEqual, MoreThan, MoreThanOrEqual, Not, Repository } from 'typeorm';

import { IAppointmentsRepository } from './IAppointmentsRepository';

export class AppointmentsRepository implements IAppointmentsRepository {
  private readonly repository: Repository<Appointment>;

  constructor() {
    this.repository = appDataSource.getRepository(Appointment);
  }

  public async create(params: IAppointmentsRepository.Params): Promise<IAppointmentsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IAppointmentsRepository.Result | null> {
    return this.repository.findOne({
      where: { id },
      relations: { patient: true, doctor: true },
    });
  }

  public async listByPatientId(patientId: string): Promise<IAppointmentsRepository.Result[]> {
    return this.repository.find({ where: { patientId } });
  }

  public async list(params: IAppointmentsRepository.ListParams) {
    const where: FindOptionsWhere<Appointment> | FindOptionsWhere<Appointment>[] = {};
    const defaultOrder: Record<string, 'ASC' | 'DESC'> = { scheduledAt: 'ASC' };
    const order = params.sort && Object.keys(params.sort).length > 0 ? params.sort : defaultOrder;

    if (params.status) where['status'] = params.status;
    if (params.doctorId) where['doctorId'] = params.doctorId;
    if (params.patientId) where['patientId'] = params.patientId;
    if (params.from && params.to) {
      where.scheduledAt = Between(params.from, params.to);
    } else if (params.from) {
      where.scheduledAt = MoreThanOrEqual(params.from);
    } else if (params.to) {
      where.scheduledAt = LessThanOrEqual(params.to);
    }

    const [appointments, total] = await this.repository.findAndCount({
      order,
      where: where,
      take: params.limit,
      skip: (params.page - 1) * params.limit,
      select: { patient: { id: true, name: true }, doctor: { id: true, name: true } },
    });

    return { appointments, total };
  }

  public async update(
    id: string,
    params: IAppointmentsRepository.UpdateParams,
  ): Promise<IAppointmentsRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<IAppointmentsRepository.Result>;
  }

  public async delete(id: string): Promise<void> {}

  public async findByIdempotencyKey(idempotencyKey: string): Promise<IAppointmentsRepository.Result | null> {
    return this.repository.findOneBy({ idempotencyKey });
  }

  public async findDoctorAppointmentsAt(
    doctorId: string,
    scheduledAt: Date,
    excludeId?: string,
  ): Promise<IAppointmentsRepository.Result | null> {
    return this.repository.findOneBy({
      doctorId,
      scheduledAt,
      id: excludeId ? Not(excludeId) : undefined,
      status: Not(In([AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW])),
    });
  }

  public async findPatientSameDayDoctor(
    patientId: string,
    doctorId: string,
    scheduledAt: Date,
  ): Promise<IAppointmentsRepository.Result | null> {
    const start = dayjs(scheduledAt).startOf('day').toDate();
    const end = dayjs(scheduledAt).endOf('day').toDate();

    return this.repository.findOneBy({
      patientId,
      doctorId,
      scheduledAt: Between(start, end),
      status: Not(In([AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW])),
    });
  }

  public async cancel(params: IAppointmentsRepository.CancelParams): Promise<IAppointmentsRepository.Result> {
    await this.repository.update(params.appointmentId, {
      cancelledAt: new Date(),
      cancelReason: params.reason,
      cancelledBy: params.cancelledBy,
      status: AppointmentStatus.CANCELLED,
    });

    return this.repository.findOneBy({ id: params.appointmentId }) as Promise<IAppointmentsRepository.Result>;
  }

  public async countPatientReschedulesThisMonth(patientId: string): Promise<number> {
    const start = dayjs().startOf('month').toDate();

    return this.repository.count({
      where: { patientId, rescheduledCount: MoreThan(0), updatedAt: MoreThanOrEqual(start) },
    });
  }
}
