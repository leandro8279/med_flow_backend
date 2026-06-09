import { IStaffRepository } from '@/modules/human-resources/repositories';

import { IListStaffService } from './IListStaffService';

export class ListStaffService implements IListStaffService {
  constructor(private readonly staffRepository: IStaffRepository) {}

  public async execute(): Promise<IListStaffService.Response> {
    return this.staffRepository.list();
  }
}
