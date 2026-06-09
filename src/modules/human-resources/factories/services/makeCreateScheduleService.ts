import {
  makeLeaveRepository,
  makeSchedulesRepository,
  makeStaffRepository,
} from '@/modules/human-resources/factories/repositories';
import {
  CreateScheduleService,
  ICreateScheduleService,
} from '@/modules/human-resources/services/CreateScheduleService';

export function makeCreateScheduleService(): ICreateScheduleService {
  return new CreateScheduleService(makeSchedulesRepository(), makeStaffRepository(), makeLeaveRepository());
}
