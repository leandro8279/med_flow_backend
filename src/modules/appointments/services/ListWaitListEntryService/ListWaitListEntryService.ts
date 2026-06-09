import { IAppointmentsRepository, IWaitListEntriesRepository } from '@/modules/appointments/repositories';
import { IUsersRepository } from '@/modules/users/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IListWaitListEntryService } from './IListWaitListEntryService';

export class ListWaitListEntryService implements IListWaitListEntryService {
  constructor(private readonly waitListEntriesRepository: IWaitListEntriesRepository) {}

  public async execute(params: IListWaitListEntryService.Params): Promise<IListWaitListEntryService.Response> {
    return this.waitListEntriesRepository.listByDoctorId(params.doctorId);
  }
}
