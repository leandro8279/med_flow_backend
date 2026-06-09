import { IMedicalEntriesRepository, IMedicalEntryAmendmentsRepository } from '@/modules/medical-records/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { IAddMedicalEntryAmendmentService } from './IAddMedicalEntryAmendmentService';

export class AddMedicalEntryAmendmentService implements IAddMedicalEntryAmendmentService {
  constructor(
    private readonly medicalEntryAmendmentsRepository: IMedicalEntryAmendmentsRepository,

    private readonly medicalEntriesRepository: IMedicalEntriesRepository,
  ) {}

  public async execute(
    params: IAddMedicalEntryAmendmentService.Params,
  ): Promise<IAddMedicalEntryAmendmentService.Response> {
    const medicalEntry = await this.medicalEntriesRepository.findById(params.entryId);

    if (!medicalEntry) {
      throw new NotFoundError('MEDICAL_ENTRY_NOT_FOUND', 'Registro Médico não encontrado');
    }

    if (!medicalEntry.signedAt) {
      throw new BusinessRuleError('ENTRY_NOT_SIGNED', 'Apenas registros assinados podem ter adendos');
    }

    const [medicalEntryAmendment] = await Promise.all([
      this.medicalEntryAmendmentsRepository.create({
        entryId: params.entryId,
        authorId: params.userId,
        content: params.content,
      }),
      this.medicalEntriesRepository.update(medicalEntry.id, { isAmended: true }),
    ]);

    return medicalEntryAmendment;
  }
}
