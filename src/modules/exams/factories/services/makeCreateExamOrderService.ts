import { makeExamOrdersRepository, makeExamTypesRepository } from '@/modules/exams/factories/repositories';
import { CreateExamOrderService, ICreateExamOrderService } from '@/modules/exams/services/CreateExamOrderService';
import { makeMedicalRecordsRepository } from '@/modules/medical-records/factories/repositories';

export function makeCreateExamOrderService(): ICreateExamOrderService {
  return new CreateExamOrderService(
    makeExamTypesRepository(),
    makeMedicalRecordsRepository(),
    makeExamOrdersRepository(),
  );
}
