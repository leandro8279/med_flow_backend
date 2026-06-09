import { ILeaveRepository, ISchedulesRepository, IStaffRepository } from '@/modules/human-resources/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import dayjs from 'dayjs';

import { ICreateScheduleService } from './ICreateScheduleService';

export class CreateScheduleService implements ICreateScheduleService {
  constructor(
    private readonly schedulesRepository: ISchedulesRepository,
    private readonly staffRepository: IStaffRepository,
    private readonly leaveRepository: ILeaveRepository,
  ) {}

  public async execute(params: ICreateScheduleService.Params): Promise<ICreateScheduleService.Response> {
    const staff = await this.staffRepository.findById(params.staffId);

    if (!staff) {
      throw new NotFoundError('STAFF_NOT_FOUND', 'Funcionários não encontrado');
    }

    if (staff.user.crm && staff.user.crmExpiresAt && dayjs().isAfter(dayjs(staff.user.crmExpiresAt))) {
      throw new BusinessRuleError('CRM_EXPIRED', 'CRM do profissional está vencido');
    }

    const scheduleDate = dayjs(params.date);
    const prevDay = scheduleDate.subtract(1, 'day').toDate();
    const previousShift = await this.schedulesRepository.findByStaffId(staff.id, prevDay);

    if (previousShift) {
      const prevEnd = dayjs(`${prevDay.toISOString().split('T')[0]}T${previousShift.endTime}`);
      const currStart = dayjs(`${params.date}T${params.startTime}`);
      const hoursDiff = currStart.diff(prevEnd, 'hour');
      if (hoursDiff < 11)
        throw new BusinessRuleError(
          'MIN_REST_VIOLATION',
          `Intervalo mínimo entre plantões é 11 horas (atual: ${hoursDiff}h)`,
        );
    }

    const leave = await this.leaveRepository.findByStaffIdFilters({
      staffId: staff.id,
      scheduledAt: scheduleDate.toDate(),
    });

    if (leave) {
      throw new BusinessRuleError('STAFF_ON_LEAVE', `Profissional está de ${leave.type} neste período`);
    }

    return this.schedulesRepository.create(params);
  }
}
