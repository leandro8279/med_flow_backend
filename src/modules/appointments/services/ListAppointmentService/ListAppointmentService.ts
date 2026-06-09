import { IAppointmentsRepository } from '@/modules/appointments/repositories';
import { IPatientsRepository } from '@/modules/patients/repositories';

import { ForbiddenError } from '@/shared/errors/AppError';
import { parseSort } from '@/shared/utils/pagination';

import { IListAppointmentService } from './IListAppointmentService';

export class ListAppointmentService implements IListAppointmentService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly appointmentsRepository: IAppointmentsRepository,
  ) {}

  public async execute(params: IListAppointmentService.Params): Promise<IListAppointmentService.Response> {
    const { role, userId, ...rest } = params;
    if (role === 'PATIENT') {
      const patient = await this.patientsRepository.findByUserId(userId);

      if (!patient) {
        throw new ForbiddenError('Perfil de paciente não encontrado para este usuário');
      }

      rest.patientId = patient.id;
    }

    return this.appointmentsRepository.list({
      ...rest,
      to: params.to ? new Date(params.to) : undefined,
      from: params.from ? new Date(params.from) : undefined,
      sort: parseSort(params.sort, new Set(['scheduledAt', 'createdAt', 'status', 'durationMinutes'])),
    });
  }
}
