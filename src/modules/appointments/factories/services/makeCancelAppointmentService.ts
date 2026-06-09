import {
  makeAppointmentsRepository,
  makeWaitListEntriesRepository,
} from '@/modules/appointments/factories/repositories';
import { makeQueueProvider } from '@/modules/appointments/factories/providers/makeQueueProvider';
import {
  CancelAppointmentService,
  ICancelAppointmentService,
} from '@/modules/appointments/services/CancelAppointmentService';
import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories/makeAuditLogsRepository';

export function makeCancelAppointmentService(): ICancelAppointmentService {
  return new CancelAppointmentService(
    makeAppointmentsRepository(),
    makeWaitListEntriesRepository(),
    makeAuditLogsRepository(),
    makeQueueProvider(),
  );
}
