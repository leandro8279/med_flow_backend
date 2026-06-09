import { makeQueueProvider } from '@/modules/appointments/factories/providers/makeQueueProvider';
import { makeBedsRepository, makeHospitalizationsRepository } from '@/modules/hospitalizations/factories/repositories';
import { AddAdmitService, IAddAdmitService } from '@/modules/hospitalizations/services/AddAdmitService';
import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import { makeUsersRepository } from '@/modules/users/factories/repositories';

export function makeAddAdmitService(): IAddAdmitService {
  return new AddAdmitService(
    makeBedsRepository(),
    makePatientsRepository(),
    makeUsersRepository(),
    makeHospitalizationsRepository(),
    makeQueueProvider(),
  );
}
