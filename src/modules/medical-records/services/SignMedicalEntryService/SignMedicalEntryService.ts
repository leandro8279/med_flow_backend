import { IMedicalEntriesRepository } from '@/modules/medical-records/repositories';

import { BusinessRuleError, ForbiddenError, NotFoundError } from '@/shared/errors/AppError';
import { hashContent } from '@/shared/utils/crypto';

import { ISignMedicalEntryService } from './ISignMedicalEntryService';

export class SignMedicalEntryService implements ISignMedicalEntryService {
  constructor(private readonly medicalEntriesRepository: IMedicalEntriesRepository) {}

  public async execute(params: ISignMedicalEntryService.Params): Promise<ISignMedicalEntryService.Response> {
    const medicalEntry = await this.medicalEntriesRepository.findById(params.entryId);

    if (!medicalEntry) {
      throw new NotFoundError('MEDICAL_ENTRY_NOT_FOUND', 'Registro Médico não encontrado');
    }

    if (medicalEntry.signedAt) {
      throw new BusinessRuleError('ENTRY_ALREADY_SIGNED', 'Registro já assinado. Apenas adendos são permitidos.');
    }
    if (medicalEntry.authorId !== params.userId) {
      throw new ForbiddenError('Apenas o autor pode assinar o registro');
    }

    const signatureHash = hashContent(`${medicalEntry.id}:${medicalEntry.content}:${params.userId}:${Date.now()}`);

    return this.medicalEntriesRepository.update(medicalEntry.id, { signedAt: new Date(), signatureHash });
  }
}
