import { BedStatus } from '@/modules/hospitalizations/entities/Bed';
import { HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';
import { IBedsRepository, IHospitalizationsRepository } from '@/modules/hospitalizations/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { IDischargeHospitalizationService } from './IDischargeHospitalizationService';

export class DischargeHospitalizationService implements IDischargeHospitalizationService {
  constructor(
    private readonly hospitalizationsRepository: IHospitalizationsRepository,
    private readonly bedsRepository: IBedsRepository,
  ) {}

  public async execute(
    params: IDischargeHospitalizationService.Params,
  ): Promise<IDischargeHospitalizationService.Response> {
    const hospitalization = await this.hospitalizationsRepository.findById(params.hospitalizationId);

    if (!hospitalization) {
      throw new NotFoundError('HOSPITALIZATION_NOT_FOUND', 'Internação não encontrado');
    }

    if (hospitalization.status !== HospitalizationStatus.ACTIVE) {
      throw new BusinessRuleError('ALREADY_DISCHARGED', 'Internação já encerrada');
    }

    const [update] = await Promise.all([
      this.hospitalizationsRepository.update(hospitalization.id, {
        dischargedAt: new Date(),
        dischargedBy: params.userId,
        dischargeReason: params.dischargeReason,
        status: HospitalizationStatus.DISCHARGED,
        dischargeCondition: params.dischargeCondition,
      }),
      this.bedsRepository.update(hospitalization.bedId, { status: BedStatus.CLEANING }),
    ]);

    return update;
  }
}
