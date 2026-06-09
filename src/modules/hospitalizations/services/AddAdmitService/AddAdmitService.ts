import { BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';
import { IBedsRepository, IHospitalizationsRepository } from '@/modules/hospitalizations/repositories';
import { IPatientsRepository } from '@/modules/patients/repositories';
import { IUsersRepository } from '@/modules/users/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { IQueueProvider } from '@/shared/infra/events';

import { IAddAdmitService } from './IAddAdmitService';

export class AddAdmitService implements IAddAdmitService {
  constructor(
    private readonly bedsRepository: IBedsRepository,
    private readonly patientsRepository: IPatientsRepository,
    private readonly usersRepository: IUsersRepository,
    private readonly hospitalizationsRepository: IHospitalizationsRepository,
    private readonly queueProvider: IQueueProvider,
  ) {}

  public async execute(params: IAddAdmitService.Params): Promise<IAddAdmitService.Response> {
    const bed = await this.bedsRepository.findById(params.bedId);

    if (!bed) {
      throw new NotFoundError('BED_NOT_FOUND', 'Leito não encontrado');
    }

    if (bed.status !== BedStatus.AVAILABLE) {
      throw new BusinessRuleError('BED_UNAVAILABLE', 'Leito não está disponível');
    }

    const patient = await this.patientsRepository.findById(params.patientId);
    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    if (patient.isDeceased) {
      throw new BusinessRuleError('PATIENT_DECEASED', 'Paciente falecido não pode ser internado');
    }

    if (bed.type === BedType.ICU) {
      const icuAvailable = await this.bedsRepository.countAvailableICUBeds();

      if (icuAvailable === 0) {
        throw new BusinessRuleError('NO_ICU_BED', 'Nenhum leito de UTI disponível');
      }
    }

    const doctor = await this.usersRepository.findById(params.admittingDoctorId);
    if (!doctor || doctor.role !== 'DOCTOR') {
      throw new BusinessRuleError('INVALID_DOCTOR', 'Médico responsável inválido');
    }

    if (!doctor.crm) {
      throw new BusinessRuleError('DOCTOR_NO_CRM', 'Médico sem CRM válido');
    }

    const [hospitalization] = await Promise.all([
      this.hospitalizationsRepository.create(params),
      this.bedsRepository.update(params.bedId, { status: BedStatus.OCCUPIED }),
    ]);

    if (params.authorizedDays) {
      const alertAt = new Date(params.admittedAt);
      alertAt.setDate(alertAt.getDate() + params.authorizedDays);

      await this.queueProvider.publish('hospitalization.overstay_check', {
        alertAt: alertAt.toISOString(),
        patientId: hospitalization.patientId,
        hospitalizationId: hospitalization.id,
        authorizedDays: params.authorizedDays,
      });
    }

    return hospitalization;
  }
}
