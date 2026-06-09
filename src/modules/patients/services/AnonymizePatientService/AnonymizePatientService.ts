import { IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';
import { IPatientsRepository } from '@/modules/patients/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IAnonymizePatientService } from './IAnonymizePatientService';

export class AnonymizePatientService implements IAnonymizePatientService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly auditLogsRepository: IAuditLogsRepository,
  ) {}

  public async execute(params: IAnonymizePatientService.Params): Promise<IAnonymizePatientService.Response> {
    const patient = await this.patientsRepository.findById(params.patientId);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    await Promise.all([
      this.patientsRepository.update(patient.id, {
        name: `ANONIMIZADO-${patient.id.slice(0, 8).toUpperCase()}`,
        cpf: '000.000.000-00',
        email: null,
        phone: null,
        isActive: false,
      }),
      this.auditLogsRepository.create({
        userId: params.userId,
        action: 'LGPD_ANONYMIZE',
        resource: 'patient',
        resourceId: patient.id,
        details: { originalName: patient.name, reason: params.reason ?? 'Solicitação LGPD' },
      }),
    ]);
  }
}
