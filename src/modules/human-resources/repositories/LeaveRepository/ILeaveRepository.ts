import { ICancelAppointmentService } from '@/modules/appointments/services/CancelAppointmentService';
import { Leave, LeaveType } from '@/modules/human-resources/entities/Leave';

export interface ILeaveRepository {
  create(params: ILeaveRepository.Params): Promise<ILeaveRepository.Result>;
  update(id: string, params: ILeaveRepository.UpdateParams): Promise<ILeaveRepository.Result>;
  findById(id: string): Promise<ILeaveRepository.Result | null>;
  findByStaffIdFilters(params: ILeaveRepository.FindByStaffIdFiltersParams): Promise<ILeaveRepository.Result>;
}
export namespace ILeaveRepository {
  export type FindByStaffIdFiltersParams = {
    staffId: string;
    scheduledAt: Date;
  };

  export type Params = {
    staffId: string;
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason?: string;
  };

  export type UpdateParams = Partial<Leave>;

  export type Result = Leave;
}
