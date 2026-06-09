import { GlosaRepository, IGlosaRepository } from '@/modules/billing/repositories';

export function makeGlosaRepository(): IGlosaRepository {
  return new GlosaRepository();
}
