import { makeGlosaRepository } from '@/modules/billing/factories/repositories';
import { CreateGlosaService, ICreateGlosaService } from '@/modules/billing/services/CreateGlosaService';

export function makeCreateGlosaService(): ICreateGlosaService {
  return new CreateGlosaService(makeGlosaRepository());
}
