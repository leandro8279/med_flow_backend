import { Appointment } from '@/modules/appointments/entities/Appointment';
import { ExamOrder } from '@/modules/exams/entities/ExamOrder';
import { Hospitalization } from '@/modules/hospitalizations/entities/Hospitalization';
import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';
import { Prescription } from '@/modules/medical-records/entities/Prescription';
import { Patient } from '@/modules/patients/entities/Patient';
import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';
import { Role } from '@/modules/users/entities/User';

export namespace IExportPatientService {
  export type Params = {
    role: Role;
    userId: string;
    patientId: string;
  };
  export type Response = {
    patient: Patient;
    exportedAt: string;
    examOrders: ExamOrder[];
    appointments: Appointment[];
    dispensations: Dispensation[];
    prescriptions: Prescription[];
    medicalEntries: MedicalRecord[];
    hospitalizations: Hospitalization[];
  };
}

export interface IExportPatientService {
  execute(params: IExportPatientService.Params): Promise<IExportPatientService.Response>;
}
