import { IHospitalizationsRepository } from '@/modules/hospitalizations/repositories';

import { IAverstayHospitalizationService } from './IAverstayHospitalizationService';

export class AverstayHospitalizationService implements IAverstayHospitalizationService {
  constructor(private readonly hospitalizationsRepository: IHospitalizationsRepository) {}

  public async execute(): Promise<IAverstayHospitalizationService.Response> {
    const active = await this.hospitalizationsRepository.findActiveHospitalizations();

    const now = new Date();

    const overstay = active
      .map((h) => {
        const admittedAt = new Date(h.admittedAt);
        const elapsedDays = Math.floor((now.getTime() - admittedAt.getTime()) / (1000 * 60 * 60 * 24));
        const daysOver = elapsedDays - (h.authorizedDays ?? 0);
        return { ...h, elapsedDays, daysOver };
      })
      .filter((h) => h.daysOver > 0)
      .sort((a, b) => b.daysOver - a.daysOver);

    return { hospitalizations: overstay, meta: { total: overstay.length } };
  }
}
