import {
  IMedicalRecordsRepository,
  IPrescriptionItemsRepository,
  IPrescriptionsRepository,
} from '@/modules/medical-records/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IAddPrescriptionService } from './IAddPrescriptionService';

export class AddPrescriptionService implements IAddPrescriptionService {
  constructor(
    private readonly prescriptionsRepository: IPrescriptionsRepository,
    private readonly medicalRecordsRepository: IMedicalRecordsRepository,
    private readonly prescriptionItemsRepository: IPrescriptionItemsRepository,
  ) {}

  public async execute(params: IAddPrescriptionService.Params): Promise<IAddPrescriptionService.Response> {
    const { items, userId, medicalRecordId, ...rest } = params;

    const medicalRecord = await this.medicalRecordsRepository.findById(medicalRecordId);

    if (!medicalRecord) {
      throw new NotFoundError('MEDICAL_RECORD_NOT_FOUND', 'Prontuário não encontrado');
    }

    const prescription = await this.prescriptionsRepository.create({
      ...rest,
      prescriberId: userId,
      medicalRecordId: medicalRecord.id,
      validUntil: rest.validUntil ? new Date(rest.validUntil) : undefined,
    });

    await this.prescriptionItemsRepository.create(items.map((i) => ({ ...i, prescriptionId: prescription.id })));

    return prescription;
  }
}
