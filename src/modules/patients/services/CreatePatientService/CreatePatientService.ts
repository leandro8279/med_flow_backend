import { patientConfig } from '@/config/patient';

import { Gender } from '@/modules/patients/entities/Patient';
import { IGuardiansRepository } from '@/modules/patients/repositories/GuardiansRepository';
import { IPatientHistoryRepository } from '@/modules/patients/repositories/PatientHistoryRepository';
import { IPatientsRepository } from '@/modules/patients/repositories/PatientsRepository';

import { BusinessRuleError, ConflictError, ValidationError } from '@/shared/errors/AppError';
import { cleanCPF, validateCPF } from '@/shared/utils/cpf';

import dayjs from 'dayjs';

import { ICreatePatientService } from './ICreatePatientService';

export class CreatePatientService implements ICreatePatientService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly guardiansRepository: IGuardiansRepository,
    private readonly patientHistoryRepository: IPatientHistoryRepository,
  ) {}

  public async execute(params: ICreatePatientService.Params): Promise<ICreatePatientService.Response> {
    const cleanedCPF = cleanCPF(params.cpf);

    if (!validateCPF(cleanedCPF)) {
      throw new ValidationError('CPF inválido');
    }

    const existing = await this.patientsRepository.findByCPF(cleanedCPF);
    if (existing) {
      throw new ConflictError('PATIENT_CPF_CONFLICT', 'Já existe um paciente com este CPF');
    }

    const birthDate = dayjs(params.birthDate);
    if (!birthDate.isValid()) {
      throw new ValidationError('Data de nascimento inválida');
    }

    const age = dayjs().diff(birthDate, 'year');
    if (age < patientConfig.MIN_AGE_WITHOUT_GUARDIAN && !params.guardian) {
      throw new BusinessRuleError('GUARDIAN_REQUIRED', 'Paciente menor de 18 anos requer responsável legal cadastrado');
    }

    const year = dayjs().year();
    const sequential = await this.patientsRepository.getNextSequential(year);
    const medicalRecordNumber = `${patientConfig.MEDICAL_RECORD_PREFIX}-${year}-${String(sequential).padStart(6, '0')}`;

    const patient = await this.patientsRepository.create({
      name: params.name,
      cpf: cleanedCPF,
      phone: params.phone,
      email: params.email,
      gender: params.gender as Gender,
      birthDate: birthDate.toDate(),
      address: params.address as Record<string, unknown> | undefined,
      bloodType: params.bloodType,
      medicalRecordNumber,
    });

    if (params.guardian) {
      await this.guardiansRepository.create({
        patientId: patient.id,
        name: params.guardian.name,
        cpf: cleanCPF(params.guardian.cpf),
        relationship: params.guardian.relationship,
        phone: params.guardian.phone,
        email: params.guardian.email ?? null,
      });
    }

    await this.patientHistoryRepository.create({
      oldValue: null,
      field: 'CREATED',
      patientId: patient.id,
      changedBy: params.userId,
      newValue: 'Patient created',
    });

    return patient;
  }
}
