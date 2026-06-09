import { IExamOrdersRepository, IExamTypesRepository } from '@/modules/exams/repositories';
import { IMedicalRecordsRepository } from '@/modules/medical-records/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { ICreateExamOrderService } from './ICreateExamOrderService';

export class CreateExamOrderService implements ICreateExamOrderService {
  constructor(
    private readonly examTypesRepository: IExamTypesRepository,
    private readonly medicalRecordsRepository: IMedicalRecordsRepository,
    private readonly examOrdersRepository: IExamOrdersRepository,
  ) {}

  public async execute(params: ICreateExamOrderService.Params): Promise<ICreateExamOrderService.Response> {
    const { userId, ...rest } = params;
    const medicalRecord = await this.medicalRecordsRepository.findById(params.medicalRecordId);

    if (!medicalRecord) {
      throw new NotFoundError('MEDICAL_RECORD_NOT_FOUND', 'Prontuário não encontrado');
    }

    const examType = await this.examTypesRepository.findById(params.examTypeId);

    if (!examType) {
      throw new NotFoundError('EXAM_TYPE_NOT_FOUND', 'Tipo de Exame não encontrado');
    }

    const deadline = new Date(Date.now() + examType.maxReportDays * 24 * 60 * 60 * 1000);

    return this.examOrdersRepository.create({ ...rest, deadline, requesterId: userId });
  }
}
