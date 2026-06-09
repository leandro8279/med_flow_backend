import { ExamOrderStatus } from '@/modules/exams/entities/ExamOrder';
import { ExamResult } from '@/modules/exams/entities/ExamResult';
import { IExamOrdersRepository, IExamResultsRepository } from '@/modules/exams/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { IQueueProvider } from '@/shared/infra/events';

import { ICreateExamResultService } from './ICreateExamResultService';

export class CreateExamResultService implements ICreateExamResultService {
  constructor(
    private readonly examResultsRepository: IExamResultsRepository,
    private readonly examOrdersRepository: IExamOrdersRepository,
    private readonly queueProvider: IQueueProvider,
  ) {}

  public async execute(params: ICreateExamResultService.Params): Promise<ICreateExamResultService.Response> {
    const examOrder = await this.examOrdersRepository.findById(params.examOrderId, { result: true });

    if (!examOrder) {
      throw new NotFoundError('EXAM_ORDER_NOT_FOUND', 'Pedido de Exame não encontrado');
    }

    if (examOrder.status === ExamOrderStatus.CANCELLED) {
      throw new BusinessRuleError('ORDER_CANCELLED', 'Pedido cancelado');
    }

    let result: ExamResult;

    if (examOrder.result) {
      const prev = examOrder.result;
      result = await this.examResultsRepository.update(prev.id, {
        result: params.result,
        validatedAt: new Date(),
        version: prev.version + 1,
        previousVersionId: prev.id,
        validatedById: params.userId,
        isCritical: params.isCritical,
      });
    } else {
      result = await this.examResultsRepository.create({
        result: params.result,
        validatedAt: new Date(),
        examOrderId: examOrder.id,
        isCritical: params.isCritical,
        validatedById: params.userId,
      });
      await this.examOrdersRepository.update(examOrder.id, { status: ExamOrderStatus.COMPLETED });
    }

    if (params.isCritical) {
      const fullOrder = await this.examOrdersRepository.findById(examOrder.id, { examType: true });

      await this.examResultsRepository.update(result.id, { criticalNotifiedAt: new Date() });
      await this.queueProvider.publish('exam.critical_result', {
        examOrderId: examOrder.id,
        requesterId: examOrder.requesterId,
        examType: fullOrder.examType.name,
      });
    }

    return result;
  }
}
