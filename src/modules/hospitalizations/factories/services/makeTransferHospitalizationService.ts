import {
  makeBedsRepository,
  makeBedTransfersRepository,
  makeHospitalizationsRepository,
} from '@/modules/hospitalizations/factories/repositories';
import {
  ITransferHospitalizationService,
  TransferHospitalizationService,
} from '@/modules/hospitalizations/services/TransferHospitalizationService';

export function makeTransferHospitalizationService(): ITransferHospitalizationService {
  return new TransferHospitalizationService(
    makeHospitalizationsRepository(),
    makeBedsRepository(),
    makeBedTransfersRepository(),
  );
}
