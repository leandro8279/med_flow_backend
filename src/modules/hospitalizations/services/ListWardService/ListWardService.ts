import { IWardsRepository } from '@/modules/hospitalizations/repositories';

import { BedStatus } from '../../entities/Bed';
import { IListWardService } from './IListWardService';

export class ListWardService implements IListWardService {
  constructor(private readonly wardsRepository: IWardsRepository) {}

  public async execute(): Promise<IListWardService.Response> {
    const wards = await this.wardsRepository.list();

    const summary = wards.map((w) => ({
      ...w,
      bedSummary: {
        total: w.beds.length,
        available: w.beds.filter((b) => b.status === BedStatus['AVAILABLE']).length,
        occupied: w.beds.filter((b) => b.status === BedStatus['OCCUPIED']).length,
        cleaning: w.beds.filter((b) => b.status === BedStatus['CLEANING']).length,
        maintenance: w.beds.filter((b) => b.status === BedStatus['MAINTENANCE']).length,
      },
    }));

    return summary;
  }
}
