import { IPatientHistoryRepository } from '@/modules/patients/repositories/PatientHistoryRepository';
import { IPatientsRepository } from '@/modules/patients/repositories/PatientsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { IUpdatePatientService } from './IUpdatePatientService';

export class UpdatePatientService implements IUpdatePatientService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly patientHistoryRepository: IPatientHistoryRepository,
  ) {}

  public async execute(params: IUpdatePatientService.Params): Promise<IUpdatePatientService.Response> {
    const { userId, id, ...input } = params;
    const patient = await this.patientsRepository.findById(params.id);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    const fields = Object.entries(input) as [string, unknown][];

    for (const [field, newValue] of fields) {
      const oldValue = patient[field as keyof typeof patient];
      if (oldValue !== newValue) {
        await this.patientHistoryRepository.create({
          field: field,
          patientId: patient.id,
          changedBy: params.userId,
          oldValue: String(oldValue ?? ''),
          newValue: String(newValue ?? ''),
        });
      }
    }

    return this.patientsRepository.update(patient.id, input);
  }
}
