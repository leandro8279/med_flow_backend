import { ExamOrder, ExamOrderStatus, ExamPriority } from '@/modules/exams/entities/ExamOrder';

export interface IExamOrdersRepository {
  create(params: IExamOrdersRepository.Params): Promise<IExamOrdersRepository.Result>;
  update(id: string, params: IExamOrdersRepository.UpdateParams): Promise<IExamOrdersRepository.Result>;
  list(params: IExamOrdersRepository.ListParams): Promise<IExamOrdersRepository.Result[]>;
  listByPatientId(patientId: string): Promise<IExamOrdersRepository.Result[]>;
  listByMedicalRecordId(medicalRecordId: string): Promise<IExamOrdersRepository.Result[]>;
  findById(id: string, relations?: Record<string, any>): Promise<IExamOrdersRepository.Result | null>;
}

export namespace IExamOrdersRepository {
  export type Params = {
    deadline: Date;
    examTypeId: string;
    requesterId: string;
    clinicalInfo?: string;
    medicalRecordId: string;
    priority: ExamPriority;
  };

  export type ListParams = {
    status: ExamOrderStatus;
    medicalRecordId: string;
  };

  export type Result = ExamOrder;

  export type UpdateParams = Partial<ExamOrder>;
}
