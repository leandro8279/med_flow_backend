import { EntryType } from '@/modules/medical-records/entities/MedicalEntry';
import { IMedicalEntriesRepository, IMedicalRecordsRepository } from '@/modules/medical-records/repositories';
import { Role } from '@/modules/users/enums/Role';

import { ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { IAddMedicalEntryService } from './IAddMedicalEntryService';

export class AddMedicalEntryService implements IAddMedicalEntryService {
  constructor(
    private readonly medicalEntriesRepository: IMedicalEntriesRepository,
    private readonly medicalRecordsRepository: IMedicalRecordsRepository,
  ) {}

  public async execute(params: IAddMedicalEntryService.Params): Promise<IAddMedicalEntryService.Response> {
    const medicalRecord = await this.medicalRecordsRepository.findById(params.medicalRecordId);

    if (!medicalRecord) {
      throw new NotFoundError('MEDICAL_RECORD_NOT_FOUND', 'Prontuário não encontrado');
    }

    const role = params.role;
    if (role === Role.NURSE && (params.type === EntryType['CLINICAL_EVOLUTION']) === false) {
      throw new ForbiddenError('Enfermeiro só pode adicionar evolução clínica');
    }

    return this.medicalEntriesRepository.create({
      type: params.type,
      cid10: params.cid10,
      authorId: params.userId,
      content: params.content,
      medicalRecordId: medicalRecord.id,
    });
  }
}
