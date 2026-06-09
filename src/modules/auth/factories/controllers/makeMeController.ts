import { makeMeService } from "@/modules/auth/factories/services/makeMeService";
import { MeController } from "@/modules/auth/controllers/MeController";
import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeMeController() {
  const meService = makeMeService();
  return ExpressControllerAdapter(new MeController(meService));
}
