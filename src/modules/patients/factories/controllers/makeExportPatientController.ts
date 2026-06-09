import { ExportPatientController } from '@/modules/patients/controllers/ExportPatientController';
import {
    makeExportPatientService
} from '@/modules/patients/factories/services/makeExportPatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeExportPatientController() {
  const exportPatientService = makeExportPatientService();
  return ExpressControllerAdapter(new ExportPatientController(exportPatientService));
}
