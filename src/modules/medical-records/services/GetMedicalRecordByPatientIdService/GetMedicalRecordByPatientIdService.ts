import { IMedicalRecordsRepository } from '@/modules/medical-records/repositories';
import { IPatientsRepository } from '@/modules/patients/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IGetMedicalRecordByPatientIdService } from './IGetMedicalRecordByPatientIdService';

export class GetMedicalRecordByPatientIdService implements IGetMedicalRecordByPatientIdService {
  constructor(
    private readonly medicalRecordsRepository: IMedicalRecordsRepository,
    private readonly patientsRepository: IPatientsRepository,
  ) {}

  public async execute(
    params: IGetMedicalRecordByPatientIdService.Params,
  ): Promise<IGetMedicalRecordByPatientIdService.Response> {
    const medicalRecord = await this.medicalRecordsRepository.findByPatientId(params.patientId);

    if (!medicalRecord) {
      const patient = await this.patientsRepository.findById(params.patientId);

      if (!patient) {
        throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
      }

      const newRecord = await this.medicalRecordsRepository.create({ patientId: patient.id });

      return { ...newRecord, entries: [], prescriptions: [], examOrders: [] };
    }

    if (params.role === 'NURSE') {
      const { prescriptions: _, ...safeRecord } = medicalRecord as typeof medicalRecord & { prescriptions?: unknown[] };

      return safeRecord;
    }

    return medicalRecord;
  }
}
