import { IBedTransfersRepository, BedTransfersRepository } from '@/modules/hospitalizations/repositories';

export function makeBedTransfersRepository(): IBedTransfersRepository {
  return new BedTransfersRepository();
}
