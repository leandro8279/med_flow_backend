import { IAppointmentsRepository } from '@/modules/appointments/repositories';
import { IPatientsRepository } from '@/modules/patients/repositories';

import { ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { IGetAppointmentByIdService } from './IGetAppointmentByIdService';

export class GetAppointmentByIdService implements IGetAppointmentByIdService {
  constructor(
    private readonly appointmentsRepository: IAppointmentsRepository,
    private readonly patientsRepository: IPatientsRepository,
  ) {}

  public async execute(params: IGetAppointmentByIdService.Params): Promise<IGetAppointmentByIdService.Response> {
    const appointment = await this.appointmentsRepository.findById(params.appointmentId);

    if (!appointment) {
      throw new NotFoundError('APPOINTMENT_NOT_FOUND', 'Agendamento não encontrado');
    }

    if (params.role === 'PATIENT') {
      const patient = await this.patientsRepository.findByUserId(params.userId);

      if (!patient || appointment.patientId !== patient.id) {
        throw new ForbiddenError('Você não tem permissão para acessar este agendamento');
      }
    }

    return appointment;
  }
}
