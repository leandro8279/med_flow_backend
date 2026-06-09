import { Appointment, AppointmentStatus, AppointmentType } from '@/modules/appointments/entities/Appointment';
import { WaitListEntry, WaitListStatus } from '@/modules/appointments/entities/WaitListEntry';
import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';
import { BedTransfer } from '@/modules/hospitalizations/entities/BedTransfer';
import { Hospitalization, HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';
import { Ward, WardType } from '@/modules/hospitalizations/entities/Ward';
import { Leave, LeaveStatus, LeaveType } from '@/modules/human-resources/entities/Leave';
import { Schedule, ScheduleType } from '@/modules/human-resources/entities/Schedule';
import { ContractType, Staff } from '@/modules/human-resources/entities/Staff';
import { EntryType, MedicalEntry } from '@/modules/medical-records/entities/MedicalEntry';
import { MedicalEntryAmendment } from '@/modules/medical-records/entities/MedicalEntryAmendment';
import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';
import { Prescription } from '@/modules/medical-records/entities/Prescription';
import { PrescriptionItem } from '@/modules/medical-records/entities/PrescriptionItem';
import { InteractionSeverity, MedicationInteraction } from '@/modules/medications/entities/MedicationInteraction';
import { Allergy, AllergySeverity } from '@/modules/patients/entities/Allergy';
import { ChronicCondition } from '@/modules/patients/entities/ChronicCondition';
import { Guardian } from '@/modules/patients/entities/Guardian';
import { Gender, Patient } from '@/modules/patients/entities/Patient';
import { Batch } from '@/modules/pharmacies/entities/Batch';
import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';
import { DispensationItem } from '@/modules/pharmacies/entities/DispensationItem';
import { Medication } from '@/modules/medications/entities/Medication';
import { AppointmentNotification, NotificationStatus, NotificationType } from '@/modules/appointments/entities/AppointmentNotification';
import { AuditLog } from '@/modules/audit-logs/entities/AuditLog';
import { LoginAttempt } from '@/modules/auth/entities/LoginAttempt';
import { Bill, BillStatus } from '@/modules/billing/entities/Bill';
import { BillItem } from '@/modules/billing/entities/BillItem';
import { Coverage } from '@/modules/billing/entities/Coverage';
import { Glosa, GlosaStatus } from '@/modules/billing/entities/Glosa';
import { InsurancePlan, InsurancePlanType } from '@/modules/billing/entities/InsurancePlan';
import { WaitingPeriod } from '@/modules/billing/entities/WaitingPeriod';
import { ExamOrder, ExamOrderStatus, ExamPriority } from '@/modules/exams/entities/ExamOrder';
import { ExamResult } from '@/modules/exams/entities/ExamResult';
import { ExamCategory, ExamType } from '@/modules/exams/entities/ExamType';
import {
  Notification,
  NotificationChannel,
  NotificationPriority,
  NotificationType as AppNotificationType,
  NotificationStatus as AppNotificationStatus,
} from '@/modules/notifications/entities/Notification';
import { NotificationPreference } from '@/modules/notifications/entities/NotificationPreference';
import { PatientHistory } from '@/modules/patients/entities/PatientHistory';
import { Supplier } from '@/modules/suppliers/entities/Supplier';
import { User } from '@/modules/users/entities/User';

import bcrypt from 'bcryptjs';
import 'dotenv/config';
import 'reflect-metadata';
import { DataSource } from 'typeorm';

// ─── Admin config ──────────────────────────────────────────────────────────────
const ADMIN_NAME = process.env.SEED_ADMIN_NAME ?? 'Administrador';
const ADMIN_CPF = process.env.SEED_ADMIN_CPF ?? '52998224725';
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@hospital.local';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123456';

// ─── Helpers ───────────────────────────────────────────────────────────────────
const mrn = (seq: number) => `HOSP-2026-${String(seq).padStart(4, '0')}`;
const d = (iso: string) => new Date(iso);
const dt = (iso: string) => new Date(iso);

// ─── Fake medication UUIDs (placeholder — sem tabela de medicamentos ainda) ───
const MED = {
  ATORVASTATINA: 'a0000000-0000-0000-0000-000000000001',
  AAS: 'a0000000-0000-0000-0000-000000000002',
  METOPROLOL: 'a0000000-0000-0000-0000-000000000003',
  ENOXAPARINA: 'a0000000-0000-0000-0000-000000000004',
  LOSARTANA: 'a0000000-0000-0000-0000-000000000005',
  FUROSEMIDA: 'a0000000-0000-0000-0000-000000000006',
  ESPIRONOLACTONA: 'a0000000-0000-0000-0000-000000000007',
  SALBUTAMOL: 'a0000000-0000-0000-0000-000000000008',
  CEFTRIAXONA: 'a0000000-0000-0000-0000-000000000009',
  PARACETAMOL: 'a0000000-0000-0000-0000-000000000010',
  PREDNISOLONA: 'a0000000-0000-0000-0000-000000000011',
  METFORMINA: 'a0000000-0000-0000-0000-000000000012',
  HIDROXICLOROQUINA: 'a0000000-0000-0000-0000-000000000013',
  OMEPRAZOL: 'a0000000-0000-0000-0000-000000000014',
};

// ─── Exam type UUIDs (fixos para idempotência) ────────────────────────────────
const EXAM_TYPE = {
  HEMOGRAMA:      'e0000000-0000-0000-0000-000000000001',
  GLICEMIA:       'e0000000-0000-0000-0000-000000000002',
  CREATININA:     'e0000000-0000-0000-0000-000000000003',
  PCR_QNT:        'e0000000-0000-0000-0000-000000000004',
  GASOMETRIA:     'e0000000-0000-0000-0000-000000000005',
  RX_TORAX:       'e0000000-0000-0000-0000-000000000006',
  TC_ABDOME:      'e0000000-0000-0000-0000-000000000007',
  ECOCARDIOGRAMA: 'e0000000-0000-0000-0000-000000000008',
  ECG:            'e0000000-0000-0000-0000-000000000009',
  ANAT_PAT:       'e0000000-0000-0000-0000-000000000010',
  BNP:            'e0000000-0000-0000-0000-000000000011',
  ESPIROMETRIA:   'e0000000-0000-0000-0000-000000000012',
};

// ─── Doctors ───────────────────────────────────────────────────────────────────
const DOCTORS = [
  {
    name: 'Dr. Rafael Mendes',
    cpf: '10193052055',
    email: 'rafael.mendes@hospital.local',
    role: 'DOCTOR' as const,
    crm: 'CRM-SP-123456',
    crmState: 'SP',
    crmExpiresAt: d('2027-12-31'),
  },
  {
    name: 'Dra. Camila Torres',
    cpf: '45678912355',
    email: 'camila.torres@hospital.local',
    role: 'DOCTOR' as const,
    crm: 'CRM-RJ-654321',
    crmState: 'RJ',
    crmExpiresAt: d('2028-06-30'),
  },
  {
    name: 'Dr. Henrique Bastos',
    cpf: '78912345655',
    email: 'henrique.bastos@hospital.local',
    role: 'DOCTOR' as const,
    crm: 'CRM-MG-112233',
    crmState: 'MG',
    crmExpiresAt: d('2027-03-15'),
  },
];

// ─── Patients ──────────────────────────────────────────────────────────────────
const PATIENTS: Omit<Patient, 'id' | 'createdAt' | 'updatedAt' | 'user'>[] = [
  {
    medicalRecordNumber: mrn(1),
    userId: null,
    name: 'Maria das Graças Oliveira',
    cpf: '98765432100',
    birthDate: d('1975-03-22'),
    gender: Gender.FEMALE,
    phone: '11999990001',
    email: 'maria.gracas@email.com',
    address: {
      street: 'Rua das Acácias',
      number: '45',
      neighborhood: 'Jardim Paulista',
      city: 'São Paulo',
      state: 'SP',
      zipCode: '01310100',
    },
    bloodType: 'A+',
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
  {
    medicalRecordNumber: mrn(2),
    userId: null,
    name: 'José Carlos Pereira',
    cpf: '11122233396',
    birthDate: d('1960-07-14'),
    gender: Gender.MALE,
    phone: '11988880002',
    email: 'jose.pereira@email.com',
    address: {
      street: 'Av. Paulista',
      number: '1000',
      complement: 'Apto 52',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
      zipCode: '01310100',
    },
    bloodType: 'O+',
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
  {
    medicalRecordNumber: mrn(3),
    userId: null,
    name: 'Ana Paula Rodrigues',
    cpf: '44455566878',
    birthDate: d('1990-11-05'),
    gender: Gender.FEMALE,
    phone: '21977770003',
    email: 'ana.rodrigues@email.com',
    address: {
      street: 'Rua das Flores',
      number: '200',
      neighborhood: 'Copacabana',
      city: 'Rio de Janeiro',
      state: 'RJ',
      zipCode: '22020001',
    },
    bloodType: 'B-',
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
  {
    medicalRecordNumber: mrn(4),
    userId: null,
    name: 'Carlos Eduardo Santos',
    cpf: '77788899911',
    birthDate: d('1985-06-18'),
    gender: Gender.MALE,
    phone: '31966660004',
    email: 'carlos.santos@email.com',
    address: {
      street: 'Rua dos Ipês',
      number: '78',
      neighborhood: 'Savassi',
      city: 'Belo Horizonte',
      state: 'MG',
      zipCode: '30130170',
    },
    bloodType: 'AB+',
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
  {
    medicalRecordNumber: mrn(5),
    userId: null,
    name: 'Fernanda Lima Costa',
    cpf: '22233344455',
    birthDate: d('1998-02-28'),
    gender: Gender.FEMALE,
    phone: '85955550005',
    email: 'fernanda.costa@email.com',
    address: {
      street: 'Av. Beira Mar',
      number: '320',
      neighborhood: 'Meireles',
      city: 'Fortaleza',
      state: 'CE',
      zipCode: '60165120',
    },
    bloodType: 'O-',
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
  {
    medicalRecordNumber: mrn(6),
    userId: null,
    name: 'Roberto Alves Mendes',
    cpf: '55566677700',
    birthDate: d('1955-09-30'),
    gender: Gender.MALE,
    phone: '41944440006',
    email: null,
    address: {
      street: 'Rua XV de Novembro',
      number: '512',
      neighborhood: 'Centro',
      city: 'Curitiba',
      state: 'PR',
      zipCode: '80020310',
    },
    bloodType: 'A-',
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
  {
    medicalRecordNumber: mrn(7),
    userId: null,
    name: 'Juliana Souza Ferreira',
    cpf: '88899900022',
    birthDate: d('2008-04-12'),
    gender: Gender.FEMALE,
    phone: null,
    email: null,
    address: {
      street: 'Rua Floriano Peixoto',
      number: '30',
      neighborhood: 'Centro',
      city: 'Porto Alegre',
      state: 'RS',
      zipCode: '90020121',
    },
    bloodType: 'B+',
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
  {
    medicalRecordNumber: mrn(8),
    userId: null,
    name: 'Paulo Henrique Nascimento',
    cpf: '33344455560',
    birthDate: d('1972-12-01'),
    gender: Gender.MALE,
    phone: '62933330008',
    email: 'paulo.nascimento@email.com',
    address: {
      street: 'Rua 3',
      number: '150',
      neighborhood: 'Setor Oeste',
      city: 'Goiânia',
      state: 'GO',
      zipCode: '74120050',
    },
    bloodType: null,
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
  {
    medicalRecordNumber: mrn(9),
    userId: null,
    name: 'Beatriz Carvalho Moura',
    cpf: '66677788833',
    birthDate: d('2003-08-19'),
    gender: Gender.FEMALE,
    phone: '92922220009',
    email: 'bia.moura@email.com',
    address: {
      street: 'Av. Eduardo Ribeiro',
      number: '680',
      neighborhood: 'Centro',
      city: 'Manaus',
      state: 'AM',
      zipCode: '69010001',
    },
    bloodType: 'AB-',
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
  {
    medicalRecordNumber: mrn(10),
    userId: null,
    name: 'Antônio Francisco Lima',
    cpf: '99900011144',
    birthDate: d('1948-01-25'),
    gender: Gender.MALE,
    phone: '71911110010',
    email: null,
    address: {
      street: 'Largo do Pelourinho',
      number: '12',
      neighborhood: 'Pelourinho',
      city: 'Salvador',
      state: 'BA',
      zipCode: '40026280',
    },
    bloodType: 'O+',
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
  },
];

// ─── Allergies ─────────────────────────────────────────────────────────────────
const ALLERGIES: Record<string, Omit<Allergy, 'id' | 'createdAt' | 'patientId' | 'patient'>[]> = {
  '98765432100': [
    {
      substance: 'Penicilina',
      severity: AllergySeverity.SEVERE,
      reaction: 'Urticária generalizada e angioedema',
      isAlert: true,
    },
    { substance: 'Dipirona', severity: AllergySeverity.MODERATE, reaction: 'Hipotensão e náuseas', isAlert: true },
  ],
  '11122233396': [
    {
      substance: 'AAS (Aspirina)',
      severity: AllergySeverity.MODERATE,
      reaction: 'Broncoespasmo e rinite',
      isAlert: true,
    },
  ],
  '44455566878': [
    {
      substance: 'Látex',
      severity: AllergySeverity.LIFE_THREATENING,
      reaction: 'Anafilaxia — requer EpiPen',
      isAlert: true,
    },
    { substance: 'Ibuprofeno', severity: AllergySeverity.MILD, reaction: 'Gastrite e epigastralgia', isAlert: false },
  ],
  '77788899911': [
    {
      substance: 'Sulfonamidas',
      severity: AllergySeverity.SEVERE,
      reaction: 'Síndrome de Stevens-Johnson',
      isAlert: true,
    },
  ],
  '99900011144': [
    {
      substance: 'Contraste iodado',
      severity: AllergySeverity.SEVERE,
      reaction: 'Reação anafilactoide',
      isAlert: true,
    },
    { substance: 'Metformina', severity: AllergySeverity.MILD, reaction: 'Distúrbio gastrointestinal', isAlert: false },
  ],
};

// ─── Chronic Conditions ────────────────────────────────────────────────────────
const CHRONIC_CONDITIONS: Record<string, Omit<ChronicCondition, 'id' | 'createdAt' | 'patientId' | 'patient'>[]> = {
  '11122233396': [
    { condition: 'Diabetes Mellitus Tipo 2', cid10: 'E11', isAlert: true, diagnosedAt: d('2010-03-15') },
    { condition: 'Hipertensão Arterial Sistêmica', cid10: 'I10', isAlert: true, diagnosedAt: d('2008-07-20') },
    { condition: 'Doença Arterial Coronariana', cid10: 'I25', isAlert: true, diagnosedAt: d('2018-11-05') },
  ],
  '55566677700': [
    { condition: 'DPOC', cid10: 'J44', isAlert: true, diagnosedAt: d('2015-06-10') },
    { condition: 'Insuficiência Cardíaca Congestiva', cid10: 'I50', isAlert: true, diagnosedAt: d('2020-02-28') },
  ],
  '44455566878': [
    { condition: 'Lúpus Eritematoso Sistêmico', cid10: 'M32', isAlert: true, diagnosedAt: d('2016-09-14') },
  ],
  '99900011144': [
    { condition: 'Diabetes Mellitus Tipo 2', cid10: 'E11', isAlert: true, diagnosedAt: d('2000-04-01') },
    { condition: 'Hipertensão Arterial Sistêmica', cid10: 'I10', isAlert: true, diagnosedAt: d('1998-08-12') },
    { condition: 'Insuficiência Renal Crônica (est.3)', cid10: 'N18', isAlert: true, diagnosedAt: d('2019-01-30') },
  ],
  '66677788833': [{ condition: 'Asma brônquica', cid10: 'J45', isAlert: true, diagnosedAt: d('2010-05-20') }],
};

// ─── Guardian for minor (Juliana, born 2008) ──────────────────────────────────
const GUARDIANS: Record<string, Omit<Guardian, 'id' | 'createdAt' | 'updatedAt' | 'patientId' | 'patient'>> = {
  '88899900022': {
    name: 'Marcos Antonio Ferreira',
    cpf: '12345678900',
    relationship: 'Pai',
    phone: '51988887777',
    email: 'marcos.ferreira@email.com',
  },
};

// ─── Appointments builder ──────────────────────────────────────────────────────
type ApptSeed = {
  patientCpf: string;
  doctorCpf: string;
  scheduledAt: Date;
  durationMinutes: number;
  type: AppointmentType;
  status: AppointmentStatus;
  reason: string;
  notes?: string;
  cancelReason?: string;
  confirmedAt?: Date;
  cancelledAt?: Date;
};

function buildAppointments(doctorCpfs: string[]): ApptSeed[] {
  const [d1, d2, d3] = doctorCpfs;
  return [
    // ── Passado: COMPLETED ────────────────────────────────────────────────────
    {
      patientCpf: '98765432100',
      doctorCpf: d1,
      scheduledAt: dt('2026-04-10T09:00:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.COMPLETED,
      reason: 'Consulta de rotina — alergia a Penicilina',
    },
    {
      patientCpf: '11122233396',
      doctorCpf: d1,
      scheduledAt: dt('2026-04-14T10:00:00'),
      durationMinutes: 45,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.COMPLETED,
      reason: 'Acompanhamento DM2 e HAS',
      notes: 'HbA1c dentro da meta. Mantida metformina.',
    },
    {
      patientCpf: '77788899911',
      doctorCpf: d2,
      scheduledAt: dt('2026-04-22T14:00:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.COMPLETED,
      reason: 'Revisão pós-operatória',
    },
    {
      patientCpf: '55566677700',
      doctorCpf: d3,
      scheduledAt: dt('2026-05-05T08:30:00'),
      durationMinutes: 60,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.COMPLETED,
      reason: 'Avaliação DPOC + ICC',
      notes: 'Espirometria solicitada. Ajuste de furosemida.',
    },
    {
      patientCpf: '44455566878',
      doctorCpf: d2,
      scheduledAt: dt('2026-05-12T15:00:00'),
      durationMinutes: 30,
      type: AppointmentType.RETURN,
      status: AppointmentStatus.COMPLETED,
      reason: 'Retorno — LES',
      notes: 'Anti-dsDNA estável. Manutenção de hidroxicloroquina.',
    },
    {
      patientCpf: '99900011144',
      doctorCpf: d1,
      scheduledAt: dt('2026-05-19T09:30:00'),
      durationMinutes: 45,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.COMPLETED,
      reason: 'Acompanhamento IRC estágio 3',
    },
    {
      patientCpf: '33344455560',
      doctorCpf: d3,
      scheduledAt: dt('2026-05-26T11:00:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.COMPLETED,
      reason: 'Checkup anual',
    },

    // ── Passado: CANCELLED ────────────────────────────────────────────────────
    {
      patientCpf: '22233344455',
      doctorCpf: d2,
      scheduledAt: dt('2026-04-30T10:00:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.CANCELLED,
      reason: 'Consulta clínica geral',
      cancelReason: 'Paciente não compareceu no prazo de confirmação',
      cancelledAt: dt('2026-04-29T18:00:00'),
    },
    {
      patientCpf: '66677788833',
      doctorCpf: d1,
      scheduledAt: dt('2026-05-08T09:00:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.CANCELLED,
      reason: 'Retorno asma',
      cancelReason: 'Remarcado a pedido do paciente',
      cancelledAt: dt('2026-05-07T10:30:00'),
    },

    // ── Passado: NO_SHOW ──────────────────────────────────────────────────────
    {
      patientCpf: '33344455560',
      doctorCpf: d2,
      scheduledAt: dt('2026-05-15T14:00:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.NO_SHOW,
      reason: 'Consulta de rotina',
    },
    {
      patientCpf: '88899900022',
      doctorCpf: d3,
      scheduledAt: dt('2026-05-20T09:00:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.NO_SHOW,
      reason: 'Acompanhamento pediátrico',
    },

    // ── Futuro: SCHEDULED ─────────────────────────────────────────────────────
    {
      patientCpf: '98765432100',
      doctorCpf: d1,
      scheduledAt: dt('2026-06-10T09:00:00'),
      durationMinutes: 30,
      type: AppointmentType.RETURN,
      status: AppointmentStatus.SCHEDULED,
      reason: 'Retorno — resultado de exames',
    },
    {
      patientCpf: '11122233396',
      doctorCpf: d1,
      scheduledAt: dt('2026-06-12T10:00:00'),
      durationMinutes: 45,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.SCHEDULED,
      reason: 'Acompanhamento trimestral DM2',
    },
    {
      patientCpf: '44455566878',
      doctorCpf: d2,
      scheduledAt: dt('2026-06-16T14:30:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.SCHEDULED,
      reason: 'Consulta reumatologia',
    },
    {
      patientCpf: '77788899911',
      doctorCpf: d3,
      scheduledAt: dt('2026-06-18T08:00:00'),
      durationMinutes: 30,
      type: AppointmentType.TELEMEDICINE,
      status: AppointmentStatus.SCHEDULED,
      reason: 'Teleconsulta — dúvidas pós-alta',
    },
    {
      patientCpf: '55566677700',
      doctorCpf: d3,
      scheduledAt: dt('2026-06-20T10:30:00'),
      durationMinutes: 60,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.SCHEDULED,
      reason: 'Avaliação DPOC — espirometria',
    },
    {
      patientCpf: '22233344455',
      doctorCpf: d2,
      scheduledAt: dt('2026-06-25T15:00:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.SCHEDULED,
      reason: 'Consulta ginecológica',
    },
    {
      patientCpf: '88899900022',
      doctorCpf: d3,
      scheduledAt: dt('2026-07-03T09:00:00'),
      durationMinutes: 30,
      type: AppointmentType.RETURN,
      status: AppointmentStatus.SCHEDULED,
      reason: 'Retorno pediátrico — asma',
    },
    {
      patientCpf: '99900011144',
      doctorCpf: d1,
      scheduledAt: dt('2026-07-07T11:00:00'),
      durationMinutes: 45,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.SCHEDULED,
      reason: 'Acompanhamento nefrologista',
    },

    // ── Futuro: CONFIRMED ─────────────────────────────────────────────────────
    {
      patientCpf: '66677788833',
      doctorCpf: d1,
      scheduledAt: dt('2026-06-05T14:00:00'),
      durationMinutes: 30,
      type: AppointmentType.RETURN,
      status: AppointmentStatus.CONFIRMED,
      reason: 'Retorno asma — reagendamento',
      confirmedAt: dt('2026-06-02T10:00:00'),
    },
    {
      patientCpf: '33344455560',
      doctorCpf: d2,
      scheduledAt: dt('2026-06-06T09:30:00'),
      durationMinutes: 30,
      type: AppointmentType.REGULAR,
      status: AppointmentStatus.CONFIRMED,
      reason: 'Consulta clínica geral',
      confirmedAt: dt('2026-06-01T16:00:00'),
    },
    {
      patientCpf: '98765432100',
      doctorCpf: d2,
      scheduledAt: dt('2026-06-09T08:00:00'),
      durationMinutes: 30,
      type: AppointmentType.EMERGENCY,
      status: AppointmentStatus.CONFIRMED,
      reason: 'Urgência — reação alérgica',
      confirmedAt: dt('2026-06-02T08:30:00'),
    },
  ];
}

// ─── Suppliers ─────────────────────────────────────────────────────────────────
const SUPPLIER_DATA = [
  {
    name: 'Eurofarma Laboratórios S.A.',
    cnpj: '61190096000170',
    phone: '1133974600',
    email: 'farmacovigilancia@eurofarma.com.br',
    address: {
      street: 'Av. das Nações Unidas',
      number: '22.428',
      neighborhood: 'Jurubatuba',
      city: 'São Paulo',
      state: 'SP',
      zipCode: '04795100',
    },
  },
  {
    name: 'EMS S.A.',
    cnpj: '57507378000195',
    phone: '1940096200',
    email: 'sac@ems.com.br',
    address: {
      street: 'Rodovia Jornalista Francisco Aguirre Proença',
      number: 'Km 08',
      neighborhood: 'Jardim Pinhal',
      city: 'Hortolândia',
      state: 'SP',
      zipCode: '13186901',
    },
  },
  {
    name: 'Cristália Produtos Químicos Farmacêuticos Ltda.',
    cnpj: '44734671000151',
    phone: '1138561700',
    email: 'comercial@cristalia.com.br',
    address: {
      street: 'Rua Itapeva',
      number: '518',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
      zipCode: '01332000',
    },
  },
];

// ─── Medications (IDs explícitos = mesmos UUIDs já usados nas PrescriptionItems) ──
type MedicationSeed = {
  id: string;
  name: string;
  genericName: string;
  activeIngredient: string;
  concentration: string;
  pharmaceuticalForm: string;
  manufacturer: string;
  anvisa: string;
  isControlled: boolean;
  controlledClass: string | null;
  minStock: number;
  currentStock: number;
};

const MEDICATION_DATA: MedicationSeed[] = [
  {
    id: MED.ATORVASTATINA,
    name: 'Citalor 80mg',
    genericName: 'Atorvastatina Cálcica',
    activeIngredient: 'Atorvastatina',
    concentration: '80mg',
    pharmaceuticalForm: 'Comprimido revestido',
    manufacturer: 'Pfizer',
    anvisa: '1.0058.0157',
    isControlled: false,
    controlledClass: null,
    minStock: 200,
    currentStock: 480,
  },
  {
    id: MED.AAS,
    name: 'AAS 100mg',
    genericName: 'Ácido Acetilsalicílico',
    activeIngredient: 'Ácido Acetilsalicílico',
    concentration: '100mg',
    pharmaceuticalForm: 'Comprimido',
    manufacturer: 'Bayer',
    anvisa: '1.0023.0046',
    isControlled: false,
    controlledClass: null,
    minStock: 500,
    currentStock: 1200,
  },
  {
    id: MED.METOPROLOL,
    name: 'Seloken 25mg',
    genericName: 'Succinato de Metoprolol',
    activeIngredient: 'Metoprolol',
    concentration: '25mg',
    pharmaceuticalForm: 'Comprimido de liberação prolongada',
    manufacturer: 'AstraZeneca',
    anvisa: '1.0038.0212',
    isControlled: false,
    controlledClass: null,
    minStock: 300,
    currentStock: 720,
  },
  {
    id: MED.ENOXAPARINA,
    name: 'Clexane 80mg/0,8mL',
    genericName: 'Enoxaparina Sódica',
    activeIngredient: 'Enoxaparina',
    concentration: '80mg/0,8mL',
    pharmaceuticalForm: 'Solução injetável',
    manufacturer: 'Sanofi',
    anvisa: '1.0068.0089',
    isControlled: false,
    controlledClass: null,
    minStock: 50,
    currentStock: 160,
  },
  {
    id: MED.LOSARTANA,
    name: 'Cozaar 50mg',
    genericName: 'Losartana Potássica',
    activeIngredient: 'Losartana',
    concentration: '50mg',
    pharmaceuticalForm: 'Comprimido revestido',
    manufacturer: 'EMS S.A.',
    anvisa: '1.0028.0345',
    isControlled: false,
    controlledClass: null,
    minStock: 400,
    currentStock: 900,
  },
  {
    id: MED.FUROSEMIDA,
    name: 'Lasix 40mg',
    genericName: 'Furosemida',
    activeIngredient: 'Furosemida',
    concentration: '40mg',
    pharmaceuticalForm: 'Comprimido',
    manufacturer: 'Sanofi',
    anvisa: '1.0068.0012',
    isControlled: false,
    controlledClass: null,
    minStock: 300,
    currentStock: 780,
  },
  {
    id: MED.ESPIRONOLACTONA,
    name: 'Aldactone 25mg',
    genericName: 'Espironolactona',
    activeIngredient: 'Espironolactona',
    concentration: '25mg',
    pharmaceuticalForm: 'Comprimido',
    manufacturer: 'Pfizer',
    anvisa: '1.0058.0031',
    isControlled: false,
    controlledClass: null,
    minStock: 200,
    currentStock: 540,
  },
  {
    id: MED.SALBUTAMOL,
    name: 'Aerolin 2,5mg/2,5mL',
    genericName: 'Sulfato de Salbutamol',
    activeIngredient: 'Salbutamol',
    concentration: '2,5mg/2,5mL',
    pharmaceuticalForm: 'Solução para nebulização',
    manufacturer: 'GlaxoSmithKline',
    anvisa: '1.0041.0110',
    isControlled: false,
    controlledClass: null,
    minStock: 100,
    currentStock: 360,
  },
  {
    id: MED.CEFTRIAXONA,
    name: 'Rocefin 2g',
    genericName: 'Ceftriaxona Dissódica',
    activeIngredient: 'Ceftriaxona',
    concentration: '2g',
    pharmaceuticalForm: 'Pó liofilizado para solução injetável',
    manufacturer: 'Roche',
    anvisa: '1.0071.0067',
    isControlled: false,
    controlledClass: null,
    minStock: 80,
    currentStock: 240,
  },
  {
    id: MED.PARACETAMOL,
    name: 'Tylenol 750mg',
    genericName: 'Paracetamol',
    activeIngredient: 'Paracetamol',
    concentration: '750mg',
    pharmaceuticalForm: 'Comprimido',
    manufacturer: 'Janssen-Cilag',
    anvisa: '1.0054.0088',
    isControlled: false,
    controlledClass: null,
    minStock: 600,
    currentStock: 1800,
  },
  {
    id: MED.PREDNISOLONA,
    name: 'Predsim 20mg',
    genericName: 'Prednisolona',
    activeIngredient: 'Prednisolona',
    concentration: '20mg',
    pharmaceuticalForm: 'Comprimido',
    manufacturer: 'Cristália',
    anvisa: '1.0044.0201',
    isControlled: false,
    controlledClass: null,
    minStock: 150,
    currentStock: 420,
  },
  {
    id: MED.METFORMINA,
    name: 'Glifage 850mg',
    genericName: 'Cloridrato de Metformina',
    activeIngredient: 'Metformina',
    concentration: '850mg',
    pharmaceuticalForm: 'Comprimido revestido',
    manufacturer: 'Merck',
    anvisa: '1.0036.0178',
    isControlled: false,
    controlledClass: null,
    minStock: 500,
    currentStock: 1400,
  },
  {
    id: MED.HIDROXICLOROQUINA,
    name: 'Reuquinol 400mg',
    genericName: 'Sulfato de Hidroxicloroquina',
    activeIngredient: 'Hidroxicloroquina',
    concentration: '400mg',
    pharmaceuticalForm: 'Comprimido',
    manufacturer: 'Eurofarma',
    anvisa: '1.0190.0039',
    isControlled: false,
    controlledClass: null,
    minStock: 100,
    currentStock: 280,
  },
  {
    id: MED.OMEPRAZOL,
    name: 'Losec 20mg',
    genericName: 'Omeprazol',
    activeIngredient: 'Omeprazol',
    concentration: '20mg',
    pharmaceuticalForm: 'Cápsula gastrorresistente',
    manufacturer: 'AstraZeneca',
    anvisa: '1.0038.0066',
    isControlled: false,
    controlledClass: null,
    minStock: 400,
    currentStock: 1100,
  },
];

// ─── Medication Interactions ───────────────────────────────────────────────────
type InteractionSeed = {
  med1Id: string;
  med2Id: string;
  severity: InteractionSeverity;
  description: string;
};

const INTERACTION_DATA: InteractionSeed[] = [
  {
    med1Id: MED.AAS,
    med2Id: MED.ENOXAPARINA,
    severity: InteractionSeverity.SEVERE,
    description:
      'Risco significativamente aumentado de sangramento. O uso combinado exige monitorização rigorosa de sinais hemorrágicos, hemograma e coagulograma. Evitar procedimentos invasivos sem avaliação hematológica prévia.',
  },
  {
    med1Id: MED.METOPROLOL,
    med2Id: MED.SALBUTAMOL,
    severity: InteractionSeverity.MODERATE,
    description:
      'Antagonismo farmacológico: β-bloqueadores não-seletivos como o metoprolol podem atenuar o efeito broncodilatador do salbutamol. Em pacientes asmáticos ou com DPOC, essa combinação pode precipitar broncoespasmo. Monitorar função respiratória.',
  },
  {
    med1Id: MED.PREDNISOLONA,
    med2Id: MED.METFORMINA,
    severity: InteractionSeverity.MODERATE,
    description:
      'Corticosteroides elevam a glicemia por aumento da gliconeogênese hepática e resistência à insulina, podendo antagonizar o efeito da metformina. Monitorar glicemia capilar diariamente e ajustar antidiabético se necessário.',
  },
  {
    med1Id: MED.FUROSEMIDA,
    med2Id: MED.ESPIRONOLACTONA,
    severity: InteractionSeverity.MILD,
    description:
      'Combinação sinérgica frequentemente intencional na ICC, mas requer monitorização periódica de eletrólitos (K+, Na+) e função renal. Risco de hipocalemia (furosemida) parcialmente antagonizado pela espironolactona.',
  },
  {
    med1Id: MED.AAS,
    med2Id: MED.METOPROLOL,
    severity: InteractionSeverity.MILD,
    description:
      'AAS em doses anti-inflamatórias pode reduzir discretamente o efeito anti-hipertensivo dos β-bloqueadores. Em doses antiagregantes (≤100mg/dia), o impacto clínico é mínimo. Monitorar PA.',
  },
  {
    med1Id: MED.CEFTRIAXONA,
    med2Id: MED.FUROSEMIDA,
    severity: InteractionSeverity.MILD,
    description:
      'Uso concomitante pode aumentar o risco de nefrotoxicidade e neuropatia. Em pacientes com função renal limítrofe (como na IRC), monitorar creatinina e diurese a cada 24h.',
  },
  {
    med1Id: MED.PREDNISOLONA,
    med2Id: MED.AAS,
    severity: InteractionSeverity.MODERATE,
    description:
      'Aumento do risco de ulceração e sangramento gastrointestinal quando usados em conjunto. Associar proteção gástrica (omeprazol) obrigatória. Evitar AAS em doses anti-inflamatórias com corticoides.',
  },
  {
    med1Id: MED.OMEPRAZOL,
    med2Id: MED.METFORMINA,
    severity: InteractionSeverity.MILD,
    description:
      'Inibidores de bomba de prótons podem aumentar ligeiramente os níveis plasmáticos de metformina por inibição de transportadores renais. Clinicamente relevante apenas em insuficiência renal. Monitorar em pacientes com CKD.',
  },
];

// ─── Batches (por medicamento) ─────────────────────────────────────────────────
type BatchSeed = {
  medicationId: string;
  supplierName: string;
  batchNumber: string;
  quantity: number;
  remainingQuantity: number;
  manufacturingDate: Date;
  expirationDate: Date;
  purchasePrice: number;
  isBlocked: boolean;
  blockReason?: string;
};

const BATCH_DATA: BatchSeed[] = [
  // Atorvastatina
  {
    medicationId: MED.ATORVASTATINA,
    supplierName: 'Eurofarma Laboratórios S.A.',
    batchNumber: 'ATV-2024-001',
    quantity: 600,
    remainingQuantity: 480,
    manufacturingDate: d('2024-06-01'),
    expirationDate: d('2027-06-01'),
    purchasePrice: 1.45,
    isBlocked: false,
  },
  // AAS
  {
    medicationId: MED.AAS,
    supplierName: 'EMS S.A.',
    batchNumber: 'AAS-2024-012',
    quantity: 1500,
    remainingQuantity: 1200,
    manufacturingDate: d('2024-08-15'),
    expirationDate: d('2027-08-15'),
    purchasePrice: 0.28,
    isBlocked: false,
  },
  // Metoprolol
  {
    medicationId: MED.METOPROLOL,
    supplierName: 'EMS S.A.',
    batchNumber: 'MET-2024-007',
    quantity: 900,
    remainingQuantity: 720,
    manufacturingDate: d('2024-07-10'),
    expirationDate: d('2027-07-10'),
    purchasePrice: 0.87,
    isBlocked: false,
  },
  {
    medicationId: MED.METOPROLOL,
    supplierName: 'EMS S.A.',
    batchNumber: 'MET-2025-001',
    quantity: 500,
    remainingQuantity: 500,
    manufacturingDate: d('2025-01-20'),
    expirationDate: d('2028-01-20'),
    purchasePrice: 0.82,
    isBlocked: false,
  },
  // Enoxaparina
  {
    medicationId: MED.ENOXAPARINA,
    supplierName: 'Cristália Produtos Químicos Farmacêuticos Ltda.',
    batchNumber: 'ENO-2025-003',
    quantity: 200,
    remainingQuantity: 160,
    manufacturingDate: d('2025-02-01'),
    expirationDate: d('2027-02-01'),
    purchasePrice: 22.4,
    isBlocked: false,
  },
  // Losartana
  {
    medicationId: MED.LOSARTANA,
    supplierName: 'EMS S.A.',
    batchNumber: 'LOS-2024-019',
    quantity: 1100,
    remainingQuantity: 900,
    manufacturingDate: d('2024-09-05'),
    expirationDate: d('2027-09-05'),
    purchasePrice: 0.52,
    isBlocked: false,
  },
  // Furosemida
  {
    medicationId: MED.FUROSEMIDA,
    supplierName: 'Eurofarma Laboratórios S.A.',
    batchNumber: 'FUR-2024-031',
    quantity: 1000,
    remainingQuantity: 780,
    manufacturingDate: d('2024-05-20'),
    expirationDate: d('2027-05-20'),
    purchasePrice: 0.31,
    isBlocked: false,
  },
  // Espironolactona
  {
    medicationId: MED.ESPIRONOLACTONA,
    supplierName: 'Eurofarma Laboratórios S.A.',
    batchNumber: 'ESP-2024-008',
    quantity: 700,
    remainingQuantity: 540,
    manufacturingDate: d('2024-10-12'),
    expirationDate: d('2027-10-12'),
    purchasePrice: 0.63,
    isBlocked: false,
  },
  // Salbutamol
  {
    medicationId: MED.SALBUTAMOL,
    supplierName: 'Cristália Produtos Químicos Farmacêuticos Ltda.',
    batchNumber: 'SAL-2025-002',
    quantity: 480,
    remainingQuantity: 360,
    manufacturingDate: d('2025-01-10'),
    expirationDate: d('2027-01-10'),
    purchasePrice: 2.15,
    isBlocked: false,
  },
  // Ceftriaxona
  {
    medicationId: MED.CEFTRIAXONA,
    supplierName: 'Cristália Produtos Químicos Farmacêuticos Ltda.',
    batchNumber: 'CEF-2025-004',
    quantity: 300,
    remainingQuantity: 240,
    manufacturingDate: d('2025-03-01'),
    expirationDate: d('2028-03-01'),
    purchasePrice: 14.8,
    isBlocked: false,
  },
  {
    medicationId: MED.CEFTRIAXONA,
    supplierName: 'Cristália Produtos Químicos Farmacêuticos Ltda.',
    batchNumber: 'CEF-2023-011',
    quantity: 200,
    remainingQuantity: 8,
    manufacturingDate: d('2023-09-01'),
    expirationDate: d('2026-09-01'),
    purchasePrice: 13.5,
    isBlocked: true,
    blockReason: 'Lote próximo do vencimento — quarentena para descarte controlado',
  },
  // Paracetamol
  {
    medicationId: MED.PARACETAMOL,
    supplierName: 'EMS S.A.',
    batchNumber: 'PAR-2024-044',
    quantity: 2000,
    remainingQuantity: 1800,
    manufacturingDate: d('2024-11-01'),
    expirationDate: d('2027-11-01'),
    purchasePrice: 0.18,
    isBlocked: false,
  },
  // Prednisolona
  {
    medicationId: MED.PREDNISOLONA,
    supplierName: 'Cristália Produtos Químicos Farmacêuticos Ltda.',
    batchNumber: 'PRE-2024-016',
    quantity: 500,
    remainingQuantity: 420,
    manufacturingDate: d('2024-08-01'),
    expirationDate: d('2027-08-01'),
    purchasePrice: 0.94,
    isBlocked: false,
  },
  // Metformina
  {
    medicationId: MED.METFORMINA,
    supplierName: 'EMS S.A.',
    batchNumber: 'MET-850-2024-022',
    quantity: 1800,
    remainingQuantity: 1400,
    manufacturingDate: d('2024-06-15'),
    expirationDate: d('2027-06-15'),
    purchasePrice: 0.39,
    isBlocked: false,
  },
  // Hidroxicloroquina
  {
    medicationId: MED.HIDROXICLOROQUINA,
    supplierName: 'Eurofarma Laboratórios S.A.',
    batchNumber: 'HID-2024-005',
    quantity: 360,
    remainingQuantity: 280,
    manufacturingDate: d('2024-07-01'),
    expirationDate: d('2027-07-01'),
    purchasePrice: 3.82,
    isBlocked: false,
  },
  // Omeprazol
  {
    medicationId: MED.OMEPRAZOL,
    supplierName: 'EMS S.A.',
    batchNumber: 'OME-2024-033',
    quantity: 1400,
    remainingQuantity: 1100,
    manufacturingDate: d('2024-09-20'),
    expirationDate: d('2027-09-20'),
    purchasePrice: 0.44,
    isBlocked: false,
  },
];

// ─── Wards ─────────────────────────────────────────────────────────────────────
const WARD_DATA = [
  { name: 'UTI Adulto', type: WardType.ICU, floor: 3, building: 'Bloco A' },
  { name: 'Enfermaria Geral A', type: WardType.GENERAL, floor: 2, building: 'Bloco A' },
  { name: 'Enfermaria Geral B', type: WardType.GENERAL, floor: 2, building: 'Bloco B' },
  { name: 'Pediatria', type: WardType.PEDIATRIC, floor: 1, building: 'Bloco B' },
  { name: 'Maternidade', type: WardType.MATERNITY, floor: 1, building: 'Bloco C' },
  { name: 'Centro Cirúrgico', type: WardType.SURGICAL, floor: 4, building: 'Bloco A' },
];

// ─── Beds (por nome de ala) ────────────────────────────────────────────────────
const BED_DATA: Record<string, { number: string; type: BedType; status: BedStatus }[]> = {
  'UTI Adulto': [
    { number: 'UTI-01', type: BedType.ICU, status: BedStatus.OCCUPIED },
    { number: 'UTI-02', type: BedType.ICU, status: BedStatus.OCCUPIED },
    { number: 'UTI-03', type: BedType.ICU, status: BedStatus.AVAILABLE },
    { number: 'UTI-04', type: BedType.ICU, status: BedStatus.MAINTENANCE },
  ],
  'Enfermaria Geral A': [
    { number: 'GA-101', type: BedType.STANDARD, status: BedStatus.OCCUPIED },
    { number: 'GA-102', type: BedType.STANDARD, status: BedStatus.AVAILABLE },
    { number: 'GA-103', type: BedType.STANDARD, status: BedStatus.CLEANING },
    { number: 'GA-104', type: BedType.STANDARD, status: BedStatus.AVAILABLE },
  ],
  'Enfermaria Geral B': [
    { number: 'GB-201', type: BedType.STANDARD, status: BedStatus.OCCUPIED },
    { number: 'GB-202', type: BedType.STANDARD, status: BedStatus.RESERVED },
    { number: 'GB-203', type: BedType.STANDARD, status: BedStatus.AVAILABLE },
  ],
  Pediatria: [
    { number: 'PED-01', type: BedType.PEDIATRIC, status: BedStatus.OCCUPIED },
    { number: 'PED-02', type: BedType.PEDIATRIC, status: BedStatus.AVAILABLE },
  ],
  Maternidade: [
    { number: 'MAT-01', type: BedType.MATERNITY, status: BedStatus.AVAILABLE },
    { number: 'MAT-02', type: BedType.MATERNITY, status: BedStatus.AVAILABLE },
  ],
  'Centro Cirúrgico': [
    { number: 'CC-01', type: BedType.STANDARD, status: BedStatus.AVAILABLE },
    { number: 'CC-02', type: BedType.STANDARD, status: BedStatus.MAINTENANCE },
  ],
};

// ─── Hospitalizations ──────────────────────────────────────────────────────────
type HospSeed = {
  patientCpf: string;
  wardName: string;
  bedNumber: string;
  doctorCpf: string;
  admittedAt: Date;
  status: HospitalizationStatus;
  diagnosisAtAdmission: string;
  authorizedDays: number;
  dailyRate: number;
  dischargedAt?: Date;
  dischargedBy?: string;
  dischargeReason?: string;
  dischargeCondition?: string;
};

const HOSPITALIZATION_DATA: HospSeed[] = [
  // ── ACTIVE ────────────────────────────────────────────────────────────────
  {
    patientCpf: '11122233396',
    wardName: 'UTI Adulto',
    bedNumber: 'UTI-01',
    doctorCpf: '10193052055',
    admittedAt: dt('2026-05-28T08:30:00'),
    status: HospitalizationStatus.ACTIVE,
    diagnosisAtAdmission:
      'Infarto Agudo do Miocárdio anterior extenso — ICP primária realizada com sucesso. Monitorização contínua.',
    authorizedDays: 14,
    dailyRate: 1500,
  },
  {
    patientCpf: '55566677700',
    wardName: 'UTI Adulto',
    bedNumber: 'UTI-02',
    doctorCpf: '78912345655',
    admittedAt: dt('2026-05-30T14:00:00'),
    status: HospitalizationStatus.ACTIVE,
    diagnosisAtAdmission: 'Exacerbação grave de DPOC com insuficiência respiratória aguda hipoxêmica. VNI iniciada.',
    authorizedDays: 10,
    dailyRate: 1500,
  },
  {
    patientCpf: '98765432100',
    wardName: 'Enfermaria Geral A',
    bedNumber: 'GA-101',
    doctorCpf: '45678912355',
    admittedAt: dt('2026-06-01T10:15:00'),
    status: HospitalizationStatus.ACTIVE,
    diagnosisAtAdmission: 'Pneumonia bacteriana lobar direita — ATENÇÃO: ALÉRGICA A PENICILINA. Uso de ceftriaxona.',
    authorizedDays: 7,
    dailyRate: 850,
  },
  {
    // Carlos Eduardo — leito atual GB-201 (transferido de GA-103 após cirurgia)
    patientCpf: '77788899911',
    wardName: 'Enfermaria Geral B',
    bedNumber: 'GB-201',
    doctorCpf: '10193052055',
    admittedAt: dt('2026-06-03T07:00:00'),
    status: HospitalizationStatus.ACTIVE,
    diagnosisAtAdmission:
      'Apendicite aguda supurada — apendicectomia laparoscópica realizada. Pós-operatório imediato.',
    authorizedDays: 5,
    dailyRate: 850,
  },
  {
    patientCpf: '88899900022',
    wardName: 'Pediatria',
    bedNumber: 'PED-01',
    doctorCpf: '78912345655',
    admittedAt: dt('2026-06-02T16:45:00'),
    status: HospitalizationStatus.ACTIVE,
    diagnosisAtAdmission:
      'Crise asmática severa com broncoespasmo refratário a β2 agonista em domicílio. Corticoterapia sistêmica iniciada.',
    authorizedDays: 5,
    dailyRate: 700,
  },
  // ── DISCHARGED ────────────────────────────────────────────────────────────
  {
    patientCpf: '44455566878',
    wardName: 'Enfermaria Geral A',
    bedNumber: 'GA-102',
    doctorCpf: '45678912355',
    admittedAt: dt('2026-05-20T09:00:00'),
    status: HospitalizationStatus.DISCHARGED,
    diagnosisAtAdmission: 'Nefrite lúpica classe III — pulsoterapia com metilprednisolona e ciclofosfamida.',
    authorizedDays: 10,
    dailyRate: 850,
    dischargedAt: dt('2026-05-27T11:00:00'),
    dischargedBy: 'Dra. Camila Torres',
    dischargeReason: 'Remissão parcial após pulsoterapia. Manutenção ambulatorial com hidroxicloroquina.',
    dischargeCondition: 'Estável',
  },
  {
    patientCpf: '99900011144',
    wardName: 'Enfermaria Geral A',
    bedNumber: 'GA-104',
    doctorCpf: '10193052055',
    admittedAt: dt('2026-05-15T11:30:00'),
    status: HospitalizationStatus.DISCHARGED,
    diagnosisAtAdmission: 'Estado hiperosmolar hiperglicêmico não cetótico. Glicemia de admissão 780 mg/dL.',
    authorizedDays: 8,
    dailyRate: 850,
    dischargedAt: dt('2026-05-22T10:00:00'),
    dischargedBy: 'Dr. Rafael Mendes',
    dischargeReason: 'Controle glicêmico e equilíbrio eletrolítico restabelecidos.',
    dischargeCondition: 'Estável',
  },
];

// ─── Medical Entries ───────────────────────────────────────────────────────────
type EntrySeed = {
  patientCpf: string;
  doctorCpf: string;
  type: EntryType;
  content: string;
  cid10?: string;
  signedAt?: Date;
  signatureHash?: string;
};

const MEDICAL_ENTRY_DATA: EntrySeed[] = [
  // ── José Carlos (IAM) ────────────────────────────────────────────────────
  {
    patientCpf: '11122233396',
    doctorCpf: '10193052055',
    type: EntryType.ANAMNESIS,
    cid10: 'I21',
    content:
      'Paciente José Carlos Pereira, 65 anos, masculino. HDA: admitido com dor precordial intensa (10/10) de início há 3h, irradiando para MSE, acompanhada de diaforese e náuseas. HPP: DM2, HAS, DAC com stent em DA em 2020. Medicamentos em uso: Metformina 850mg, Losartana 50mg, AAS 100mg. ALERGIAS: AAS (Aspirina) — broncoespasmo (alerta ativo, verificar uso). ECG: supra de ST em V1-V4. Troponina inicial: 4,2 ng/mL. ICP primária realizada às 09h45: oclusão total de DA proximal, sucesso com stent farmacológico.',
    signedAt: dt('2026-05-28T11:00:00'),
    signatureHash: 'a3f8e2d1c4b7a9e0f2c5d8b1e4a7f0c3d6b9e2f5a8d1c4e7b0f3c6d9e2a5b8',
  },
  {
    patientCpf: '11122233396',
    doctorCpf: '10193052055',
    type: EntryType.CLINICAL_EVOLUTION,
    content:
      'D+3 — Paciente hemodinamicamente estável. FC 72bpm, PA 128/78mmHg, SpO2 98% em ar ambiente, afebril. Troponina em curva descendente (0,8 ng/mL). Sem novos episódios de dor torácica. Iniciada deambulação precoce. Ecocardiograma: FE 48%, hipocinesia anterior. Ajustado Metoprolol 25mg 2x/dia. Orientado sobre importância da adesão medicamentosa.',
    signedAt: dt('2026-05-31T09:30:00'),
    signatureHash: 'b4g9f3e2d5c8b1a4f7e0d3c6b9a2f5e8d1b4c7a0f3e6d9b2c5e8a1f4d7b0c3',
  },
  {
    patientCpf: '11122233396',
    doctorCpf: '10193052055',
    type: EntryType.CLINICAL_EVOLUTION,
    content:
      'D+6 — Evolução favorável. Paciente refere leve dispneia aos grandes esforços, sem angina em repouso. Ausculta cardíaca: bulhas normofonéticas, sem sopros. Ausculta pulmonar: MV presente bilateralmente, sem adventícios. Membros inferiores sem edema. Liberado para deambulação no corredor. Previsto retorno ambulatorial em 15 dias para reavaliação e ajuste de estatina.',
  },

  // ── Roberto Alves (DPOC+ICC) ─────────────────────────────────────────────
  {
    patientCpf: '55566677700',
    doctorCpf: '78912345655',
    type: EntryType.ANAMNESIS,
    cid10: 'J44',
    content:
      'Paciente Roberto Alves Mendes, 70 anos, masculino. HDA: dispneia progressiva há 5 dias, tosse produtiva com expectoração amarelo-esverdeada, febre (38,4°C). Piora de edema de MMII. HPP: DPOC Gold IV (tabagista 40 anos, cessou 2018), ICC CF III, FA crônica anticoagulada. Medicamentos: Furosemida 40mg, Espironolactona 25mg, Varfarina, Brometo de ipratrópio. Sem alergias conhecidas. Gasometria: pH 7,32, pCO2 58mmHg, pO2 54mmHg — hipercapnia com hipoxemia. Iniciada VNI (BILEVEL: IPAP 14, EPAP 6, FiO2 40%).',
    signedAt: dt('2026-05-30T15:00:00'),
    signatureHash: 'c5h0g4f3e6d9c2b5a8g1f4e7d0c3b6a9f2e5d8c1b4a7f0e3d6c9b2a5f8e1d4',
  },
  {
    patientCpf: '55566677700',
    doctorCpf: '78912345655',
    type: EntryType.CLINICAL_EVOLUTION,
    content:
      'D+4 — Melhora progressiva com VNI. SpO2 94% com O2 2L/min por cateter nasal (desmame iniciado). FC 88bpm, PA 118/72mmHg, afebril. Diminuição de edema de MMII (2+ → 1+). Expectoração mais clara. BNP repetido: 820 pg/mL (admissão: 1840). Furosemida EV mantida, avaliar retorno para via oral amanhã. RX tórax: discreta melhora dos infiltrados bilaterais.',
  },

  // ── Maria das Graças (Pneumonia) ─────────────────────────────────────────
  {
    patientCpf: '98765432100',
    doctorCpf: '45678912355',
    type: EntryType.ANAMNESIS,
    cid10: 'J18',
    content:
      '⚠️ ATENÇÃO — ALÉRGICA A PENICILINA (urticária e angioedema) E DIPIRONA (hipotensão). Paciente Maria das Graças Oliveira, 51 anos, feminina. HDA: febre (39,2°C), tosse produtiva com expectoração purulenta há 4 dias, dispneia progressiva, dor pleurítica em base direita. Sem comorbidades conhecidas. RX tórax: consolidação lobar em base direita. PCR: 18,4 mg/dL. Leucocitose 18.200/mm³ com 87% neutrófilos. ANTIBIOTICOTERAPIA: ceftriaxona 2g EV 1x/dia (ajustada por alergia a penicilina). Analgesia: paracetamol 750mg 6/6h.',
    signedAt: dt('2026-06-01T11:30:00'),
    signatureHash: 'd6i1h5g4f7e0d3c6b9h2g5f8e1d4c7b0a3g6f9e2d5c8b1a4g7f0e3d6c9b2a5',
  },
  {
    patientCpf: '98765432100',
    doctorCpf: '45678912355',
    type: EntryType.CLINICAL_EVOLUTION,
    content:
      'D+2 — Afebril há 24h (T 37,1°C). SpO2 97% em ar ambiente. FC 82bpm, PA 122/74mmHg. Tosse em diminuição, expectoração mais fluida e clara. Ausculta: crepitações finas em base direita, em resolução. PCR: 9,2 mg/dL (queda de 50%). Mantida ceftriaxona — completar 7 dias. Se mantiver melhora, avaliar alta em 48-72h com antibioticoterapia oral (azitromicina).',
  },

  // ── Carlos Eduardo (Apendicite/Pós-op) ───────────────────────────────────
  {
    patientCpf: '77788899911',
    doctorCpf: '10193052055',
    type: EntryType.ANAMNESIS,
    cid10: 'K37',
    content:
      'Paciente Carlos Eduardo Santos, 40 anos, masculino. Admitido às 07h com dor em FID há 12h, febre 38,8°C, náuseas e vômitos. Blumberg positivo. TC abdome: apendicite aguda supurada com líquido livre em FID. Submetido a apendicectomia laparoscópica às 09h30 sem intercorrências. Peça enviada para anatomopatológico. ALERGIAS: Sulfonamidas (S-J) — ALERTA ATIVO. Sem uso de sulfas. Pós-operatório imediato em observação.',
    signedAt: dt('2026-06-03T13:00:00'),
    signatureHash: 'e7j2i6h5g8f1e4d7c0j3i6h9g2f5e8d1c4b7a0j3i6h9g2f5e8d1c4b7a0f3e6',
  },
  {
    patientCpf: '77788899911',
    doctorCpf: '10193052055',
    type: EntryType.PROCEDURE,
    content:
      'Apendicectomia laparoscópica — Duração: 45 minutos. Anestesia geral balanceada. Três portais: umbilical (10mm), FID (5mm), hipogástrico (5mm). Apêndice com aspecto supurado, sem perfuração. Lavagem com SF 0,9% aquecido. Hemostasia adequada. Transferido para Enfermaria Geral B (GB-201) em pós-operatório imediato estável.',
  },

  // ── Juliana Souza (Asma, menor de idade) ─────────────────────────────────
  {
    patientCpf: '88899900022',
    doctorCpf: '78912345655',
    type: EntryType.ANAMNESIS,
    cid10: 'J45',
    content:
      'Paciente Juliana Souza Ferreira, 18 anos (menor), feminina. Responsável: Marcos Antonio Ferreira (pai). HDA: crise asmática há 6h com broncoespasmo refratário ao uso de 4 doses de salbutamol domiciliar. FR 32ipm, SpO2 88% em ar ambiente, sibilância difusa. HPP: asma brônquica desde os 2 anos, 2 internações anteriores. Sem alergias medicamentosas documentadas. Conduta: O2 por máscara (35%), salbutamol inalatório 4/4h, prednisolona 1mg/kg/dia EV, observação contínua.',
    signedAt: dt('2026-06-02T18:00:00'),
    signatureHash: 'f8k3j7i6h9g2f5e8d1k4j7i0h3g6f9e2d5c8b1k4j7i0h3g6f9e2d5c8b1a4g7',
  },
  {
    patientCpf: '88899900022',
    doctorCpf: '78912345655',
    type: EntryType.CLINICAL_EVOLUTION,
    content:
      'D+1 — Melhora clínica significativa. SpO2 96% em ar ambiente. FR 18ipm. Sibilância residual leve à ausculta. Paciente mais confortável, comunicativa. Desmame de O2 iniciado. Mantido salbutamol inalatório 6/6h. Mãe/pai presente e orientados sobre plano de ação para asma, uso correto do inalador e sinais de alerta. Prevista alta em 24-48h se manter melhora.',
  },

  // ── Ana Paula (LES — Internação encerrada) ────────────────────────────────
  {
    patientCpf: '44455566878',
    doctorCpf: '45678912355',
    type: EntryType.ANAMNESIS,
    cid10: 'M32',
    content:
      'Paciente Ana Paula Rodrigues, 35 anos, feminina. HDA: edema de MMII progressivo há 10 dias, proteinúria maciça, PA 158/98mmHg, urina espumosa. Biópsia renal prévia (2024): nefrite lúpica classe III. ALERGIAS: Látex (anafilaxia — EpiPen prescrito) e Ibuprofeno. Anti-dsDNA: 1:640 (elevado). C3/C4 consumidos. Conduta: pulsoterapia com metilprednisolona 1g/dia por 3 dias, seguida de ciclofosfamida endovenosa.',
    signedAt: dt('2026-05-20T10:30:00'),
    signatureHash: 'g9l4k8j7i0h3g6f9e2l5k8j1i4h7g0f3e6d9l5k8j1i4h7g0f3e6d9c2b5l8k1',
  },
  {
    patientCpf: '44455566878',
    doctorCpf: '45678912355',
    type: EntryType.PHYSICAL_EXAM,
    content:
      'Exame físico de admissão — PA: 158/98mmHg, FC: 92bpm, FR: 18ipm, T: 37,3°C, SpO2: 97%. Geral: lúcida, orientada, eupneica em repouso, anictérica. Pele: eritema malar discreto (asa de borboleta). Mucosas: levemente descoradas. Cardiovascular: bulhas normofonéticas, sem sopros, sem turgência jugular. Pulmonar: MV presente, sem adventícios. Abdome: flácido, indolor, sem visceromegalias. MMII: edema 3+ bilateral (fóvea até joelhos). Urina: espumosa, cor escura.',
    signedAt: dt('2026-05-20T11:00:00'),
    signatureHash: 'h0m5l9k8j1i4h7g0m6l9k2j5i8h1g4f7m6l9k2j5i8h1g4f7e0d3m6l9k2j5i8',
  },

  // ── Antônio Francisco (Estado hiperosmolar — Internação encerrada) ─────────
  {
    patientCpf: '99900011144',
    doctorCpf: '10193052055',
    type: EntryType.ANAMNESIS,
    cid10: 'E11',
    content:
      'Paciente Antônio Francisco Lima, 78 anos, masculino. HDA: confusão mental progressiva há 2 dias, poliúria e polidipsia intensas. Familiar refere abandono da dieta e medicamentos há 1 semana. Glicemia capilar na admissão: 780 mg/dL. ALERGIAS: Contraste iodado (anafilactoide) e Metformina (GI). HPP: DM2 (desde 2000), HAS, IRC est.3. Medicamentos: Glibenclamida, Losartana, AAS. Exames: Osmolaridade 345 mOsm/kg, Creatinina 2,1 mg/dL (basal 1,6), K+ 3,2 mEq/L. Conduta: hidratação venosa vigorosa com SF 0,9%, insulinoterapia EV em bomba, reposição de K+.',
    signedAt: dt('2026-05-15T13:00:00'),
    signatureHash: 'i1n6m0l9k2j5i8h1n7m0l3k6j9i2h5g8n7m0l3k6j9i2h5g8f1e4n7m0l3k6j9',
  },
];

// ─── Medical Entry Amendments ──────────────────────────────────────────────────
type AmendmentSeed = {
  patientCpf: string;
  entryIndex: number;
  doctorCpf: string;
  content: string;
};

const AMENDMENT_DATA: AmendmentSeed[] = [
  {
    // Emenda na anamnese de Maria das Graças (entrada índice 0 do paciente)
    patientCpf: '98765432100',
    entryIndex: 0,
    doctorCpf: '45678912355',
    content:
      'RETIFICAÇÃO (2026-06-01 14:30): Durante revisão do prontuário com o familiar, confirmado que paciente TAMBÉM apresenta reação adversa à Dipirona (hipotensão e náuseas) — informação já registrada na lista de alergias mas omitida na anamnese inicial. Alerta reforçado. Toda a equipe notificada.',
  },
];

// ─── Prescriptions ─────────────────────────────────────────────────────────────
type PrescriptionSeed = {
  patientCpf: string;
  doctorCpf: string;
  cid10: string;
  isControlled: boolean;
  validUntil?: Date;
  notes?: string;
  items: {
    medicationId: string;
    dosage: string;
    frequency: string;
    duration?: string;
    instructions?: string;
    quantity: number;
  }[];
};

const PRESCRIPTION_DATA: PrescriptionSeed[] = [
  // José Carlos — IAM pós-ICP
  {
    patientCpf: '11122233396',
    doctorCpf: '10193052055',
    cid10: 'I21',
    isControlled: false,
    notes: 'Terapia antiagregante dupla obrigatória por 12 meses. Não suspender sem orientação cardiológica.',
    items: [
      {
        medicationId: MED.ATORVASTATINA,
        dosage: '80mg',
        frequency: '1x/dia',
        duration: '12 meses',
        instructions: 'À noite, com ou sem alimentos',
        quantity: 360,
      },
      {
        medicationId: MED.METOPROLOL,
        dosage: '25mg',
        frequency: '2x/dia',
        duration: '6 meses',
        instructions: 'Com alimentos',
        quantity: 360,
      },
      {
        medicationId: MED.LOSARTANA,
        dosage: '50mg',
        frequency: '1x/dia',
        duration: '6 meses',
        instructions: 'Pela manhã',
        quantity: 180,
      },
      {
        medicationId: MED.ENOXAPARINA,
        dosage: '80mg',
        frequency: '12/12 horas',
        duration: '5 dias',
        instructions: 'SC — rodar locais de aplicação',
        quantity: 10,
      },
      {
        medicationId: MED.OMEPRAZOL,
        dosage: '40mg',
        frequency: '1x/dia',
        duration: '30 dias',
        instructions: 'Em jejum, 30 min antes do café',
        quantity: 30,
      },
    ],
  },
  // Roberto Alves — DPOC exacerbado + ICC
  {
    patientCpf: '55566677700',
    doctorCpf: '78912345655',
    cid10: 'J44',
    isControlled: false,
    notes: 'Monitorar creatinina e eletrólitos a cada 48h. Pesar diariamente — comunicar ganho > 1kg/dia.',
    items: [
      {
        medicationId: MED.SALBUTAMOL,
        dosage: '2,5mg',
        frequency: '4/4 horas',
        duration: '7 dias',
        instructions: 'Nebulização — reduzir para 6/6h se melhora',
        quantity: 42,
      },
      {
        medicationId: MED.FUROSEMIDA,
        dosage: '40mg',
        frequency: '2x/dia',
        duration: '5 dias',
        instructions: 'EV — mudar para VO com melhora',
        quantity: 10,
      },
      {
        medicationId: MED.ESPIRONOLACTONA,
        dosage: '25mg',
        frequency: '1x/dia',
        duration: '30 dias',
        instructions: 'Com alimentos',
        quantity: 30,
      },
      {
        medicationId: MED.PREDNISOLONA,
        dosage: '40mg',
        frequency: '1x/dia',
        duration: '5 dias',
        instructions: 'Pela manhã, com alimentos',
        quantity: 5,
      },
    ],
  },
  // Maria das Graças — Pneumonia (sem penicilinas, sem dipirona)
  {
    patientCpf: '98765432100',
    doctorCpf: '45678912355',
    cid10: 'J18',
    isControlled: false,
    notes: '⚠️ ALÉRGICA A PENICILINA e DIPIRONA. Analgesia somente com paracetamol.',
    items: [
      {
        medicationId: MED.CEFTRIAXONA,
        dosage: '2g',
        frequency: '1x/dia',
        duration: '7 dias',
        instructions: 'EV — infundir em 30 minutos',
        quantity: 7,
      },
      {
        medicationId: MED.PARACETAMOL,
        dosage: '750mg',
        frequency: '6/6 horas',
        duration: '5 dias',
        instructions: 'VO — somente se febre > 37,8°C ou dor',
        quantity: 20,
      },
    ],
  },
  // Juliana Souza — Crise asmática
  {
    patientCpf: '88899900022',
    doctorCpf: '78912345655',
    cid10: 'J45',
    isControlled: false,
    notes: 'Paciente menor de idade. Reavaliação clínica a cada 4 horas. Desmame de O2 conforme SpO2.',
    items: [
      {
        medicationId: MED.PREDNISOLONA,
        dosage: '18mg',
        frequency: '1x/dia',
        duration: '5 dias',
        instructions: 'EV — 1mg/kg/dia (peso 18kg), pela manhã',
        quantity: 5,
      },
      {
        medicationId: MED.SALBUTAMOL,
        dosage: '2,5mg',
        frequency: '4/4 horas',
        duration: '3 dias',
        instructions: 'Nebulização — reduzir para 6/6h se melhora',
        quantity: 18,
      },
    ],
  },
  // Ana Paula — Nefrite Lúpica (já com alta, mas prescrição de alta)
  {
    patientCpf: '44455566878',
    doctorCpf: '45678912355',
    cid10: 'M32',
    isControlled: false,
    validUntil: d('2026-08-27'),
    notes: 'Prescrição de alta. ⚠️ LÁTEX e IBUPROFENO. Retorno em 30 dias com nefrologista.',
    items: [
      {
        medicationId: MED.HIDROXICLOROQUINA,
        dosage: '400mg',
        frequency: '1x/dia',
        duration: '3 meses',
        instructions: 'Com alimentos — proteger da luz solar',
        quantity: 90,
      },
      {
        medicationId: MED.PREDNISOLONA,
        dosage: '20mg',
        frequency: '1x/dia',
        duration: '30 dias',
        instructions: 'Pela manhã — não interromper abruptamente',
        quantity: 30,
      },
      {
        medicationId: MED.OMEPRAZOL,
        dosage: '20mg',
        frequency: '1x/dia',
        duration: '30 dias',
        instructions: 'Em jejum',
        quantity: 30,
      },
    ],
  },
];

// ─── Exam Types ────────────────────────────────────────────────────────────────
type ExamTypeSeed = {
  id: string;
  name: string;
  code: string;
  category: ExamCategory;
  maxReportDays: number;
  referenceValues: Record<string, any> | null;
  isActive: boolean;
};

const EXAM_TYPE_DATA: ExamTypeSeed[] = [
  {
    id: EXAM_TYPE.HEMOGRAMA,
    name: 'Hemograma Completo',
    code: 'HEM-COMP',
    category: ExamCategory.LABORATORY,
    maxReportDays: 1,
    referenceValues: {
      eritrocitos:  { min: 4.0,    max: 5.5,    unit: '10⁶/µL' },
      hemoglobina:  { min: 12.0,   max: 17.5,   unit: 'g/dL' },
      hematocrito:  { min: 36,     max: 52,     unit: '%' },
      leucocitos:   { min: 4000,   max: 11000,  unit: '/µL' },
      plaquetas:    { min: 150000, max: 400000, unit: '/µL' },
    },
    isActive: true,
  },
  {
    id: EXAM_TYPE.GLICEMIA,
    name: 'Glicemia em Jejum',
    code: 'GLI-JEJ',
    category: ExamCategory.LABORATORY,
    maxReportDays: 1,
    referenceValues: { glicemia: { min: 70, max: 99, unit: 'mg/dL', criticalHigh: 500 } },
    isActive: true,
  },
  {
    id: EXAM_TYPE.CREATININA,
    name: 'Creatinina e Ureia Sérica',
    code: 'CRE-URE',
    category: ExamCategory.LABORATORY,
    maxReportDays: 1,
    referenceValues: {
      creatinina: { min: 0.6, max: 1.2, unit: 'mg/dL', criticalHigh: 10.0 },
      ureia:      { min: 10,  max: 50,  unit: 'mg/dL' },
    },
    isActive: true,
  },
  {
    id: EXAM_TYPE.PCR_QNT,
    name: 'PCR Quantitativa',
    code: 'PCR-QNT',
    category: ExamCategory.LABORATORY,
    maxReportDays: 1,
    referenceValues: { pcr: { min: 0, max: 0.5, unit: 'mg/dL', criticalHigh: 30.0 } },
    isActive: true,
  },
  {
    id: EXAM_TYPE.GASOMETRIA,
    name: 'Gasometria Arterial',
    code: 'GAS-ART',
    category: ExamCategory.LABORATORY,
    maxReportDays: 1,
    referenceValues: {
      pH:   { min: 7.35, max: 7.45, unit: '' },
      pCO2: { min: 35,   max: 45,   unit: 'mmHg', criticalHigh: 70, criticalLow: 20 },
      pO2:  { min: 80,   max: 100,  unit: 'mmHg', criticalLow: 40 },
      HCO3: { min: 22,   max: 26,   unit: 'mEq/L' },
      SatO2:{ min: 95,   max: 100,  unit: '%', criticalLow: 80 },
    },
    isActive: true,
  },
  {
    id: EXAM_TYPE.RX_TORAX,
    name: 'Radiografia de Tórax',
    code: 'RX-TORAX',
    category: ExamCategory.IMAGING,
    maxReportDays: 1,
    referenceValues: null,
    isActive: true,
  },
  {
    id: EXAM_TYPE.TC_ABDOME,
    name: 'Tomografia de Abdome com Contraste',
    code: 'TC-ABDOME',
    category: ExamCategory.IMAGING,
    maxReportDays: 2,
    referenceValues: null,
    isActive: true,
  },
  {
    id: EXAM_TYPE.ECOCARDIOGRAMA,
    name: 'Ecocardiograma Transtorácico',
    code: 'ECO-CARD',
    category: ExamCategory.CARDIOLOGY,
    maxReportDays: 2,
    referenceValues: {
      fracaoEjecao:      { min: 55, max: 75, unit: '%', criticalLow: 35 },
      volumeDiastolico:  { min: 56, max: 104, unit: 'mL' },
      volumeSistolico:   { min: 19, max: 49,  unit: 'mL' },
    },
    isActive: true,
  },
  {
    id: EXAM_TYPE.ECG,
    name: 'Eletrocardiograma 12 derivações',
    code: 'ECG-12D',
    category: ExamCategory.CARDIOLOGY,
    maxReportDays: 1,
    referenceValues: {
      FC:        { min: 60, max: 100, unit: 'bpm' },
      PRms:      { min: 120, max: 200, unit: 'ms' },
      QRSms:     { min: 60,  max: 100, unit: 'ms' },
      QTcms:     { min: 350, max: 450, unit: 'ms' },
    },
    isActive: true,
  },
  {
    id: EXAM_TYPE.ANAT_PAT,
    name: 'Exame Anatomopatológico',
    code: 'ANAT-PAT',
    category: ExamCategory.PATHOLOGY,
    maxReportDays: 7,
    referenceValues: null,
    isActive: true,
  },
  {
    id: EXAM_TYPE.BNP,
    name: 'BNP / NT-proBNP',
    code: 'BNP-NTRP',
    category: ExamCategory.LABORATORY,
    maxReportDays: 1,
    referenceValues: { bnp: { min: 0, max: 100, unit: 'pg/mL', criticalHigh: 1000 } },
    isActive: true,
  },
  {
    id: EXAM_TYPE.ESPIROMETRIA,
    name: 'Espirometria com Broncodilatador',
    code: 'ESPIRO-BD',
    category: ExamCategory.OTHER,
    maxReportDays: 2,
    referenceValues: {
      CVF:     { min: 80, max: 120, unit: '% previsto' },
      VEF1:    { min: 80, max: 120, unit: '% previsto' },
      VEF1CVF: { min: 70, max: 100, unit: '%' },
    },
    isActive: true,
  },
];

// ─── Exam Orders ───────────────────────────────────────────────────────────────
type ExamOrderSeed = {
  patientCpf: string;
  doctorCpf: string;
  examTypeId: string;
  priority: ExamPriority;
  status: ExamOrderStatus;
  clinicalInfo: string | null;
  deadline: Date | null;
};

const EXAM_ORDER_DATA: ExamOrderSeed[] = [
  // ── José Carlos (IAM) ────────────────────────────────────────────────────
  {
    patientCpf: '11122233396',
    doctorCpf: '10193052055',
    examTypeId: EXAM_TYPE.ECG,
    priority: ExamPriority.URGENT,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'IAM anterior extenso pós-ICP. Verificar persistência de supra de ST e arritmias.',
    deadline: dt('2026-05-28T10:00:00'),
  },
  {
    patientCpf: '11122233396',
    doctorCpf: '10193052055',
    examTypeId: EXAM_TYPE.ECOCARDIOGRAMA,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Avaliar FE e extensão de área isquêmica pós-ICP primária em DA.',
    deadline: dt('2026-05-30T18:00:00'),
  },
  {
    patientCpf: '11122233396',
    doctorCpf: '10193052055',
    examTypeId: EXAM_TYPE.HEMOGRAMA,
    priority: ExamPriority.URGENT,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Monitoramento pós-procedimento. Verificar sangramento oculto (uso de enoxaparina).',
    deadline: dt('2026-05-28T12:00:00'),
  },
  // ── Roberto Alves (DPOC + ICC) ───────────────────────────────────────────
  {
    patientCpf: '55566677700',
    doctorCpf: '78912345655',
    examTypeId: EXAM_TYPE.GASOMETRIA,
    priority: ExamPriority.CRITICAL,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Insuficiência respiratória aguda hipoxêmica + hipercapnia. Paciente em VNI (BILEVEL).',
    deadline: dt('2026-05-30T15:30:00'),
  },
  {
    patientCpf: '55566677700',
    doctorCpf: '78912345655',
    examTypeId: EXAM_TYPE.BNP,
    priority: ExamPriority.URGENT,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Piora de edema de MMII e dispneia — avaliar componente de ICC descompensada.',
    deadline: dt('2026-05-30T18:00:00'),
  },
  {
    patientCpf: '55566677700',
    doctorCpf: '78912345655',
    examTypeId: EXAM_TYPE.RX_TORAX,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.IN_PROGRESS,
    clinicalInfo: 'Controle diário de infiltrados pulmonares. Verificar evolução de congestão.',
    deadline: null,
  },
  // ── Maria das Graças (Pneumonia) ─────────────────────────────────────────
  {
    patientCpf: '98765432100',
    doctorCpf: '45678912355',
    examTypeId: EXAM_TYPE.HEMOGRAMA,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Pneumonia lobar direita — avaliar leucocitose e desvio à esquerda.',
    deadline: dt('2026-06-01T14:00:00'),
  },
  {
    patientCpf: '98765432100',
    doctorCpf: '45678912355',
    examTypeId: EXAM_TYPE.PCR_QNT,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Marcador de resposta inflamatória — controle de resposta à ceftriaxona.',
    deadline: dt('2026-06-01T14:00:00'),
  },
  {
    patientCpf: '98765432100',
    doctorCpf: '45678912355',
    examTypeId: EXAM_TYPE.RX_TORAX,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Controle de consolidação lobar — D+2 de antibioticoterapia.',
    deadline: dt('2026-06-03T12:00:00'),
  },
  // ── Carlos Eduardo (Apendicite pós-op) ───────────────────────────────────
  {
    patientCpf: '77788899911',
    doctorCpf: '10193052055',
    examTypeId: EXAM_TYPE.HEMOGRAMA,
    priority: ExamPriority.URGENT,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Pré-operatório urgência — apendicite aguda supurada confirmada em TC.',
    deadline: dt('2026-06-03T08:30:00'),
  },
  {
    patientCpf: '77788899911',
    doctorCpf: '10193052055',
    examTypeId: EXAM_TYPE.TC_ABDOME,
    priority: ExamPriority.URGENT,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Dor em FID + peritonismo — suspeita de apendicite. Contraste EV. ⚠️ ALERGIAS: Sulfonamidas (sem contraste iodado suspeito).',
    deadline: dt('2026-06-03T08:00:00'),
  },
  {
    patientCpf: '77788899911',
    doctorCpf: '10193052055',
    examTypeId: EXAM_TYPE.ANAT_PAT,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.IN_PROGRESS,
    clinicalInfo: 'Peça cirúrgica: apêndice com aspecto supurado. Aguardando laudo anatomopatológico.',
    deadline: dt('2026-06-10T18:00:00'),
  },
  // ── Juliana Souza (Asma) ─────────────────────────────────────────────────
  {
    patientCpf: '88899900022',
    doctorCpf: '78912345655',
    examTypeId: EXAM_TYPE.HEMOGRAMA,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Crise asmática — afastar processo infeccioso concomitante.',
    deadline: dt('2026-06-02T20:00:00'),
  },
  {
    patientCpf: '88899900022',
    doctorCpf: '78912345655',
    examTypeId: EXAM_TYPE.ESPIROMETRIA,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.PENDING,
    clinicalInfo: 'Realizar após alta — classificação de gravidade da asma e resposta ao broncodilatador.',
    deadline: dt('2026-06-20T12:00:00'),
  },
  // ── Ana Paula (LES — internação encerrada) ────────────────────────────────
  {
    patientCpf: '44455566878',
    doctorCpf: '45678912355',
    examTypeId: EXAM_TYPE.CREATININA,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Nefrite lúpica classe III — monitorar função renal durante pulsoterapia.',
    deadline: dt('2026-05-21T14:00:00'),
  },
  // ── Antônio Francisco (Estado hiperosmolar — internação encerrada) ─────────
  {
    patientCpf: '99900011144',
    doctorCpf: '10193052055',
    examTypeId: EXAM_TYPE.GLICEMIA,
    priority: ExamPriority.URGENT,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'Estado hiperosmolar hiperglicêmico — controle glicêmico a cada 2h. Glicemia admissão 780 mg/dL.',
    deadline: dt('2026-05-15T14:00:00'),
  },
  {
    patientCpf: '99900011144',
    doctorCpf: '10193052055',
    examTypeId: EXAM_TYPE.CREATININA,
    priority: ExamPriority.URGENT,
    status: ExamOrderStatus.COMPLETED,
    clinicalInfo: 'IRC estágio 3 basal — avaliar lesão renal aguda por hiperosmolaridade. Creatinina basal 1,6 mg/dL.',
    deadline: dt('2026-05-15T14:00:00'),
  },
];

// ─── Exam Results ──────────────────────────────────────────────────────────────
type ExamResultSeed = {
  patientCpf: string;
  examTypeId: string;
  validatedByDoctorCpf: string;
  result: Record<string, any>;
  isCritical: boolean;
  criticalNotifiedAt: Date | null;
  validatedAt: Date;
};

const EXAM_RESULT_DATA: ExamResultSeed[] = [
  // José Carlos — ECG
  {
    patientCpf: '11122233396',
    examTypeId: EXAM_TYPE.ECG,
    validatedByDoctorCpf: '10193052055',
    result: {
      ritmo: 'Sinusal regular',
      FC: '72 bpm',
      PR: '160 ms',
      QRS: '88 ms',
      QTc: '410 ms',
      eixo: '+45°',
      supraDesnivelamento: 'Ausente — resolução completa do supra de ST em V1-V4',
      ondaQ: 'Presença de ondas Q em V1-V3 (sequela isquêmica)',
      conclusao: 'Ritmo sinusal. Sem alterações isquêmicas agudas. Sequela de IAM anterior.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-05-28T10:45:00'),
  },
  // José Carlos — Ecocardiograma
  {
    patientCpf: '11122233396',
    examTypeId: EXAM_TYPE.ECOCARDIOGRAMA,
    validatedByDoctorCpf: '10193052055',
    result: {
      fracaoEjecao: '48%',
      volumeDiastolico: '112 mL',
      volumeSistolico: '58 mL',
      septo: '10 mm',
      paredePost: '9 mm',
      valvas: 'Normais — sem insuficiência significativa',
      pericardio: 'Sem derrame',
      movimentacao: 'Hipocinesia anterior e anterosseptal (território de DA) — compatível com IAM recente',
      pressaoPulmonar: '28 mmHg (limite superior da normalidade)',
      conclusao: 'Disfunção sistólica leve a moderada (FE 48%). Hipocinesia anterior extenso — sequela de IAM em DA.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-05-31T11:00:00'),
  },
  // José Carlos — Hemograma
  {
    patientCpf: '11122233396',
    examTypeId: EXAM_TYPE.HEMOGRAMA,
    validatedByDoctorCpf: '10193052055',
    result: {
      eritrocitos: '4,8 × 10⁶/µL',
      hemoglobina: '13,2 g/dL',
      hematocrito: '39%',
      VCM: '81 fL',
      HCM: '27 pg',
      leucocitos: '11.200/µL',
      neutrofilos: '78%',
      linfocitos: '15%',
      plaquetas: '220.000/µL',
      conclusao: 'Discreta leucocitose reacional (pós-procedimento invasivo). Sem anemia significativa.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-05-28T13:00:00'),
  },
  // Roberto Alves — Gasometria (CRÍTICA)
  {
    patientCpf: '55566677700',
    examTypeId: EXAM_TYPE.GASOMETRIA,
    validatedByDoctorCpf: '78912345655',
    result: {
      pH: '7,32',
      pCO2: '58 mmHg',
      pO2: '54 mmHg',
      HCO3: '29 mEq/L',
      BE: '+4,2',
      SatO2: '88%',
      FiO2: '40%',
      PaFiO2: '135',
      conclusao: 'Acidose respiratória com compensação metabólica parcial. Hipoxemia moderada. Compatível com exacerbação de DPOC Gold IV + ICC. VNI indicada — BILEVEL IPAP 14 / EPAP 6.',
    },
    isCritical: true,
    criticalNotifiedAt: dt('2026-05-30T15:20:00'),
    validatedAt: dt('2026-05-30T15:15:00'),
  },
  // Roberto Alves — BNP
  {
    patientCpf: '55566677700',
    examTypeId: EXAM_TYPE.BNP,
    validatedByDoctorCpf: '78912345655',
    result: {
      bnp: '1.840 pg/mL',
      interpretacao: 'Muito elevado — ICC descompensada provável. Valor de corte diagnóstico: > 400 pg/mL para IC aguda.',
      conclusao: 'BNP compatível com insuficiência cardíaca aguda descompensada em paciente com DPOC Gold IV.',
    },
    isCritical: true,
    criticalNotifiedAt: dt('2026-05-30T18:30:00'),
    validatedAt: dt('2026-05-30T18:20:00'),
  },
  // Maria das Graças — Hemograma
  {
    patientCpf: '98765432100',
    examTypeId: EXAM_TYPE.HEMOGRAMA,
    validatedByDoctorCpf: '45678912355',
    result: {
      eritrocitos: '4,2 × 10⁶/µL',
      hemoglobina: '12,8 g/dL',
      hematocrito: '38%',
      leucocitos: '18.200/µL',
      neutrofilos: '87%',
      bastoes: '8%',
      linfocitos: '6%',
      plaquetas: '310.000/µL',
      conclusao: 'Leucocitose intensa (18.200) com neutrofilia e desvio à esquerda — padrão infeccioso bacteriano. Compatível com pneumonia lobar.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-06-01T15:00:00'),
  },
  // Maria das Graças — PCR
  {
    patientCpf: '98765432100',
    examTypeId: EXAM_TYPE.PCR_QNT,
    validatedByDoctorCpf: '45678912355',
    result: {
      pcr: '18,4 mg/dL',
      interpretacao: 'Muito elevada (ref < 0,5 mg/dL). Indicativa de processo inflamatório/infeccioso sistêmico grave.',
      conclusao: 'PCR compatível com pneumonia bacteriana em atividade. Reavaliação em 48h para controle de resposta terapêutica.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-06-01T15:10:00'),
  },
  // Maria das Graças — RX-Tórax
  {
    patientCpf: '98765432100',
    examTypeId: EXAM_TYPE.RX_TORAX,
    validatedByDoctorCpf: '45678912355',
    result: {
      tecnica: 'PA em ortostase, inspiração adequada',
      campos: 'Consolidação lobar em base direita — broncograma aéreo presente',
      silhueta: 'Índice cardiotorácico normal (0,48)',
      seios: 'Seio costofrênico direito levemente velado — pequeno derrame pleural reacional',
      conclusao: 'Consolidação lobar em base pulmonar direita, compatível com pneumonia. Pequeno derrame pleural reacional à direita.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-06-03T13:00:00'),
  },
  // Carlos Eduardo — Hemograma
  {
    patientCpf: '77788899911',
    examTypeId: EXAM_TYPE.HEMOGRAMA,
    validatedByDoctorCpf: '10193052055',
    result: {
      eritrocitos: '5,1 × 10⁶/µL',
      hemoglobina: '15,4 g/dL',
      hematocrito: '46%',
      leucocitos: '16.800/µL',
      neutrofilos: '85%',
      bastoes: '6%',
      plaquetas: '280.000/µL',
      conclusao: 'Leucocitose com neutrofilia e desvio à esquerda — quadro infeccioso compatível com apendicite supurada.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-06-03T09:00:00'),
  },
  // Carlos Eduardo — TC Abdome
  {
    patientCpf: '77788899911',
    examTypeId: EXAM_TYPE.TC_ABDOME,
    validatedByDoctorCpf: '10193052055',
    result: {
      apendice: 'Aumentado de volume (diâmetro 12 mm), com paredes espessadas e realce pós-contraste',
      periapendicular: 'Gordura periapendicular com densificação — infiltração inflamatória. Líquido livre em pequena quantidade em FID.',
      appendicolito: 'Ausente',
      perfuracao: 'Sem sinais de perfuração — sem pneumoperitônio',
      alca: 'Íleo terminal sem alterações',
      conclusao: 'Achados compatíveis com APENDICITE AGUDA SUPURADA sem perfuração. Indicação cirúrgica imediata.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-06-03T08:45:00'),
  },
  // Juliana Souza — Hemograma
  {
    patientCpf: '88899900022',
    examTypeId: EXAM_TYPE.HEMOGRAMA,
    validatedByDoctorCpf: '78912345655',
    result: {
      eritrocitos: '4,6 × 10⁶/µL',
      hemoglobina: '13,1 g/dL',
      hematocrito: '40%',
      leucocitos: '9.200/µL',
      eosinofilos: '6%',
      linfocitos: '28%',
      plaquetas: '245.000/µL',
      conclusao: 'Eosinofilia relativa discreta (6%) — compatível com atopia/asma. Sem sinais de processo infeccioso bacteriano.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-06-02T21:00:00'),
  },
  // Ana Paula — Creatinina
  {
    patientCpf: '44455566878',
    examTypeId: EXAM_TYPE.CREATININA,
    validatedByDoctorCpf: '45678912355',
    result: {
      creatinina: '1,8 mg/dL',
      ureia: '52 mg/dL',
      TFGe: '38 mL/min/1,73m²',
      interpretacao: 'Creatinina elevada — DRC estágio 3b (TFG 30-44). Piora em relação ao basal da paciente.',
      conclusao: 'Redução de função renal compatível com atividade da nefrite lúpica. Monitorar durante pulsoterapia. Evitar nefrotóxicos.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-05-21T16:00:00'),
  },
  // Antônio Francisco — Glicemia (CRÍTICA)
  {
    patientCpf: '99900011144',
    examTypeId: EXAM_TYPE.GLICEMIA,
    validatedByDoctorCpf: '10193052055',
    result: {
      glicemia: '780 mg/dL',
      osmolaridade: '345 mOsm/kg',
      cetose: 'Ausente',
      conclusao: 'HIPERGLICEMIA CRÍTICA (780 mg/dL) — Estado Hiperosmolar Hiperglicêmico não cetótico confirmado. Iniciar insulinoterapia EV e hidratação vigorosa imediatamente.',
    },
    isCritical: true,
    criticalNotifiedAt: dt('2026-05-15T13:30:00'),
    validatedAt: dt('2026-05-15T13:25:00'),
  },
  // Antônio Francisco — Creatinina
  {
    patientCpf: '99900011144',
    examTypeId: EXAM_TYPE.CREATININA,
    validatedByDoctorCpf: '10193052055',
    result: {
      creatinina: '2,1 mg/dL',
      ureia: '78 mg/dL',
      TFGe: '28 mL/min/1,73m²',
      interpretacao: 'Piora aguda sobre IRC estágio 3 basal (creatinina basal 1,6 mg/dL). Provável IRA por hiperosmolaridade e hipovolemia.',
      conclusao: 'IRA pré-renal sobre DRC — monitorar função renal a cada 12h. Hidratação cautelosa (IRC basal). Evitar metformina e contraste iodado.',
    },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: dt('2026-05-15T14:00:00'),
  },
];

// ─── Appointment Notifications ─────────────────────────────────────────────────
type NotifSeed = {
  patientCpf: string;
  scheduledAt: Date;
  type: NotificationType;
  scheduledFor: Date;
  sentAt: Date | null;
  status: NotificationStatus;
  metadata: { channel?: 'EMAIL' | 'SMS' | 'PUSH'; recipient?: string; error?: string; attempts?: number } | null;
};

const APPOINTMENT_NOTIFICATION_DATA: NotifSeed[] = [
  // ── Passado COMPLETED — Lembretes enviados ───────────────────────────────
  {
    patientCpf: '98765432100',
    scheduledAt: dt('2026-04-10T09:00:00'),
    type: NotificationType.REMINDER,
    scheduledFor: dt('2026-04-09T09:00:00'),
    sentAt: dt('2026-04-09T09:01:22'),
    status: NotificationStatus.SENT,
    metadata: { channel: 'EMAIL', recipient: 'maria.gracas@email.com', attempts: 1 },
  },
  {
    patientCpf: '11122233396',
    scheduledAt: dt('2026-04-14T10:00:00'),
    type: NotificationType.REMINDER,
    scheduledFor: dt('2026-04-13T10:00:00'),
    sentAt: dt('2026-04-13T10:00:45'),
    status: NotificationStatus.SENT,
    metadata: { channel: 'SMS', recipient: '11988880004', attempts: 1 },
  },
  {
    patientCpf: '55566677700',
    scheduledAt: dt('2026-05-05T08:30:00'),
    type: NotificationType.REMINDER,
    scheduledFor: dt('2026-05-04T08:30:00'),
    sentAt: dt('2026-05-04T08:31:05'),
    status: NotificationStatus.SENT,
    metadata: { channel: 'EMAIL', recipient: 'roberto.alves@email.com', attempts: 1 },
  },
  {
    patientCpf: '44455566878',
    scheduledAt: dt('2026-05-12T15:00:00'),
    type: NotificationType.REMINDER,
    scheduledFor: dt('2026-05-11T15:00:00'),
    sentAt: dt('2026-05-11T15:00:33'),
    status: NotificationStatus.SENT,
    metadata: { channel: 'EMAIL', recipient: 'ana.paula@email.com', attempts: 1 },
  },
  // ── Passado CANCELLED — Notificações de cancelamento ────────────────────
  {
    patientCpf: '22233344455',
    scheduledAt: dt('2026-04-30T10:00:00'),
    type: NotificationType.CANCELLATION,
    scheduledFor: dt('2026-04-29T18:00:00'),
    sentAt: dt('2026-04-29T18:01:10'),
    status: NotificationStatus.SENT,
    metadata: { channel: 'EMAIL', recipient: 'fernanda.lima@email.com', attempts: 1 },
  },
  {
    patientCpf: '66677788833',
    scheduledAt: dt('2026-05-08T09:00:00'),
    type: NotificationType.CANCELLATION,
    scheduledFor: dt('2026-05-07T10:30:00'),
    sentAt: null,
    status: NotificationStatus.FAILED,
    metadata: {
      channel: 'EMAIL',
      recipient: 'beatriz.santos@email.com',
      error: 'SMTP connection timeout after 3 retries',
      attempts: 3,
    },
  },
  // ── Passado NO_SHOW — Lembrete enviado mas paciente não compareceu ───────
  {
    patientCpf: '33344455560',
    scheduledAt: dt('2026-05-15T14:00:00'),
    type: NotificationType.REMINDER,
    scheduledFor: dt('2026-05-14T14:00:00'),
    sentAt: dt('2026-05-14T14:00:58'),
    status: NotificationStatus.SENT,
    metadata: { channel: 'SMS', recipient: '11999990006', attempts: 1 },
  },
  // ── Futuro CONFIRMED — Confirmação enviada ───────────────────────────────
  {
    patientCpf: '66677788833',
    scheduledAt: dt('2026-06-05T14:00:00'),
    type: NotificationType.CONFIRMATION,
    scheduledFor: dt('2026-06-03T10:00:00'),
    sentAt: dt('2026-06-03T10:01:44'),
    status: NotificationStatus.SENT,
    metadata: { channel: 'EMAIL', recipient: 'beatriz.santos@email.com', attempts: 1 },
  },
  // ── Futuro SCHEDULED — Lembretes pendentes (a enviar) ───────────────────
  {
    patientCpf: '98765432100',
    scheduledAt: dt('2026-06-10T09:00:00'),
    type: NotificationType.REMINDER,
    scheduledFor: dt('2026-06-09T09:00:00'),
    sentAt: null,
    status: NotificationStatus.PENDING,
    metadata: { channel: 'EMAIL', recipient: 'maria.gracas@email.com', attempts: 0 },
  },
  {
    patientCpf: '11122233396',
    scheduledAt: dt('2026-06-12T10:00:00'),
    type: NotificationType.REMINDER,
    scheduledFor: dt('2026-06-11T10:00:00'),
    sentAt: null,
    status: NotificationStatus.PENDING,
    metadata: { channel: 'SMS', recipient: '11988880004', attempts: 0 },
  },
  {
    patientCpf: '55566677700',
    scheduledAt: dt('2026-06-20T10:30:00'),
    type: NotificationType.REMINDER,
    scheduledFor: dt('2026-06-19T10:30:00'),
    sentAt: null,
    status: NotificationStatus.PENDING,
    metadata: { channel: 'EMAIL', recipient: 'roberto.alves@email.com', attempts: 0 },
  },
  {
    patientCpf: '88899900022',
    scheduledAt: dt('2026-07-03T09:00:00'),
    type: NotificationType.REMINDER,
    scheduledFor: dt('2026-07-02T09:00:00'),
    sentAt: null,
    status: NotificationStatus.PENDING,
    metadata: { channel: 'EMAIL', recipient: 'responsavel.juliana@email.com', attempts: 0 },
  },
  // ── Lista de espera — notificação de vaga disponível ────────────────────
  {
    patientCpf: '66677788833',
    scheduledAt: dt('2026-06-05T14:00:00'),
    type: NotificationType.WAITLIST_NOTIFICATION,
    scheduledFor: dt('2026-06-02T11:00:00'),
    sentAt: dt('2026-06-02T11:00:52'),
    status: NotificationStatus.SENT,
    metadata: { channel: 'EMAIL', recipient: 'beatriz.santos@email.com', attempts: 1 },
  },
];

// ─── Patient History ────────────────────────────────────────────────────────────
type PatientHistorySeed = {
  patientCpf: string;
  changedBy: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
};

const PATIENT_HISTORY_DATA: PatientHistorySeed[] = [
  {
    patientCpf: '11122233396', // José Carlos
    changedBy: 'admin@hospital.local',
    field: 'phone',
    oldValue: '11999990004',
    newValue: '11988880004',
  },
  {
    patientCpf: '98765432100', // Maria das Graças
    changedBy: 'admin@hospital.local',
    field: 'phone',
    oldValue: '11999990001',
    newValue: '11977770001',
  },
  {
    patientCpf: '55566677700', // Roberto Alves
    changedBy: 'admin@hospital.local',
    field: 'email',
    oldValue: null,
    newValue: 'roberto.alves@email.com',
  },
  {
    patientCpf: '33344455560', // Paulo Salave'a
    changedBy: 'admin@hospital.local',
    field: 'address.street',
    oldValue: 'Rua Antônio Prado',
    newValue: 'Av. Antônio Prado',
  },
  {
    patientCpf: '77788899911', // Carlos Eduardo
    changedBy: 'admin@hospital.local',
    field: 'isDeceased',
    oldValue: 'true',
    newValue: 'false',
  },
  {
    patientCpf: '99900011144', // Antônio Francisco
    changedBy: 'admin@hospital.local',
    field: 'address.zipCode',
    oldValue: '69040020',
    newValue: '69040025',
  },
  {
    patientCpf: '44455566878', // Ana Paula
    changedBy: 'admin@hospital.local',
    field: 'phone',
    oldValue: '11999990005',
    newValue: '11966660005',
  },
  {
    patientCpf: '98765432100', // Maria das Graças — segundo update
    changedBy: 'admin@hospital.local',
    field: 'address.neighborhood',
    oldValue: 'Jardim Paulista',
    newValue: 'Jardim América',
  },
];

// ─── Audit Logs ────────────────────────────────────────────────────────────────
type AuditLogSeed = {
  actorCpf: string | null;
  userCpf: string | null;
  action: string;
  resource: string;
  resourceId: string | null;
  details: any;
  ipAddress: string | null;
  userAgent: string | null;
};

const UA_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36';
const UA_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';
const UA_FIREFOX = 'Mozilla/5.0 (X11; Linux x86_64; rv:126.0) Gecko/20100101 Firefox/126.0';
const UA_BOT = 'python-requests/2.31.0';

const AUDIT_LOG_DATA: AuditLogSeed[] = [
  // ── Login events ──────────────────────────────────────────────────────────
  {
    actorCpf: ADMIN_CPF,
    userCpf: ADMIN_CPF,
    action: 'LOGIN',
    resource: 'auth',
    resourceId: null,
    details: { method: 'cpf_password', success: true },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  {
    actorCpf: '10193052055',
    userCpf: '10193052055',
    action: 'LOGIN',
    resource: 'auth',
    resourceId: null,
    details: { method: 'cpf_password', success: true },
    ipAddress: '10.0.0.15',
    userAgent: UA_SAFARI,
  },
  {
    actorCpf: '45678912355',
    userCpf: '45678912355',
    action: 'LOGIN',
    resource: 'auth',
    resourceId: null,
    details: { method: 'cpf_password', success: true },
    ipAddress: '10.0.0.22',
    userAgent: UA_CHROME,
  },
  {
    actorCpf: '78912345655',
    userCpf: '78912345655',
    action: 'LOGIN',
    resource: 'auth',
    resourceId: null,
    details: { method: 'cpf_password', success: true },
    ipAddress: '10.0.0.30',
    userAgent: UA_FIREFOX,
  },
  // ── Failed login — brute force suspeito ──────────────────────────────────
  {
    actorCpf: null,
    userCpf: ADMIN_CPF,
    action: 'LOGIN_FAILED',
    resource: 'auth',
    resourceId: null,
    details: { reason: 'invalid_password', attempt: 1 },
    ipAddress: '189.50.33.142',
    userAgent: UA_BOT,
  },
  {
    actorCpf: null,
    userCpf: ADMIN_CPF,
    action: 'LOGIN_FAILED',
    resource: 'auth',
    resourceId: null,
    details: { reason: 'invalid_password', attempt: 2 },
    ipAddress: '189.50.33.142',
    userAgent: UA_BOT,
  },
  {
    actorCpf: null,
    userCpf: ADMIN_CPF,
    action: 'LOGIN_FAILED',
    resource: 'auth',
    resourceId: null,
    details: { reason: 'invalid_password', attempt: 3, accountBlocked: true },
    ipAddress: '189.50.33.142',
    userAgent: UA_BOT,
  },
  {
    actorCpf: ADMIN_CPF,
    userCpf: ADMIN_CPF,
    action: 'USER_UNBLOCKED',
    resource: 'user',
    resourceId: ADMIN_CPF,
    details: { reason: 'Admin self-recovery via secure channel', blockedMinutes: 15 },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  // ── Patient management ────────────────────────────────────────────────────
  {
    actorCpf: ADMIN_CPF,
    userCpf: null,
    action: 'CREATE',
    resource: 'patient',
    resourceId: '98765432100',
    details: { name: 'Maria das Graças Oliveira', medicalRecordNumber: 'HOSP-2026-0001' },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  {
    actorCpf: ADMIN_CPF,
    userCpf: null,
    action: 'UPDATE',
    resource: 'patient',
    resourceId: '11122233396',
    details: { fields: ['phone'], reason: 'Atualização solicitada pelo paciente na recepção' },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  {
    actorCpf: ADMIN_CPF,
    userCpf: null,
    action: 'UPDATE',
    resource: 'patient',
    resourceId: '77788899911',
    details: { fields: ['isDeceased'], reason: 'Correção de erro de cadastro — paciente está vivo' },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  // ── Medical record access ─────────────────────────────────────────────────
  {
    actorCpf: '10193052055',
    userCpf: null,
    action: 'READ',
    resource: 'medical_record',
    resourceId: 'HOSP-2026-0004',
    details: { reason: 'Acesso durante plantão UTI — IAM José Carlos', section: 'full_record' },
    ipAddress: '10.0.0.15',
    userAgent: UA_SAFARI,
  },
  {
    actorCpf: '78912345655',
    userCpf: null,
    action: 'READ',
    resource: 'medical_record',
    resourceId: 'HOSP-2026-0002',
    details: { reason: 'Acesso durante plantão UTI — DPOC Roberto', section: 'full_record' },
    ipAddress: '10.0.0.30',
    userAgent: UA_FIREFOX,
  },
  {
    actorCpf: '45678912355',
    userCpf: null,
    action: 'READ',
    resource: 'medical_record',
    resourceId: 'HOSP-2026-0001',
    details: { reason: 'Revisão de alergias — prescrição de ceftriaxona', section: 'allergies' },
    ipAddress: '10.0.0.22',
    userAgent: UA_CHROME,
  },
  // ── Prescriptions ─────────────────────────────────────────────────────────
  {
    actorCpf: '10193052055',
    userCpf: null,
    action: 'CREATE',
    resource: 'prescription',
    resourceId: 'I21',
    details: { patient: 'José Carlos Pereira', items: 5, controlled: false },
    ipAddress: '10.0.0.15',
    userAgent: UA_SAFARI,
  },
  {
    actorCpf: '45678912355',
    userCpf: null,
    action: 'CREATE',
    resource: 'prescription',
    resourceId: 'J18',
    details: {
      patient: 'Maria das Graças Oliveira',
      items: 2,
      controlled: false,
      alert: 'Paciente alérgica a Penicilina — uso de ceftriaxona',
    },
    ipAddress: '10.0.0.22',
    userAgent: UA_CHROME,
  },
  // ── Exam orders ───────────────────────────────────────────────────────────
  {
    actorCpf: '10193052055',
    userCpf: null,
    action: 'CREATE',
    resource: 'exam_order',
    resourceId: 'ECG-12D',
    details: { patient: 'José Carlos Pereira', priority: 'URGENT', reason: 'IAM anterior extenso pós-ICP' },
    ipAddress: '10.0.0.15',
    userAgent: UA_SAFARI,
  },
  {
    actorCpf: '78912345655',
    userCpf: null,
    action: 'CREATE',
    resource: 'exam_order',
    resourceId: 'GAS-ART',
    details: { patient: 'Roberto Alves Mendes', priority: 'CRITICAL', reason: 'IR aguda hipoxêmica + hipercapnia' },
    ipAddress: '10.0.0.30',
    userAgent: UA_FIREFOX,
  },
  {
    actorCpf: '10193052055',
    userCpf: null,
    action: 'VALIDATE',
    resource: 'exam_result',
    resourceId: 'GAS-ART',
    details: {
      patient: 'Roberto Alves Mendes',
      isCritical: true,
      criticalValues: 'pH 7,32 / pCO2 58 mmHg / pO2 54 mmHg',
      notifiedAt: '2026-05-30T15:20:00',
    },
    ipAddress: '10.0.0.15',
    userAgent: UA_SAFARI,
  },
  // ── Hospitalizations ──────────────────────────────────────────────────────
  {
    actorCpf: ADMIN_CPF,
    userCpf: null,
    action: 'CREATE',
    resource: 'hospitalization',
    resourceId: '11122233396',
    details: { patient: 'José Carlos Pereira', ward: 'UTI Adulto', bed: 'UTI-01', diagnosis: 'IAM' },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  {
    actorCpf: ADMIN_CPF,
    userCpf: null,
    action: 'DISCHARGE',
    resource: 'hospitalization',
    resourceId: '44455566878',
    details: {
      patient: 'Ana Paula Rodrigues',
      dischargedBy: 'Dra. Camila Torres',
      condition: 'Estável',
      reason: 'Remissão parcial após pulsoterapia',
    },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  // ── Dispensation ─────────────────────────────────────────────────────────
  {
    actorCpf: ADMIN_CPF,
    userCpf: null,
    action: 'CREATE',
    resource: 'dispensation',
    resourceId: 'ENO-2025-003',
    details: { patient: 'José Carlos Pereira', medication: 'Enoxaparina', quantity: 10, batch: 'ENO-2025-003' },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  // ── Staff management ──────────────────────────────────────────────────────
  {
    actorCpf: ADMIN_CPF,
    userCpf: '10193052055',
    action: 'CREATE',
    resource: 'staff',
    resourceId: '10193052055',
    details: { name: 'Dr. Rafael Mendes', department: 'Cardiologia / UTI', contractType: 'PLANTAO' },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  {
    actorCpf: ADMIN_CPF,
    userCpf: '45678912355',
    action: 'CREATE',
    resource: 'leave_request',
    resourceId: '45678912355',
    details: { type: 'VACATION', startDate: '2026-07-01', endDate: '2026-07-14', status: 'APPROVED' },
    ipAddress: '10.0.0.1',
    userAgent: UA_CHROME,
  },
  // ── Security — logout ─────────────────────────────────────────────────────
  {
    actorCpf: '10193052055',
    userCpf: '10193052055',
    action: 'LOGOUT',
    resource: 'auth',
    resourceId: null,
    details: { sessionDurationMinutes: 142 },
    ipAddress: '10.0.0.15',
    userAgent: UA_SAFARI,
  },
  {
    actorCpf: '78912345655',
    userCpf: '78912345655',
    action: 'LOGOUT',
    resource: 'auth',
    resourceId: null,
    details: { sessionDurationMinutes: 368 },
    ipAddress: '10.0.0.30',
    userAgent: UA_FIREFOX,
  },
];

// ─── Login Attempts ────────────────────────────────────────────────────────────
type LoginAttemptSeed = {
  userCpf: string;
  success: boolean;
  ipAddress: string | null;
  userAgent: string | null;
};

const LOGIN_ATTEMPT_DATA: LoginAttemptSeed[] = [
  // ── Logins bem-sucedidos ──────────────────────────────────────────────────
  { userCpf: ADMIN_CPF,      success: true,  ipAddress: '10.0.0.1',       userAgent: UA_CHROME  },
  { userCpf: '10193052055',  success: true,  ipAddress: '10.0.0.15',      userAgent: UA_SAFARI  },
  { userCpf: '45678912355',  success: true,  ipAddress: '10.0.0.22',      userAgent: UA_CHROME  },
  { userCpf: '78912345655',  success: true,  ipAddress: '10.0.0.30',      userAgent: UA_FIREFOX },
  { userCpf: '10193052055',  success: true,  ipAddress: '10.0.0.15',      userAgent: UA_SAFARI  },
  { userCpf: ADMIN_CPF,      success: true,  ipAddress: '10.0.0.1',       userAgent: UA_CHROME  },
  // ── Tentativas falhas — senha errada (Dr. Rafael) ─────────────────────────
  { userCpf: '10193052055',  success: false, ipAddress: '10.0.0.99',      userAgent: UA_CHROME  },
  { userCpf: '10193052055',  success: false, ipAddress: '10.0.0.99',      userAgent: UA_CHROME  },
  // ── Ataque de força bruta externo contra Admin ────────────────────────────
  { userCpf: ADMIN_CPF,      success: false, ipAddress: '189.50.33.142',  userAgent: UA_BOT     },
  { userCpf: ADMIN_CPF,      success: false, ipAddress: '189.50.33.142',  userAgent: UA_BOT     },
  { userCpf: ADMIN_CPF,      success: false, ipAddress: '189.50.33.142',  userAgent: UA_BOT     },
  // ── Tentativas com CPF inexistente ────────────────────────────────────────
  { userCpf: '00000000000',  success: false, ipAddress: '201.33.45.67',   userAgent: UA_CHROME  },
  { userCpf: '11111111111',  success: false, ipAddress: '201.33.45.67',   userAgent: UA_CHROME  },
  // ── Admin recupera acesso depois ─────────────────────────────────────────
  { userCpf: ADMIN_CPF,      success: true,  ipAddress: '10.0.0.1',       userAgent: UA_CHROME  },
];

// ─── Staff ─────────────────────────────────────────────────────────────────────
type StaffSeed = {
  userCpf: string;
  department: string;
  position: string;
  contractType: ContractType;
  weeklyHours: number;
  hiredAt: Date;
};

const STAFF_DATA: StaffSeed[] = [
  {
    userCpf: ADMIN_CPF,
    department: 'Administração',
    position: 'Administrador Hospitalar',
    contractType: ContractType.CLT,
    weeklyHours: 40,
    hiredAt: d('2020-01-15'),
  },
  {
    userCpf: '10193052055',
    department: 'Cardiologia / UTI',
    position: 'Médico Plantonista',
    contractType: ContractType.PLANTAO,
    weeklyHours: 36,
    hiredAt: d('2022-03-01'),
  },
  {
    userCpf: '45678912355',
    department: 'Clínica Médica',
    position: 'Médica Reumatologista',
    contractType: ContractType.PLANTAO,
    weeklyHours: 36,
    hiredAt: d('2020-07-15'),
  },
  {
    userCpf: '78912345655',
    department: 'Terapia Intensiva',
    position: 'Médico Intensivista',
    contractType: ContractType.PLANTAO,
    weeklyHours: 36,
    hiredAt: d('2021-01-10'),
  },
];

// ─── Schedules ─────────────────────────────────────────────────────────────────
function buildSchedules(
  doctorCpfs: string[],
): { userCpf: string; date: Date; startTime: string; endTime: string; type: ScheduleType; isConfirmed: boolean }[] {
  const [d1, d2, d3] = doctorCpfs;
  return [
    // Rafael — plantões passados
    {
      userCpf: d1,
      date: d('2026-05-26'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.REGULAR,
      isConfirmed: true,
    },
    {
      userCpf: d1,
      date: d('2026-05-28'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.ON_CALL,
      isConfirmed: true,
    },
    {
      userCpf: d1,
      date: d('2026-06-02'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.REGULAR,
      isConfirmed: true,
    },
    // Rafael — plantões futuros
    {
      userCpf: d1,
      date: d('2026-06-05'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.REGULAR,
      isConfirmed: true,
    },
    {
      userCpf: d1,
      date: d('2026-06-09'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.ON_CALL,
      isConfirmed: false,
    },
    {
      userCpf: d1,
      date: d('2026-06-12'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.REGULAR,
      isConfirmed: false,
    },
    // Camila — plantões passados
    {
      userCpf: d2,
      date: d('2026-05-27'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.REGULAR,
      isConfirmed: true,
    },
    {
      userCpf: d2,
      date: d('2026-06-01'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.REGULAR,
      isConfirmed: true,
    },
    // Camila — plantões futuros
    {
      userCpf: d2,
      date: d('2026-06-06'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.REGULAR,
      isConfirmed: true,
    },
    {
      userCpf: d2,
      date: d('2026-06-10'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.REGULAR,
      isConfirmed: false,
    },
    {
      userCpf: d2,
      date: d('2026-06-25'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.OVERTIME,
      isConfirmed: false,
    },
    // Henrique — plantões UTI (12h)
    {
      userCpf: d3,
      date: d('2026-05-30'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.ON_CALL,
      isConfirmed: true,
    },
    {
      userCpf: d3,
      date: d('2026-06-02'),
      startTime: '19:00',
      endTime: '07:00',
      type: ScheduleType.ON_CALL,
      isConfirmed: true,
    },
    {
      userCpf: d3,
      date: d('2026-06-04'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.ON_CALL,
      isConfirmed: true,
    },
    {
      userCpf: d3,
      date: d('2026-06-07'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.ON_CALL,
      isConfirmed: false,
    },
    {
      userCpf: d3,
      date: d('2026-06-11'),
      startTime: '19:00',
      endTime: '07:00',
      type: ScheduleType.ON_CALL,
      isConfirmed: false,
    },
    {
      userCpf: d3,
      date: d('2026-06-14'),
      startTime: '07:00',
      endTime: '19:00',
      type: ScheduleType.HOLIDAY,
      isConfirmed: false,
    },
  ];
}

// ─── Leaves ────────────────────────────────────────────────────────────────────
type LeaveSeed = {
  userCpf: string;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  reason?: string;
  status: LeaveStatus;
  approvedBy?: string;
  approvedAt?: Date;
  daysUsed: number;
};

const LEAVE_DATA: LeaveSeed[] = [
  {
    userCpf: '45678912355', // Dra. Camila Torres
    type: LeaveType.VACATION,
    startDate: d('2026-07-01'),
    endDate: d('2026-07-14'),
    reason: 'Férias anuais programadas',
    status: LeaveStatus.APPROVED,
    approvedBy: ADMIN_CPF,
    approvedAt: dt('2026-05-15T10:00:00'),
    daysUsed: 10,
  },
  {
    userCpf: '78912345655', // Dr. Henrique Bastos
    type: LeaveType.SICK,
    startDate: d('2026-04-10'),
    endDate: d('2026-04-12'),
    reason: 'Síndrome gripal com atestado médico',
    status: LeaveStatus.APPROVED,
    approvedBy: ADMIN_CPF,
    approvedAt: dt('2026-04-10T08:00:00'),
    daysUsed: 3,
  },
  {
    userCpf: '10193052055', // Dr. Rafael Mendes
    type: LeaveType.VACATION,
    startDate: d('2026-08-01'),
    endDate: d('2026-08-14'),
    reason: 'Férias anuais programadas',
    status: LeaveStatus.PENDING,
    daysUsed: 0,
  },
];

// ─── Billing Data ──────────────────────────────────────────────────────────────

type InsurancePlanSeed = {
  name: string;
  ansCode: string | null;
  type: InsurancePlanType;
  contractNumber: string | null;
  isActive: boolean;
};

const INSURANCE_PLAN_DATA: InsurancePlanSeed[] = [
  {
    name: 'SUS',
    ansCode: null,
    type: InsurancePlanType.PUBLIC,
    contractNumber: null,
    isActive: true,
  },
  {
    name: 'Unimed Nacional',
    ansCode: '335747',
    type: InsurancePlanType.PRIVATE,
    contractNumber: 'CTR-2023-001',
    isActive: true,
  },
  {
    name: 'Bradesco Saúde Premium',
    ansCode: '005711',
    type: InsurancePlanType.PRIVATE,
    contractNumber: 'CTR-2022-015',
    isActive: true,
  },
  {
    name: 'Hapvida Total',
    ansCode: '368253',
    type: InsurancePlanType.PRIVATE,
    contractNumber: 'CTR-2024-003',
    isActive: true,
  },
  {
    name: 'Particular',
    ansCode: null,
    type: InsurancePlanType.SELF_PAY,
    contractNumber: null,
    isActive: true,
  },
];

type WaitingPeriodSeed = {
  planName: string;
  procedureCode: string;
  days: number;
};

const WAITING_PERIOD_DATA: WaitingPeriodSeed[] = [
  // Unimed Nacional
  { planName: 'Unimed Nacional', procedureCode: 'INTERN-001', days: 30 },
  { planName: 'Unimed Nacional', procedureCode: 'CIRU-ELEV', days: 90 },
  { planName: 'Unimed Nacional', procedureCode: 'CIRU-CARDIACA', days: 180 },
  { planName: 'Unimed Nacional', procedureCode: 'PSIQUI-001', days: 180 },
  // Bradesco Saúde Premium
  { planName: 'Bradesco Saúde Premium', procedureCode: 'INTERN-001', days: 60 },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'CIRU-ELEV', days: 180 },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'CIRU-CARDIACA', days: 300 },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'UTI-DIARIA', days: 60 },
  // Hapvida Total
  { planName: 'Hapvida Total', procedureCode: 'INTERN-001', days: 30 },
  { planName: 'Hapvida Total', procedureCode: 'CIRU-ELEV', days: 60 },
  { planName: 'Hapvida Total', procedureCode: 'PSIQUI-001', days: 120 },
];

type CoverageSeed = {
  planName: string;
  procedureCode: string;
  procedureName: string;
  isCovered: boolean;
  coPayment: number | null;
};

const COVERAGE_DATA: CoverageSeed[] = [
  // SUS — cobre tudo sem co-participação
  { planName: 'SUS', procedureCode: 'CONS-001', procedureName: 'Consulta médica', isCovered: true, coPayment: null },
  { planName: 'SUS', procedureCode: 'INTERN-001', procedureName: 'Diária de internação', isCovered: true, coPayment: null },
  { planName: 'SUS', procedureCode: 'UTI-DIARIA', procedureName: 'Diária de UTI', isCovered: true, coPayment: null },
  { planName: 'SUS', procedureCode: 'CIRU-ELEV', procedureName: 'Cirurgia eletiva', isCovered: true, coPayment: null },
  { planName: 'SUS', procedureCode: 'LAB-001', procedureName: 'Exames laboratoriais', isCovered: true, coPayment: null },
  { planName: 'SUS', procedureCode: 'IMG-001', procedureName: 'Exames de imagem', isCovered: true, coPayment: null },

  // Unimed Nacional
  { planName: 'Unimed Nacional', procedureCode: 'CONS-001', procedureName: 'Consulta médica', isCovered: true, coPayment: 30.00 },
  { planName: 'Unimed Nacional', procedureCode: 'INTERN-001', procedureName: 'Diária de internação', isCovered: true, coPayment: null },
  { planName: 'Unimed Nacional', procedureCode: 'UTI-DIARIA', procedureName: 'Diária de UTI', isCovered: true, coPayment: null },
  { planName: 'Unimed Nacional', procedureCode: 'CIRU-ELEV', procedureName: 'Cirurgia eletiva', isCovered: true, coPayment: 200.00 },
  { planName: 'Unimed Nacional', procedureCode: 'CIRU-CARDIACA', procedureName: 'Cirurgia cardíaca', isCovered: true, coPayment: 500.00 },
  { planName: 'Unimed Nacional', procedureCode: 'LAB-001', procedureName: 'Exames laboratoriais', isCovered: true, coPayment: 20.00 },
  { planName: 'Unimed Nacional', procedureCode: 'IMG-001', procedureName: 'Exames de imagem', isCovered: true, coPayment: 50.00 },
  { planName: 'Unimed Nacional', procedureCode: 'PSIQUI-001', procedureName: 'Consulta psiquiátrica', isCovered: false, coPayment: null },

  // Bradesco Saúde Premium
  { planName: 'Bradesco Saúde Premium', procedureCode: 'CONS-001', procedureName: 'Consulta médica', isCovered: true, coPayment: null },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'INTERN-001', procedureName: 'Diária de internação', isCovered: true, coPayment: null },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'UTI-DIARIA', procedureName: 'Diária de UTI', isCovered: true, coPayment: null },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'CIRU-ELEV', procedureName: 'Cirurgia eletiva', isCovered: true, coPayment: null },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'CIRU-CARDIACA', procedureName: 'Cirurgia cardíaca', isCovered: true, coPayment: 300.00 },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'LAB-001', procedureName: 'Exames laboratoriais', isCovered: true, coPayment: null },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'IMG-001', procedureName: 'Exames de imagem', isCovered: true, coPayment: 30.00 },
  { planName: 'Bradesco Saúde Premium', procedureCode: 'PSIQUI-001', procedureName: 'Consulta psiquiátrica', isCovered: true, coPayment: 50.00 },

  // Hapvida Total
  { planName: 'Hapvida Total', procedureCode: 'CONS-001', procedureName: 'Consulta médica', isCovered: true, coPayment: 20.00 },
  { planName: 'Hapvida Total', procedureCode: 'INTERN-001', procedureName: 'Diária de internação', isCovered: true, coPayment: null },
  { planName: 'Hapvida Total', procedureCode: 'UTI-DIARIA', procedureName: 'Diária de UTI', isCovered: true, coPayment: null },
  { planName: 'Hapvida Total', procedureCode: 'CIRU-ELEV', procedureName: 'Cirurgia eletiva', isCovered: true, coPayment: 150.00 },
  { planName: 'Hapvida Total', procedureCode: 'LAB-001', procedureName: 'Exames laboratoriais', isCovered: true, coPayment: 15.00 },
  { planName: 'Hapvida Total', procedureCode: 'IMG-001', procedureName: 'Exames de imagem', isCovered: true, coPayment: 40.00 },
  { planName: 'Hapvida Total', procedureCode: 'PSIQUI-001', procedureName: 'Consulta psiquiátrica', isCovered: true, coPayment: 30.00 },
];

type BillItemSeed = {
  description: string;
  tussCode: string | null;
  cbhpmCode: string | null;
  quantity: number;
  unitPrice: number;
  isGlossed?: boolean;
};

type BillSeed = {
  patientCpf: string;
  hospitalizationPatientCpf?: string; // to lookup hospitalization
  hospitalizationAdmittedAt?: Date;   // to lookup hospitalization
  planName: string | null;            // null = no insurance
  status: BillStatus;
  totalAmount: number;
  discountAmount: number;
  paidAmount: number;
  paidAt: Date | null;
  nfseNumber: string | null;
  tissGuideNumber: string | null;
  closedAt: Date | null;
  discountApprovedBy: string | null;
  items: BillItemSeed[];
};

const BILL_DATA: BillSeed[] = [
  // ── Fernanda Lima (Nefrite Lúpica) — internação encerrada — Unimed, PAGA ──
  {
    patientCpf: '44455566878',
    hospitalizationPatientCpf: '44455566878',
    hospitalizationAdmittedAt: dt('2026-05-20T09:00:00'),
    planName: 'Unimed Nacional',
    status: BillStatus.PAID,
    totalAmount: 9850.00,
    discountAmount: 0,
    paidAmount: 9850.00,
    paidAt: dt('2026-05-30T10:00:00'),
    nfseNumber: 'NFSE-2026-00412',
    tissGuideNumber: 'TISS-2026-UN-00892',
    closedAt: dt('2026-05-27T11:30:00'),
    discountApprovedBy: null,
    items: [
      { description: 'Diária de internação (Enfermaria) — 7 dias', tussCode: '10101012', cbhpmCode: null, quantity: 7, unitPrice: 850.00, isGlossed: false },
      { description: 'Pulsoterapia metilprednisolona 1g IV — 3 sessões', tussCode: '30901026', cbhpmCode: '3.06.02.05-0', quantity: 3, unitPrice: 480.00, isGlossed: true },
      { description: 'Ciclofosfamida 750mg IV — 1 sessão', tussCode: '30901042', cbhpmCode: '3.06.02.06-8', quantity: 1, unitPrice: 620.00, isGlossed: false },
      { description: 'Biopsia renal percutânea', tussCode: '31009293', cbhpmCode: '5.06.01.01-5', quantity: 1, unitPrice: 1340.00, isGlossed: false },
      { description: 'Laboratório — painel de autoimunidade (ANA, anti-dsDNA, C3/C4)', tussCode: '40308540', cbhpmCode: null, quantity: 1, unitPrice: 380.00, isGlossed: false },
    ],
  },
  // ── Maria das Graças (EHH) — internação encerrada — SUS, FECHADA ──
  {
    patientCpf: '99900011144',
    hospitalizationPatientCpf: '99900011144',
    hospitalizationAdmittedAt: dt('2026-05-15T11:30:00'),
    planName: 'SUS',
    status: BillStatus.CLOSED,
    totalAmount: 6800.00,
    discountAmount: 6800.00,
    paidAmount: 0,
    paidAt: null,
    nfseNumber: null,
    tissGuideNumber: null,
    closedAt: dt('2026-05-22T10:30:00'),
    discountApprovedBy: 'Sistema SUS',
    items: [
      { description: 'Diária de internação (Enfermaria) — 7 dias', tussCode: '10101012', cbhpmCode: null, quantity: 7, unitPrice: 850.00, isGlossed: false },
      { description: 'Insulina regular + hidratação IV — protocolo HHS', tussCode: '30106011', cbhpmCode: null, quantity: 3, unitPrice: 150.00, isGlossed: false },
      { description: 'Monitorização glicêmica contínua (diária)', tussCode: '40311120', cbhpmCode: null, quantity: 7, unitPrice: 80.00, isGlossed: false },
    ],
  },
  // ── José Carlos Pereira (IAM) — internação ATIVA — Bradesco, ABERTA ──
  {
    patientCpf: '11122233396',
    hospitalizationPatientCpf: '11122233396',
    hospitalizationAdmittedAt: dt('2026-05-28T08:30:00'),
    planName: 'Bradesco Saúde Premium',
    status: BillStatus.OPEN,
    totalAmount: 28750.00,
    discountAmount: 0,
    paidAmount: 0,
    paidAt: null,
    nfseNumber: null,
    tissGuideNumber: 'TISS-2026-BS-01143',
    closedAt: null,
    discountApprovedBy: null,
    items: [
      { description: 'Diária de UTI Adulto — 9 dias', tussCode: '10101039', cbhpmCode: null, quantity: 9, unitPrice: 1500.00, isGlossed: false },
      { description: 'ICP primária com stent farmacológico', tussCode: '40704011', cbhpmCode: '7.04.04.01-0', quantity: 1, unitPrice: 8750.00, isGlossed: false },
      { description: 'Cineangiocoronariografia diagnóstica', tussCode: '40701014', cbhpmCode: '7.01.01.04-0', quantity: 1, unitPrice: 2800.00, isGlossed: false },
      { description: 'Monitorização cardíaca contínua (diária)', tussCode: '30612020', cbhpmCode: null, quantity: 9, unitPrice: 190.00, isGlossed: false },
      { description: 'Troponina + BNP (painel cardíaco urgência)', tussCode: '40302572', cbhpmCode: null, quantity: 2, unitPrice: 230.00, isGlossed: false },
    ],
  },
  // ── Ana Paula Rodrigues (Pneumonia) — internação ATIVA — Hapvida, ABERTA ──
  {
    patientCpf: '98765432100',
    hospitalizationPatientCpf: '98765432100',
    hospitalizationAdmittedAt: dt('2026-06-01T10:15:00'),
    planName: 'Hapvida Total',
    status: BillStatus.OPEN,
    totalAmount: 6850.00,
    discountAmount: 0,
    paidAmount: 0,
    paidAt: null,
    nfseNumber: null,
    tissGuideNumber: 'TISS-2026-HV-00567',
    closedAt: null,
    discountApprovedBy: null,
    items: [
      { description: 'Diária de internação (Enfermaria) — 5 dias', tussCode: '10101012', cbhpmCode: null, quantity: 5, unitPrice: 850.00, isGlossed: false },
      { description: 'Ceftriaxona 2g IV — 5 dias', tussCode: '30714034', cbhpmCode: null, quantity: 5, unitPrice: 180.00, isGlossed: false },
      { description: 'Radiografia de tórax PA+Perfil', tussCode: '40901079', cbhpmCode: '4.09.01.07-9', quantity: 2, unitPrice: 120.00, isGlossed: false },
      { description: 'Hemograma completo + PCR + cultura de escarro', tussCode: '40302540', cbhpmCode: null, quantity: 1, unitPrice: 280.00, isGlossed: false },
      { description: 'Oximetria de pulso contínua (diária)', tussCode: '30612038', cbhpmCode: null, quantity: 5, unitPrice: 50.00, isGlossed: false },
    ],
  },
  // ── Carlos Eduardo Santos (Apendicectomia) — internação ATIVA — Particular ──
  {
    patientCpf: '77788899911',
    hospitalizationPatientCpf: '77788899911',
    hospitalizationAdmittedAt: dt('2026-06-03T07:00:00'),
    planName: 'Particular',
    status: BillStatus.OPEN,
    totalAmount: 12400.00,
    discountAmount: 620.00,
    paidAmount: 5000.00,
    paidAt: dt('2026-06-03T09:00:00'),
    nfseNumber: null,
    tissGuideNumber: null,
    closedAt: null,
    discountApprovedBy: 'Rafael Mendes',
    items: [
      { description: 'Diária de internação (Enfermaria) — 3 dias', tussCode: '10101012', cbhpmCode: null, quantity: 3, unitPrice: 850.00, isGlossed: false },
      { description: 'Apendicectomia laparoscópica', tussCode: '30715016', cbhpmCode: '5.07.15.01-6', quantity: 1, unitPrice: 5800.00, isGlossed: false },
      { description: 'Anestesia geral — hora', tussCode: '30202016', cbhpmCode: '2.02.02.01-6', quantity: 2, unitPrice: 800.00, isGlossed: false },
      { description: 'Sala cirúrgica e material', tussCode: '31008020', cbhpmCode: null, quantity: 1, unitPrice: 1500.00, isGlossed: false },
      { description: 'Antibioticoprofilaxia cirúrgica', tussCode: '30714026', cbhpmCode: null, quantity: 1, unitPrice: 150.00, isGlossed: false },
    ],
  },
  // ── Roberto Alves Mendes — ambulatorial — Unimed Nacional, PAGA ──
  {
    patientCpf: '22233344455',
    planName: 'Unimed Nacional',
    status: BillStatus.PAID,
    totalAmount: 620.00,
    discountAmount: 0,
    paidAmount: 620.00,
    paidAt: dt('2026-04-20T14:30:00'),
    nfseNumber: 'NFSE-2026-00387',
    tissGuideNumber: 'TISS-2026-UN-00744',
    closedAt: dt('2026-04-20T14:30:00'),
    discountApprovedBy: null,
    items: [
      { description: 'Consulta cardiológica', tussCode: '10101257', cbhpmCode: '1.01.01.25-7', quantity: 1, unitPrice: 250.00, isGlossed: false },
      { description: 'ECG de 12 derivações', tussCode: '40302320', cbhpmCode: '4.03.02.32-0', quantity: 1, unitPrice: 90.00, isGlossed: false },
      { description: 'Ecocardiograma transtorácico', tussCode: '40701065', cbhpmCode: '4.07.01.06-5', quantity: 1, unitPrice: 280.00, isGlossed: false },
    ],
  },
  // ── Juliana Souza Ferreira — ambulatorial — Particular, PAGA ──
  {
    patientCpf: '66677788833',
    planName: 'Particular',
    status: BillStatus.PAID,
    totalAmount: 480.00,
    discountAmount: 0,
    paidAmount: 480.00,
    paidAt: dt('2026-05-10T11:00:00'),
    nfseNumber: 'NFSE-2026-00395',
    tissGuideNumber: null,
    closedAt: dt('2026-05-10T11:00:00'),
    discountApprovedBy: null,
    items: [
      { description: 'Consulta dermatológica', tussCode: '10101079', cbhpmCode: '1.01.01.07-9', quantity: 1, unitPrice: 220.00, isGlossed: false },
      { description: 'Dermatoscopia digital', tussCode: '40901273', cbhpmCode: '4.09.01.27-3', quantity: 1, unitPrice: 180.00, isGlossed: false },
      { description: 'Biopsia cutânea (punch)', tussCode: '31009218', cbhpmCode: '3.10.09.21-8', quantity: 1, unitPrice: 80.00, isGlossed: false },
    ],
  },
  // ── Beatriz Carvalho Moura (Asma pediátrica) — internação ATIVA — SUS ──
  {
    patientCpf: '88899900022',
    hospitalizationPatientCpf: '88899900022',
    hospitalizationAdmittedAt: dt('2026-06-02T16:45:00'),
    planName: 'SUS',
    status: BillStatus.OPEN,
    totalAmount: 3500.00,
    discountAmount: 3500.00,
    paidAmount: 0,
    paidAt: null,
    nfseNumber: null,
    tissGuideNumber: null,
    closedAt: null,
    discountApprovedBy: 'Sistema SUS',
    items: [
      { description: 'Diária de internação pediátrica — 4 dias', tussCode: '10101047', cbhpmCode: null, quantity: 4, unitPrice: 700.00, isGlossed: false },
      { description: 'Broncodilatador nebulizado (sulfato de salbutamol) — sessões', tussCode: '30601034', cbhpmCode: null, quantity: 8, unitPrice: 60.00, isGlossed: false },
      { description: 'Corticoterapia IV (metilprednisolona 2mg/kg/dia)', tussCode: '30107018', cbhpmCode: null, quantity: 4, unitPrice: 35.00, isGlossed: false },
      { description: 'Espirometria pediátrica', tussCode: '40201013', cbhpmCode: null, quantity: 1, unitPrice: 120.00, isGlossed: false },
    ],
  },
  // ── Paulo Henrique (DPOC) — internação ATIVA — Hapvida, CONTESTADA ──
  {
    patientCpf: '55566677700',
    hospitalizationPatientCpf: '55566677700',
    hospitalizationAdmittedAt: dt('2026-05-30T14:00:00'),
    planName: 'Hapvida Total',
    status: BillStatus.CONTESTED,
    totalAmount: 18500.00,
    discountAmount: 0,
    paidAmount: 0,
    paidAt: null,
    nfseNumber: null,
    tissGuideNumber: 'TISS-2026-HV-00589',
    closedAt: null,
    discountApprovedBy: null,
    items: [
      { description: 'Diária de UTI Adulto — 7 dias', tussCode: '10101039', cbhpmCode: null, quantity: 7, unitPrice: 1500.00, isGlossed: false },
      { description: 'Ventilação não-invasiva (VNI) BiPAP — diária', tussCode: '30703048', cbhpmCode: '3.07.03.04-8', quantity: 7, unitPrice: 380.00, isGlossed: true },
      { description: 'Broncoscopia diagnóstica', tussCode: '30602027', cbhpmCode: '3.06.02.02-6', quantity: 1, unitPrice: 1860.00, isGlossed: false },
      { description: 'Gasometria arterial seriada', tussCode: '40302386', cbhpmCode: null, quantity: 5, unitPrice: 90.00, isGlossed: false },
      { description: 'Antibioticoterapia — levofloxacino 500mg IV', tussCode: '30714050', cbhpmCode: null, quantity: 7, unitPrice: 85.00, isGlossed: false },
    ],
  },
];

type GlosaSeed = {
  billNfseOrTiss: string; // nfseNumber or tissGuideNumber to lookup the bill
  billItemDescription: string | null; // null = whole bill glosa
  reason: string;
  amount: number;
  status: GlosaStatus;
  contestedAt: Date | null;
  resolvedAt: Date | null;
  resolution: string | null;
  contestedBy: string | null;
};

const GLOSA_DATA: GlosaSeed[] = [
  // Fernanda Lima (Unimed) — pulsoterapia glosada, contestada e aceita
  {
    billNfseOrTiss: 'TISS-2026-UN-00892',
    billItemDescription: 'Pulsoterapia metilprednisolona 1g IV — 3 sessões',
    reason: 'Cobertura excedente ao limite contratual de 2 sessões por internação.',
    amount: 480.00,
    status: GlosaStatus.ACCEPTED,
    contestedAt: dt('2026-05-28T09:00:00'),
    resolvedAt: dt('2026-05-29T15:00:00'),
    resolution: 'Glosa aceita após análise documental. Terceira sessão de pulsoterapia coberta mediante laudo médico complementar.',
    contestedBy: 'Dra. Camila Torres',
  },
  // Paulo Henrique (Hapvida) — VNI glosada, em contestação
  {
    billNfseOrTiss: 'TISS-2026-HV-00589',
    billItemDescription: 'Ventilação não-invasiva (VNI) BiPAP — diária',
    reason: 'Código TUSS 30703048 requer autorização prévia para uso superior a 48 horas. Autorização não localizada.',
    amount: 2660.00,
    status: GlosaStatus.CONTESTED,
    contestedAt: dt('2026-06-04T10:30:00'),
    resolvedAt: null,
    resolution: null,
    contestedBy: 'Dr. Henrique Bastos',
  },
  // Paulo Henrique (Hapvida) — segunda glosa pendente
  {
    billNfseOrTiss: 'TISS-2026-HV-00589',
    billItemDescription: null,
    reason: 'Internação em UTI sem autorização prévia renovada após 72 horas conforme contrato.',
    amount: 4500.00,
    status: GlosaStatus.PENDING,
    contestedAt: null,
    resolvedAt: null,
    resolution: null,
    contestedBy: null,
  },
];

// ─── Notifications Data ────────────────────────────────────────────────────────

type NotificationSeed = {
  userCpf: string | null;
  patientCpf: string | null;
  type: AppNotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  channel: NotificationChannel;
  status: AppNotificationStatus;
  readAt: Date | null;
  confirmedAt: Date | null;
  scheduledFor: Date | null;
  sentAt: Date | null;
};

const NOTIFICATION_DATA: NotificationSeed[] = [
  // ── Lembretes de consulta (EMAIL) ───────────────────────────────────────────
  {
    userCpf: null,
    patientCpf: '98765432100', // Ana Paula Rodrigues
    type: AppNotificationType.APPOINTMENT_REMINDER,
    priority: NotificationPriority.NORMAL,
    title: 'Lembrete: Consulta amanhã',
    message: 'Olá Ana Paula, você tem uma consulta agendada para amanhã às 09:00. Por favor, chegue com 15 minutos de antecedência.',
    channel: NotificationChannel.EMAIL,
    status: AppNotificationStatus.READ,
    readAt: dt('2026-04-09T20:30:00'),
    confirmedAt: dt('2026-04-09T20:31:00'),
    scheduledFor: dt('2026-04-09T08:00:00'),
    sentAt: dt('2026-04-09T08:02:00'),
  },
  {
    userCpf: null,
    patientCpf: '11122233396', // José Carlos Pereira
    type: AppNotificationType.APPOINTMENT_REMINDER,
    priority: NotificationPriority.NORMAL,
    title: 'Lembrete: Consulta amanhã',
    message: 'Olá José Carlos, você tem uma consulta cardiológica agendada para amanhã às 14:00.',
    channel: NotificationChannel.SMS,
    status: AppNotificationStatus.SENT,
    readAt: null,
    confirmedAt: null,
    scheduledFor: dt('2026-04-13T08:00:00'),
    sentAt: dt('2026-04-13T08:01:00'),
  },
  // ── Confirmação de agendamento ──────────────────────────────────────────────
  {
    userCpf: null,
    patientCpf: '55566677700', // Paulo Henrique Nascimento
    type: AppNotificationType.APPOINTMENT_CONFIRMATION,
    priority: NotificationPriority.NORMAL,
    title: 'Consulta confirmada',
    message: 'Sua consulta com Dr. Henrique Bastos foi confirmada para 05/05/2026 às 10:00. Guia TISS emitida.',
    channel: NotificationChannel.EMAIL,
    status: AppNotificationStatus.READ,
    readAt: dt('2026-04-20T10:05:00'),
    confirmedAt: dt('2026-04-20T10:06:00'),
    scheduledFor: dt('2026-04-19T16:00:00'),
    sentAt: dt('2026-04-19T16:03:00'),
  },
  // ── Resultado de exame ──────────────────────────────────────────────────────
  {
    userCpf: null,
    patientCpf: '77788899911', // Carlos Eduardo Santos
    type: AppNotificationType.EXAM_RESULT,
    priority: NotificationPriority.NORMAL,
    title: 'Resultado disponível: Hemograma Completo',
    message: 'O resultado do seu exame "Hemograma Completo" já está disponível no portal. Acesse para visualizar.',
    channel: NotificationChannel.IN_APP,
    status: AppNotificationStatus.READ,
    readAt: dt('2026-03-25T14:00:00'),
    confirmedAt: null,
    scheduledFor: null,
    sentAt: dt('2026-03-25T11:30:00'),
  },
  {
    userCpf: null,
    patientCpf: '44455566878', // Fernanda Lima Costa
    type: AppNotificationType.EXAM_RESULT,
    priority: NotificationPriority.NORMAL,
    title: 'Resultado disponível: Painel de Autoimunidade',
    message: 'O resultado do seu exame "Painel de Autoimunidade (ANA, anti-dsDNA)" está disponível. Por favor, agende retorno médico.',
    channel: NotificationChannel.EMAIL,
    status: AppNotificationStatus.SENT,
    readAt: null,
    confirmedAt: null,
    scheduledFor: null,
    sentAt: dt('2026-05-18T09:00:00'),
  },
  // ── Exame crítico ──────────────────────────────────────────────────────────
  {
    userCpf: '10193052055', // Dr. Rafael Mendes (notificado sobre paciente)
    patientCpf: '11122233396', // José Carlos — troponina muito alta
    type: AppNotificationType.EXAM_CRITICAL,
    priority: NotificationPriority.CRITICAL,
    title: '⚠️ ALERTA: Valor crítico — Troponina I',
    message: 'ATENÇÃO: Troponina I = 4.82 ng/mL (Ref: < 0.04). Valor muito acima do limite crítico. Paciente: José Carlos Pereira. Requer avaliação imediata.',
    channel: NotificationChannel.IN_APP,
    status: AppNotificationStatus.READ,
    readAt: dt('2026-05-28T09:05:00'),
    confirmedAt: dt('2026-05-28T09:06:00'),
    scheduledFor: null,
    sentAt: dt('2026-05-28T09:00:00'),
  },
  {
    userCpf: '10193052055', // Dr. Rafael Mendes
    patientCpf: '11122233396',
    type: AppNotificationType.EXAM_CRITICAL,
    priority: NotificationPriority.CRITICAL,
    title: '⚠️ ALERTA: Valor crítico — Troponina I',
    message: 'ATENÇÃO: Troponina I = 4.82 ng/mL (Ref: < 0.04). Paciente: José Carlos Pereira. Requer avaliação imediata.',
    channel: NotificationChannel.SMS,
    status: AppNotificationStatus.SENT,
    readAt: null,
    confirmedAt: null,
    scheduledFor: null,
    sentAt: dt('2026-05-28T09:01:00'),
  },
  // ── Estoque baixo de medicamento ────────────────────────────────────────────
  {
    userCpf: '52998224725', // Admin (farmacêutico/gestor)
    patientCpf: null,
    type: AppNotificationType.MEDICATION_LOW_STOCK,
    priority: NotificationPriority.HIGH,
    title: 'Estoque crítico: Insulina NPH 100UI/mL',
    message: 'O estoque de Insulina NPH 100UI/mL está em nível crítico (8 unidades restantes). Reposição urgente recomendada.',
    channel: NotificationChannel.IN_APP,
    status: AppNotificationStatus.READ,
    readAt: dt('2026-06-01T09:10:00'),
    confirmedAt: null,
    scheduledFor: null,
    sentAt: dt('2026-06-01T09:00:00'),
  },
  {
    userCpf: '52998224725', // Admin
    patientCpf: null,
    type: AppNotificationType.MEDICATION_EXPIRING,
    priority: NotificationPriority.HIGH,
    title: 'Medicamento próximo ao vencimento: Vancomicina 500mg',
    message: 'Lote VAN-2024-001 de Vancomicina 500mg vence em 15 dias (20/06/2026). Quantidade: 150 unidades. Considere dispensação prioritária.',
    channel: NotificationChannel.EMAIL,
    status: AppNotificationStatus.SENT,
    readAt: null,
    confirmedAt: null,
    scheduledFor: null,
    sentAt: dt('2026-06-05T07:00:00'),
  },
  // ── Alerta de internação ────────────────────────────────────────────────────
  {
    userCpf: '10193052055', // Dr. Rafael Mendes
    patientCpf: '11122233396', // José Carlos
    type: AppNotificationType.HOSPITALIZATION_ALERT,
    priority: NotificationPriority.HIGH,
    title: 'Paciente internado: UTI Adulto',
    message: 'José Carlos Pereira foi internado na UTI Adulto (leito UTI-01) sob sua responsabilidade. Diagnóstico: IAM anterior extenso.',
    channel: NotificationChannel.IN_APP,
    status: AppNotificationStatus.READ,
    readAt: dt('2026-05-28T10:00:00'),
    confirmedAt: dt('2026-05-28T10:01:00'),
    scheduledFor: null,
    sentAt: dt('2026-05-28T08:45:00'),
  },
  // ── Geral ──────────────────────────────────────────────────────────────────
  {
    userCpf: '52998224725', // Admin
    patientCpf: null,
    type: AppNotificationType.GENERAL,
    priority: NotificationPriority.NORMAL,
    title: 'Manutenção programada do sistema',
    message: 'O sistema passará por manutenção no dia 15/06/2026 das 02:00 às 04:00. Durante este período o acesso estará indisponível.',
    channel: NotificationChannel.IN_APP,
    status: AppNotificationStatus.PENDING,
    readAt: null,
    confirmedAt: null,
    scheduledFor: dt('2026-06-14T22:00:00'),
    sentAt: null,
  },
  {
    userCpf: '45678912355', // Dra. Camila Torres
    patientCpf: null,
    type: AppNotificationType.GENERAL,
    priority: NotificationPriority.NORMAL,
    title: 'Nova diretriz clínica publicada',
    message: 'A diretriz atualizada para manejo de Nefrite Lúpica (ACR 2026) está disponível na biblioteca digital do sistema.',
    channel: NotificationChannel.IN_APP,
    status: AppNotificationStatus.READ,
    readAt: dt('2026-05-20T11:30:00'),
    confirmedAt: null,
    scheduledFor: null,
    sentAt: dt('2026-05-20T08:00:00'),
  },
  {
    userCpf: '78912345655', // Dr. Henrique Bastos
    patientCpf: null,
    type: AppNotificationType.GENERAL,
    priority: NotificationPriority.NORMAL,
    title: 'Atualização de escala — Junho 2026',
    message: 'A escala de plantões de Junho 2026 foi publicada. Acesse o módulo de RH para visualizar seus horários.',
    channel: NotificationChannel.IN_APP,
    status: AppNotificationStatus.SENT,
    readAt: null,
    confirmedAt: null,
    scheduledFor: null,
    sentAt: dt('2026-05-28T07:00:00'),
  },
];

type NotificationPreferenceSeed = {
  userCpf: string;
  type: AppNotificationType;
  channel: NotificationChannel;
  isEnabled: boolean;
};

const NOTIFICATION_PREFERENCE_DATA: NotificationPreferenceSeed[] = [
  // Admin
  { userCpf: '52998224725', type: AppNotificationType.MEDICATION_LOW_STOCK, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '52998224725', type: AppNotificationType.MEDICATION_LOW_STOCK, channel: NotificationChannel.EMAIL, isEnabled: true },
  { userCpf: '52998224725', type: AppNotificationType.MEDICATION_EXPIRING, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '52998224725', type: AppNotificationType.MEDICATION_EXPIRING, channel: NotificationChannel.EMAIL, isEnabled: true },
  { userCpf: '52998224725', type: AppNotificationType.GENERAL, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '52998224725', type: AppNotificationType.GENERAL, channel: NotificationChannel.EMAIL, isEnabled: false },
  // Dr. Rafael Mendes
  { userCpf: '10193052055', type: AppNotificationType.EXAM_CRITICAL, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '10193052055', type: AppNotificationType.EXAM_CRITICAL, channel: NotificationChannel.SMS, isEnabled: true },
  { userCpf: '10193052055', type: AppNotificationType.EXAM_CRITICAL, channel: NotificationChannel.EMAIL, isEnabled: true },
  { userCpf: '10193052055', type: AppNotificationType.EXAM_RESULT, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '10193052055', type: AppNotificationType.HOSPITALIZATION_ALERT, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '10193052055', type: AppNotificationType.HOSPITALIZATION_ALERT, channel: NotificationChannel.SMS, isEnabled: true },
  { userCpf: '10193052055', type: AppNotificationType.GENERAL, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '10193052055', type: AppNotificationType.GENERAL, channel: NotificationChannel.EMAIL, isEnabled: false },
  // Dra. Camila Torres
  { userCpf: '45678912355', type: AppNotificationType.EXAM_CRITICAL, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '45678912355', type: AppNotificationType.EXAM_CRITICAL, channel: NotificationChannel.EMAIL, isEnabled: true },
  { userCpf: '45678912355', type: AppNotificationType.EXAM_CRITICAL, channel: NotificationChannel.SMS, isEnabled: false },
  { userCpf: '45678912355', type: AppNotificationType.EXAM_RESULT, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '45678912355', type: AppNotificationType.HOSPITALIZATION_ALERT, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '45678912355', type: AppNotificationType.GENERAL, channel: NotificationChannel.IN_APP, isEnabled: true },
  // Dr. Henrique Bastos
  { userCpf: '78912345655', type: AppNotificationType.EXAM_CRITICAL, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '78912345655', type: AppNotificationType.EXAM_CRITICAL, channel: NotificationChannel.SMS, isEnabled: true },
  { userCpf: '78912345655', type: AppNotificationType.EXAM_RESULT, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '78912345655', type: AppNotificationType.HOSPITALIZATION_ALERT, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '78912345655', type: AppNotificationType.GENERAL, channel: NotificationChannel.IN_APP, isEnabled: true },
  { userCpf: '78912345655', type: AppNotificationType.GENERAL, channel: NotificationChannel.SMS, isEnabled: false },
];

// ─── Main ──────────────────────────────────────────────────────────────────────
async function seed() {
  console.log('🌱 Iniciando seed...\n');

  const dataSource = new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL,
    synchronize: false,
    logging: false,
    entities: [
      User,
      Patient,
      Allergy,
      ChronicCondition,
      Guardian,
      Appointment,
      AppointmentNotification,
      WaitListEntry,
      Ward,
      Bed,
      Hospitalization,
      BedTransfer,
      MedicalRecord,
      MedicalEntry,
      MedicalEntryAmendment,
      Prescription,
      PrescriptionItem,
      Staff,
      Schedule,
      Leave,
      Supplier,
      Medication,
      MedicationInteraction,
      Batch,
      Dispensation,
      DispensationItem,
      ExamType,
      ExamOrder,
      ExamResult,
      AuditLog,
      PatientHistory,
      LoginAttempt,
      InsurancePlan,
      WaitingPeriod,
      Coverage,
      Bill,
      BillItem,
      Glosa,
      Notification,
      NotificationPreference,
    ],
  });

  await dataSource.initialize();
  console.log('✅ Conectado ao banco de dados\n');

  const userRepo = dataSource.getRepository(User);
  const patientRepo = dataSource.getRepository(Patient);
  const allergyRepo = dataSource.getRepository(Allergy);
  const chronicRepo = dataSource.getRepository(ChronicCondition);
  const guardianRepo = dataSource.getRepository(Guardian);
  const appointmentRepo = dataSource.getRepository(Appointment);
  const waitListRepo = dataSource.getRepository(WaitListEntry);
  const wardRepo = dataSource.getRepository(Ward);
  const bedRepo = dataSource.getRepository(Bed);
  const hospRepo = dataSource.getRepository(Hospitalization);
  const bedTransferRepo = dataSource.getRepository(BedTransfer);
  const medRecordRepo = dataSource.getRepository(MedicalRecord);
  const medEntryRepo = dataSource.getRepository(MedicalEntry);
  const amendmentRepo = dataSource.getRepository(MedicalEntryAmendment);
  const prescriptionRepo = dataSource.getRepository(Prescription);
  const prescItemRepo = dataSource.getRepository(PrescriptionItem);
  const staffRepo = dataSource.getRepository(Staff);
  const scheduleRepo = dataSource.getRepository(Schedule);
  const leaveRepo = dataSource.getRepository(Leave);
  const supplierRepo = dataSource.getRepository(Supplier);
  const medicationRepo = dataSource.getRepository(Medication);
  const interactionRepo = dataSource.getRepository(MedicationInteraction);
  const batchRepo = dataSource.getRepository(Batch);
  const dispensationRepo = dataSource.getRepository(Dispensation);
  const dispItemRepo = dataSource.getRepository(DispensationItem);
  const prescriptionRepo2 = dataSource.getRepository(Prescription);
  const examTypeRepo = dataSource.getRepository(ExamType);
  const examOrderRepo = dataSource.getRepository(ExamOrder);
  const examResultRepo = dataSource.getRepository(ExamResult);
  const apptNotifRepo = dataSource.getRepository(AppointmentNotification);
  const auditLogRepo = dataSource.getRepository(AuditLog);
  const patientHistoryRepo = dataSource.getRepository(PatientHistory);
  const loginAttemptRepo = dataSource.getRepository(LoginAttempt);
  const insurancePlanRepo = dataSource.getRepository(InsurancePlan);
  const waitingPeriodRepo = dataSource.getRepository(WaitingPeriod);
  const coverageRepo = dataSource.getRepository(Coverage);
  const billRepo = dataSource.getRepository(Bill);
  const billItemRepo = dataSource.getRepository(BillItem);
  const glosaRepo = dataSource.getRepository(Glosa);
  const notificationRepo = dataSource.getRepository(Notification);
  const notifPrefRepo = dataSource.getRepository(NotificationPreference);

  // ── Admin ──────────────────────────────────────────────────────────────────
  console.log('👤 Verificando usuário admin...');
  const existingAdmin = await userRepo.findOne({ where: [{ cpf: ADMIN_CPF }, { email: ADMIN_EMAIL }] });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await userRepo.save(
      userRepo.create({
        name: ADMIN_NAME,
        cpf: ADMIN_CPF,
        email: ADMIN_EMAIL,
        passwordHash,
        role: 'ADMIN',
        isActive: true,
        isBlocked: false,
        failedLoginCount: 0,
        blockedUntil: null,
        lastLoginAt: null,
        crm: null,
        crmState: null,
        crmExpiresAt: null,
        coren: null,
      }),
    );
    console.log('   ✅ Admin criado\n');
  } else {
    console.log('   ⚠️  Admin já existe — pulando\n');
  }

  // ── Doctors ────────────────────────────────────────────────────────────────
  console.log('🩺 Criando médicos...');
  const doctorIds: string[] = [];
  const doctorCpfs: string[] = [];
  const PASSWORD = 'Senha@123456';
  const passwordHash = await bcrypt.hash(PASSWORD, 12);

  for (const doc of DOCTORS) {
    let user = await userRepo.findOne({ where: [{ cpf: doc.cpf }, { email: doc.email }] });
    if (!user) {
      user = await userRepo.save(
        userRepo.create({
          name: doc.name,
          cpf: doc.cpf,
          email: doc.email,
          passwordHash,
          role: doc.role,
          isActive: true,
          isBlocked: false,
          failedLoginCount: 0,
          blockedUntil: null,
          lastLoginAt: null,
          crm: doc.crm,
          crmState: doc.crmState,
          crmExpiresAt: doc.crmExpiresAt,
          coren: null,
        }),
      );
      console.log(`   ✅ ${doc.name.padEnd(30)} ${doc.crm}`);
    } else {
      console.log(`   ⚠️  ${doc.name.padEnd(30)} já existe`);
    }
    doctorIds.push(user.id);
    doctorCpfs.push(doc.cpf);
  }

  // Build cpf → userId map for all users
  const userMap = new Map<string, string>();
  const allUsers = await userRepo.find();
  for (const u of allUsers) userMap.set(u.cpf, u.id);

  // ── Patients ───────────────────────────────────────────────────────────────
  console.log('\n🏥 Criando pacientes...');
  let pCreated = 0,
    pSkipped = 0;
  const patientMap = new Map<string, string>(); // cpf → id

  for (const data of PATIENTS) {
    let patient = await patientRepo.findOne({ where: { cpf: data.cpf } });
    if (!patient) {
      patient = await patientRepo.save(patientRepo.create(data));

      const allergies = ALLERGIES[data.cpf] ?? [];
      for (const a of allergies) await allergyRepo.save(allergyRepo.create({ ...a, patientId: patient.id }));

      const conditions = CHRONIC_CONDITIONS[data.cpf] ?? [];
      for (const c of conditions) await chronicRepo.save(chronicRepo.create({ ...c, patientId: patient.id }));

      const guardian = GUARDIANS[data.cpf];
      if (guardian) await guardianRepo.save(guardianRepo.create({ ...guardian, patientId: patient.id }));

      const flags = [
        (ALLERGIES[data.cpf]?.length ?? 0) > 0 ? `${ALLERGIES[data.cpf]!.length} alergia(s)` : null,
        (CHRONIC_CONDITIONS[data.cpf]?.length ?? 0) > 0 ? `${CHRONIC_CONDITIONS[data.cpf]!.length} crônica(s)` : null,
        GUARDIANS[data.cpf] ? 'responsável' : null,
      ]
        .filter(Boolean)
        .join(', ');
      console.log(`   ✅ ${data.name.padEnd(35)} ${data.medicalRecordNumber}${flags ? `  [${flags}]` : ''}`);
      pCreated++;
    } else {
      pSkipped++;
    }
    patientMap.set(data.cpf, patient.id);
  }
  if (pSkipped) console.log(`   ⚠️  ${pSkipped} paciente(s) já existiam — pulando`);

  // ── Appointments ───────────────────────────────────────────────────────────
  console.log('\n📅 Criando agendamentos...');

  const doctorMap = new Map<string, string>();
  for (let i = 0; i < DOCTORS.length; i++) {
    doctorMap.set(DOCTORS[i]!.cpf, doctorIds[i]!);
  }

  const appts = buildAppointments(doctorCpfs);
  const statusCounts: Record<string, number> = {};
  let aCreated = 0,
    aSkipped = 0;

  for (const appt of appts) {
    const patientId = patientMap.get(appt.patientCpf);
    const doctorId = doctorMap.get(appt.doctorCpf);
    if (!patientId || !doctorId) continue;

    const exists = await appointmentRepo.findOne({
      where: { patientId, doctorId, scheduledAt: appt.scheduledAt },
    });
    if (exists) {
      aSkipped++;
      continue;
    }

    const label = `${AppointmentStatus[appt.status].padEnd(11)} ${appt.scheduledAt.toISOString().slice(0, 16).replace('T', ' ')}`;

    await appointmentRepo.save(
      appointmentRepo.create({
        patientId,
        doctorId,
        scheduledAt: appt.scheduledAt,
        durationMinutes: appt.durationMinutes,
        type: appt.type,
        status: appt.status,
        reason: appt.reason,
        notes: appt.notes ?? null,
        cancelReason: appt.cancelReason ?? null,
        cancelledAt: appt.cancelledAt ?? null,
        cancelledBy: appt.cancelReason ? doctorId : null,
        confirmedAt: appt.confirmedAt ?? null,
        parentAppointmentId: null,
        rescheduledCount: 0,
        idempotencyKey: null,
      }),
    );

    statusCounts[appt.status] = (statusCounts[appt.status] ?? 0) + 1;
    console.log(`   ✅ ${label}  ${appt.reason.slice(0, 38).padEnd(38)}`);
    aCreated++;
  }
  if (aSkipped) console.log(`   ⚠️  ${aSkipped} agendamento(s) já existiam — pulando`);

  // ── Wait List ──────────────────────────────────────────────────────────────
  console.log('\n⏳ Criando fila de espera...');

  const cancelledFernanda = await appointmentRepo.findOne({
    where: { patientId: patientMap.get('22233344455'), status: AppointmentStatus.CANCELLED },
  });
  const cancelledBeatriz = await appointmentRepo.findOne({
    where: { patientId: patientMap.get('66677788833'), status: AppointmentStatus.CANCELLED },
  });

  type WaitSeed = {
    patientCpf: string;
    doctorCpf: string;
    status: WaitListStatus;
    preferredDate: Date | null;
    cancelledAppointmentId: string | null;
    notifiedAt: Date | null;
    label: string;
  };

  const WAIT_LIST: WaitSeed[] = [
    {
      patientCpf: '22233344455',
      doctorCpf: DOCTORS[1]!.cpf,
      status: WaitListStatus.WAITING,
      preferredDate: dt('2026-06-20T15:00:00'),
      cancelledAppointmentId: cancelledFernanda?.id ?? null,
      notifiedAt: null,
      label: 'WAITING   — Fernanda (vinculada a consulta cancelada)',
    },
    {
      patientCpf: '66677788833',
      doctorCpf: DOCTORS[0]!.cpf,
      status: WaitListStatus.NOTIFIED,
      preferredDate: dt('2026-06-05T09:00:00'),
      cancelledAppointmentId: cancelledBeatriz?.id ?? null,
      notifiedAt: dt('2026-06-02T11:00:00'),
      label: 'NOTIFIED  — Beatriz (vaga disponível notificada)',
    },
    {
      patientCpf: '33344455560',
      doctorCpf: DOCTORS[1]!.cpf,
      status: WaitListStatus.WAITING,
      preferredDate: dt('2026-06-25T09:00:00'),
      cancelledAppointmentId: null,
      notifiedAt: null,
      label: 'WAITING   — Paulo (proativo, sem consulta cancelada)',
    },
    {
      patientCpf: '77788899911',
      doctorCpf: DOCTORS[2]!.cpf,
      status: WaitListStatus.WAITING,
      preferredDate: null,
      cancelledAppointmentId: null,
      notifiedAt: null,
      label: 'WAITING   — Carlos (sem data preferencial)',
    },
    {
      patientCpf: '55566677700',
      doctorCpf: DOCTORS[2]!.cpf,
      status: WaitListStatus.SCHEDULED,
      preferredDate: dt('2026-06-20T10:00:00'),
      cancelledAppointmentId: null,
      notifiedAt: dt('2026-05-28T09:30:00'),
      label: 'SCHEDULED — Roberto (vaga aceita, consulta agendada)',
    },
    {
      patientCpf: '44455566878',
      doctorCpf: DOCTORS[0]!.cpf,
      status: WaitListStatus.EXPIRED,
      preferredDate: dt('2026-05-01T14:00:00'),
      cancelledAppointmentId: null,
      notifiedAt: null,
      label: 'EXPIRED   — Ana Paula (prazo expirado sem resposta)',
    },
  ];

  let wCreated = 0,
    wSkipped = 0;
  for (const entry of WAIT_LIST) {
    const patientId = patientMap.get(entry.patientCpf);
    const doctorId = doctorMap.get(entry.doctorCpf);
    if (!patientId || !doctorId) continue;

    const exists = await waitListRepo.findOne({ where: { patientId, doctorId } });
    if (exists) {
      wSkipped++;
      continue;
    }

    await waitListRepo.save(
      waitListRepo.create({
        patientId,
        doctorId,
        status: entry.status,
        preferredDate: entry.preferredDate,
        cancelledAppointmentId: entry.cancelledAppointmentId,
        notifiedAt: entry.notifiedAt,
      }),
    );
    console.log(`   ✅ ${entry.label}`);
    wCreated++;
  }
  if (wSkipped) console.log(`   ⚠️  ${wSkipped} entrada(s) já existiam — pulando`);

  // ── Wards ──────────────────────────────────────────────────────────────────
  console.log('\n🏗️  Criando alas hospitalares...');
  const wardMap = new Map<string, string>(); // name → id
  let wrCreated = 0,
    wrSkipped = 0;

  for (const w of WARD_DATA) {
    let ward = await wardRepo.findOne({ where: { name: w.name } });
    if (!ward) {
      ward = await wardRepo.save(wardRepo.create({ ...w, isActive: true }));
      console.log(`   ✅ ${w.name.padEnd(25)} ${w.type}`);
      wrCreated++;
    } else {
      wrSkipped++;
    }
    wardMap.set(w.name, ward.id);
  }
  if (wrSkipped) console.log(`   ⚠️  ${wrSkipped} ala(s) já existiam — pulando`);

  // ── Beds ───────────────────────────────────────────────────────────────────
  console.log('\n🛏️  Criando leitos...');
  const bedMap = new Map<string, string>(); // `${wardName}:${number}` → id
  let bCreated = 0,
    bSkipped = 0;

  for (const [wardName, beds] of Object.entries(BED_DATA)) {
    const wardId = wardMap.get(wardName);
    if (!wardId) continue;

    for (const b of beds) {
      let bed = await bedRepo.findOne({ where: { wardId, number: b.number } });
      if (!bed) {
        bed = await bedRepo.save(bedRepo.create({ ...b, wardId, isActive: true }));
        console.log(`   ✅ ${b.number.padEnd(10)} ${b.type.padEnd(12)} ${b.status.padEnd(12)} → ${wardName}`);
        bCreated++;
      } else {
        bSkipped++;
      }
      bedMap.set(`${wardName}:${b.number}`, bed.id);
    }
  }
  if (bSkipped) console.log(`   ⚠️  ${bSkipped} leito(s) já existiam — pulando`);

  // ── Hospitalizations ───────────────────────────────────────────────────────
  console.log('\n🏨 Criando internações...');
  const hospMap = new Map<string, string>(); // patientCpf → hospitalizationId (para BedTransfer e MedEntry)
  let hCreated = 0,
    hSkipped = 0;

  for (const h of HOSPITALIZATION_DATA) {
    const patientId = patientMap.get(h.patientCpf);
    const bedId = bedMap.get(`${h.wardName}:${h.bedNumber}`);
    const doctorId = userMap.get(h.doctorCpf);
    if (!patientId || !bedId || !doctorId) {
      console.log(`   ⚠️  Pulando internação — dados incompletos (cpf: ${h.patientCpf})`);
      continue;
    }

    const exists = await hospRepo.findOne({ where: { patientId, admittedAt: h.admittedAt } });
    if (exists) {
      hSkipped++;
      hospMap.set(h.patientCpf, exists.id);
      continue;
    }

    const hosp = await hospRepo.save(
      hospRepo.create({
        patientId,
        bedId,
        admittingDoctorId: doctorId,
        admittedAt: h.admittedAt,
        status: h.status,
        diagnosisAtAdmission: h.diagnosisAtAdmission,
        authorizedDays: h.authorizedDays,
        dailyRate: h.dailyRate,
        insurancePlanId: null,
        dischargedAt: h.dischargedAt ?? null,
        dischargedBy: h.dischargedBy ?? null,
        dischargeReason: h.dischargeReason ?? null,
        dischargeCondition: h.dischargeCondition ?? null,
      }),
    );
    hospMap.set(h.patientCpf, hosp.id);

    const statusLabel = h.status === HospitalizationStatus.ACTIVE ? '🟢 ACTIVE    ' : '⚪ DISCHARGED';
    const patientData = PATIENTS.find((p) => p.cpf === h.patientCpf);
    console.log(
      `   ✅ ${statusLabel} ${(patientData?.name ?? h.patientCpf).padEnd(30)} → ${h.wardName} / ${h.bedNumber}`,
    );
    hCreated++;
  }
  if (hSkipped) console.log(`   ⚠️  ${hSkipped} internação(ões) já existiam — pulando`);

  // ── Bed Transfer (Carlos Eduardo: GA-103 → GB-201) ─────────────────────────
  console.log('\n🔄 Criando transferência de leito...');
  const carlosHospId = hospMap.get('77788899911');
  const fromBedId = bedMap.get('Enfermaria Geral A:GA-103');
  const toBedId = bedMap.get('Enfermaria Geral B:GB-201');

  if (carlosHospId && fromBedId && toBedId) {
    const existsTransfer = await bedTransferRepo.findOne({ where: { hospitalizationId: carlosHospId } });
    if (!existsTransfer) {
      await bedTransferRepo.save(
        bedTransferRepo.create({
          hospitalizationId: carlosHospId,
          fromBedId,
          toBedId,
          reason: 'Transferência para enfermaria pós-operatória após apendicectomia laparoscópica',
          transferredAt: dt('2026-06-03T14:00:00'),
          transferredBy: 'Dr. Rafael Mendes',
        }),
      );
      console.log('   ✅ Carlos Eduardo: GA-103 → GB-201 (pós-operatório)');
    } else {
      console.log('   ⚠️  Transferência já existe — pulando');
    }
  }

  // ── Medical Records ────────────────────────────────────────────────────────
  console.log('\n📁 Criando prontuários...');
  const medRecordMap = new Map<string, string>(); // patientCpf → medicalRecordId
  let mrCreated = 0,
    mrSkipped = 0;

  for (const [cpf, patientId] of patientMap) {
    let record = await medRecordRepo.findOne({ where: { patientId } });
    if (!record) {
      record = await medRecordRepo.save(medRecordRepo.create({ patientId }));
      mrCreated++;
    } else {
      mrSkipped++;
    }
    medRecordMap.set(cpf, record.id);
  }
  console.log(`   ✅ ${mrCreated} prontuário(s) criado(s)${mrSkipped ? `, ${mrSkipped} já existiam` : ''}`);

  // ── Medical Entries ────────────────────────────────────────────────────────
  console.log('\n📝 Criando entradas clínicas...');
  // Track entries by patient for amendments
  const entryByPatient = new Map<string, MedicalEntry[]>(); // patientCpf → entries (in order)
  let meCreated = 0,
    meSkipped = 0;

  for (const e of MEDICAL_ENTRY_DATA) {
    const medicalRecordId = medRecordMap.get(e.patientCpf);
    const authorId = userMap.get(e.doctorCpf);
    if (!medicalRecordId || !authorId) continue;

    // Idempotency: same record + type + first 50 chars of content
    const existing = await medEntryRepo.findOne({ where: { medicalRecordId, type: e.type } });
    // Simple check — only skip if same type already exists for same record (for unique entry types)
    // For CLINICAL_EVOLUTION (can repeat), check content snippet
    let exists: MedicalEntry | null = null;
    if (e.type === EntryType.CLINICAL_EVOLUTION || e.type === EntryType.PROCEDURE) {
      const all = await medEntryRepo.find({ where: { medicalRecordId, type: e.type } });
      exists = all.find((en) => en.content.startsWith(e.content.slice(0, 40))) ?? null;
    } else {
      exists = existing;
    }

    if (exists) {
      meSkipped++;
      const list = entryByPatient.get(e.patientCpf) ?? [];
      list.push(exists);
      entryByPatient.set(e.patientCpf, list);
      continue;
    }

    const entry = await medEntryRepo.save(
      medEntryRepo.create({
        medicalRecordId,
        authorId,
        type: e.type,
        content: e.content,
        cid10: e.cid10 ?? null,
        signedAt: e.signedAt ?? null,
        signatureHash: e.signatureHash ?? null,
        isAmended: false,
      }),
    );

    const list = entryByPatient.get(e.patientCpf) ?? [];
    list.push(entry);
    entryByPatient.set(e.patientCpf, list);

    const patientData = PATIENTS.find((p) => p.cpf === e.patientCpf);
    const signed = e.signedAt ? ' ✍️' : '';
    console.log(`   ✅ ${EntryType[e.type].padEnd(20)} ${(patientData?.name ?? e.patientCpf).padEnd(30)}${signed}`);
    meCreated++;
  }
  if (meSkipped) console.log(`   ⚠️  ${meSkipped} entrada(s) já existiam — pulando`);

  // ── Medical Entry Amendments ───────────────────────────────────────────────
  console.log('\n✏️  Criando emendas...');
  let amCreated = 0,
    amSkipped = 0;

  for (const am of AMENDMENT_DATA) {
    const entries = entryByPatient.get(am.patientCpf) ?? [];
    const targetEntry = entries[am.entryIndex];
    const authorId = userMap.get(am.doctorCpf);
    if (!targetEntry || !authorId) continue;

    const exists = await amendmentRepo.findOne({ where: { entryId: targetEntry.id } });
    if (exists) {
      amSkipped++;
      continue;
    }

    await amendmentRepo.save(
      amendmentRepo.create({
        entryId: targetEntry.id,
        authorId,
        content: am.content,
      }),
    );
    // Mark entry as amended
    await medEntryRepo.update(targetEntry.id, { isAmended: true });

    const patientData = PATIENTS.find((p) => p.cpf === am.patientCpf);
    console.log(`   ✅ Emenda → ${patientData?.name ?? am.patientCpf}`);
    amCreated++;
  }
  if (amSkipped) console.log(`   ⚠️  ${amSkipped} emenda(s) já existiam — pulando`);

  // ── Suppliers ──────────────────────────────────────────────────────────────
  console.log('\n🏭 Criando fornecedores...');
  const supplierMap = new Map<string, string>(); // name → id
  let supCreated = 0,
    supSkipped = 0;

  for (const s of SUPPLIER_DATA) {
    let supplier = await supplierRepo.findOne({ where: { cnpj: s.cnpj } });
    if (!supplier) {
      supplier = await supplierRepo.save(supplierRepo.create({ ...s, isActive: true }));
      console.log(`   ✅ ${s.name}`);
      supCreated++;
    } else {
      supSkipped++;
    }
    supplierMap.set(s.name, supplier.id);
  }
  if (supSkipped) console.log(`   ⚠️  ${supSkipped} fornecedor(es) já existiam — pulando`);

  // ── Medications ────────────────────────────────────────────────────────────
  console.log('\n💊 Criando medicamentos...');
  const medicationMap = new Map<string, string>(); // id → id (confirmação)
  let medCreated = 0,
    medSkipped = 0;

  for (const m of MEDICATION_DATA) {
    let med = await medicationRepo.findOne({ where: { id: m.id } });
    if (!med) {
      const entity = medicationRepo.create({
        name: m.name,
        genericName: m.genericName,
        activeIngredient: m.activeIngredient,
        concentration: m.concentration,
        pharmaceuticalForm: m.pharmaceuticalForm,
        manufacturer: m.manufacturer,
        anvisa: m.anvisa,
        isControlled: m.isControlled,
        controlledClass: m.controlledClass,
        minStock: m.minStock,
        currentStock: m.currentStock,
        isActive: true,
      });
      entity.id = m.id;
      med = await medicationRepo.save(entity);
      console.log(`   ✅ ${m.genericName.padEnd(35)} ${m.concentration.padEnd(12)} ${m.pharmaceuticalForm}`);
      medCreated++;
    } else {
      medSkipped++;
    }
    medicationMap.set(m.id, med.id);
  }
  if (medSkipped) console.log(`   ⚠️  ${medSkipped} medicamento(s) já existiam — pulando`);

  // ── Prescriptions ──────────────────────────────────────────────────────────
  console.log('\n💊 Criando prescrições...');
  let prCreated = 0,
    prSkipped = 0;

  for (const p of PRESCRIPTION_DATA) {
    const medicalRecordId = medRecordMap.get(p.patientCpf);
    const prescriberId = userMap.get(p.doctorCpf);
    if (!medicalRecordId || !prescriberId) continue;

    const exists = await prescriptionRepo.findOne({ where: { medicalRecordId, cid10: p.cid10 } });
    if (exists) {
      prSkipped++;
      continue;
    }

    const prescription = await prescriptionRepo.save(
      prescriptionRepo.create({
        medicalRecordId,
        prescriberId,
        cid10: p.cid10,
        isControlled: p.isControlled,
        isActive: true,
        validUntil: p.validUntil ?? null,
        notes: p.notes ?? null,
      }),
    );

    for (const item of p.items) {
      await prescItemRepo.save(
        prescItemRepo.create({
          prescriptionId: prescription.id,
          medicationId: item.medicationId,
          dosage: item.dosage,
          frequency: item.frequency,
          duration: item.duration ?? null,
          instructions: item.instructions ?? null,
          quantity: item.quantity,
        }),
      );
    }

    const patientData = PATIENTS.find((pt) => pt.cpf === p.patientCpf);
    console.log(
      `   ✅ CID ${p.cid10.padEnd(5)} ${(patientData?.name ?? p.patientCpf).padEnd(30)} (${p.items.length} item(s))`,
    );
    prCreated++;
  }
  if (prSkipped) console.log(`   ⚠️  ${prSkipped} prescrição(ões) já existiam — pulando`);

  // ── Staff ──────────────────────────────────────────────────────────────────
  console.log('\n👥 Criando registros de RH (staff)...');
  const staffMap = new Map<string, string>(); // userCpf → staffId
  let stCreated = 0,
    stSkipped = 0;

  for (const s of STAFF_DATA) {
    const userId = userMap.get(s.userCpf);
    if (!userId) continue;

    let staff = await staffRepo.findOne({ where: { userId } });
    if (!staff) {
      staff = await staffRepo.save(
        staffRepo.create({
          userId,
          department: s.department,
          position: s.position,
          contractType: s.contractType,
          weeklyHours: s.weeklyHours,
          hiredAt: s.hiredAt,
          terminatedAt: null,
        }),
      );
      const userName = allUsers.find((u) => u.cpf === s.userCpf)?.name ?? s.userCpf;
      console.log(`   ✅ ${userName.padEnd(30)} ${s.department}`);
      stCreated++;
    } else {
      stSkipped++;
    }
    staffMap.set(s.userCpf, staff.id);
  }
  if (stSkipped) console.log(`   ⚠️  ${stSkipped} registro(s) de staff já existiam — pulando`);

  // ── Schedules ──────────────────────────────────────────────────────────────
  console.log('\n📆 Criando escalas de trabalho...');
  const schedules = buildSchedules(doctorCpfs);
  let scCreated = 0,
    scSkipped = 0;

  for (const s of schedules) {
    const staffId = staffMap.get(s.userCpf);
    if (!staffId) continue;

    const exists = await scheduleRepo.findOne({ where: { staffId, date: s.date as any, startTime: s.startTime } });
    if (exists) {
      scSkipped++;
      continue;
    }

    await scheduleRepo.save(
      scheduleRepo.create({
        staffId,
        date: s.date,
        startTime: s.startTime,
        endTime: s.endTime,
        type: s.type,
        isConfirmed: s.isConfirmed,
        swappedWith: null,
        metadata: null,
      }),
    );
    scCreated++;
  }
  console.log(`   ✅ ${scCreated} escala(s) criada(s)${scSkipped ? `, ${scSkipped} já existiam` : ''}`);

  // ── Leaves ─────────────────────────────────────────────────────────────────
  console.log('\n🏖️  Criando afastamentos...');
  let lvCreated = 0,
    lvSkipped = 0;

  for (const l of LEAVE_DATA) {
    const staffId = staffMap.get(l.userCpf);
    if (!staffId) continue;

    const exists = await leaveRepo.findOne({ where: { staffId, startDate: l.startDate as any } });
    if (exists) {
      lvSkipped++;
      continue;
    }

    const approvedById = l.approvedBy ? userMap.get(l.approvedBy) : null;
    await leaveRepo.save(
      leaveRepo.create({
        staffId,
        type: l.type,
        startDate: l.startDate,
        endDate: l.endDate,
        reason: l.reason ?? null,
        status: l.status,
        approvedBy: approvedById ?? null,
        approvedAt: l.approvedAt ?? null,
        daysUsed: l.daysUsed,
        documentUrl: null,
      }),
    );

    const userName = allUsers.find((u) => u.cpf === l.userCpf)?.name ?? l.userCpf;
    console.log(`   ✅ ${LeaveType[l.type].padEnd(12)} ${userName.padEnd(30)} ${l.status}`);
    lvCreated++;
  }
  if (lvSkipped) console.log(`   ⚠️  ${lvSkipped} afastamento(s) já existiam — pulando`);

  // ── Medication Interactions ────────────────────────────────────────────────
  console.log('\n⚠️  Criando interações medicamentosas...');
  let intCreated = 0,
    intSkipped = 0;

  for (const i of INTERACTION_DATA) {
    const exists = await interactionRepo.findOne({
      where: [
        { medication1Id: i.med1Id, medication2Id: i.med2Id },
        { medication1Id: i.med2Id, medication2Id: i.med1Id },
      ],
    });
    if (exists) {
      intSkipped++;
      continue;
    }

    await interactionRepo.save(
      interactionRepo.create({
        medication1Id: i.med1Id,
        medication2Id: i.med2Id,
        severity: i.severity,
        description: i.description,
      }),
    );
    const med1 = MEDICATION_DATA.find((m) => m.id === i.med1Id);
    const med2 = MEDICATION_DATA.find((m) => m.id === i.med2Id);
    console.log(
      `   ✅ ${InteractionSeverity[i.severity].padEnd(16)} ${med1?.activeIngredient ?? '?'} ↔ ${med2?.activeIngredient ?? '?'}`,
    );
    intCreated++;
  }
  if (intSkipped) console.log(`   ⚠️  ${intSkipped} interação(ões) já existiam — pulando`);

  // ── Batches ────────────────────────────────────────────────────────────────
  console.log('\n📦 Criando lotes...');
  const batchMap = new Map<string, string>(); // `${medicationId}:${batchNumber}` → batchId
  let batCreated = 0,
    batSkipped = 0;

  for (const b of BATCH_DATA) {
    const supplierId = supplierMap.get(b.supplierName) ?? null;
    const exists = await batchRepo.findOne({ where: { medicationId: b.medicationId, batchNumber: b.batchNumber } });
    if (exists) {
      batSkipped++;
      batchMap.set(`${b.medicationId}:${b.batchNumber}`, exists.id);
      continue;
    }

    const batch = await batchRepo.save(
      batchRepo.create({
        medicationId: b.medicationId,
        supplierId,
        batchNumber: b.batchNumber,
        quantity: b.quantity,
        remainingQuantity: b.remainingQuantity,
        manufacturingDate: b.manufacturingDate,
        expirationDate: b.expirationDate,
        purchasePrice: b.purchasePrice,
        isBlocked: b.isBlocked,
        blockReason: b.blockReason ?? null,
      }),
    );
    batchMap.set(`${b.medicationId}:${b.batchNumber}`, batch.id);

    const med = MEDICATION_DATA.find((m) => m.id === b.medicationId);
    const blocked = b.isBlocked ? ' 🔒 BLOQUEADO' : '';
    console.log(
      `   ✅ ${b.batchNumber.padEnd(20)} ${(med?.activeIngredient ?? '?').padEnd(25)} qty: ${String(b.remainingQuantity).padStart(4)}${blocked}`,
    );
    batCreated++;
  }
  if (batSkipped) console.log(`   ⚠️  ${batSkipped} lote(s) já existiam — pulando`);

  // ── Dispensations ──────────────────────────────────────────────────────────
  console.log('\n🧪 Criando dispensações...');
  const adminId = userMap.get(ADMIN_CPF)!;

  type DispSeed = {
    patientCpf: string;
    cid10: string; // para identificar a prescrição
    medicationId: string;
    batchNumber: string;
    quantity: number;
    dispensedDaysAgo: number;
  };

  const DISPENSATION_DATA: DispSeed[] = [
    // José Carlos (IAM) — Atorvastatina dispensada no dia da internação
    {
      patientCpf: '11122233396',
      cid10: 'I21',
      medicationId: MED.ATORVASTATINA,
      batchNumber: 'ATV-2024-001',
      quantity: 30,
      dispensedDaysAgo: 6,
    },
    // José Carlos (IAM) — Metoprolol
    {
      patientCpf: '11122233396',
      cid10: 'I21',
      medicationId: MED.METOPROLOL,
      batchNumber: 'MET-2024-007',
      quantity: 60,
      dispensedDaysAgo: 6,
    },
    // José Carlos (IAM) — Enoxaparina (em uso na UTI)
    {
      patientCpf: '11122233396',
      cid10: 'I21',
      medicationId: MED.ENOXAPARINA,
      batchNumber: 'ENO-2025-003',
      quantity: 10,
      dispensedDaysAgo: 6,
    },
    // Roberto Alves (DPOC) — Salbutamol
    {
      patientCpf: '55566677700',
      cid10: 'J44',
      medicationId: MED.SALBUTAMOL,
      batchNumber: 'SAL-2025-002',
      quantity: 14,
      dispensedDaysAgo: 4,
    },
    // Roberto Alves (DPOC) — Furosemida
    {
      patientCpf: '55566677700',
      cid10: 'J44',
      medicationId: MED.FUROSEMIDA,
      batchNumber: 'FUR-2024-031',
      quantity: 5,
      dispensedDaysAgo: 4,
    },
    // Maria das Graças (Pneumonia) — Ceftriaxona
    {
      patientCpf: '98765432100',
      cid10: 'J18',
      medicationId: MED.CEFTRIAXONA,
      batchNumber: 'CEF-2025-004',
      quantity: 3,
      dispensedDaysAgo: 2,
    },
    // Maria das Graças (Pneumonia) — Paracetamol
    {
      patientCpf: '98765432100',
      cid10: 'J18',
      medicationId: MED.PARACETAMOL,
      batchNumber: 'PAR-2024-044',
      quantity: 10,
      dispensedDaysAgo: 2,
    },
    // Juliana Souza (Asma) — Prednisolona
    {
      patientCpf: '88899900022',
      cid10: 'J45',
      medicationId: MED.PREDNISOLONA,
      batchNumber: 'PRE-2024-016',
      quantity: 3,
      dispensedDaysAgo: 1,
    },
    // Juliana Souza (Asma) — Salbutamol
    {
      patientCpf: '88899900022',
      cid10: 'J45',
      medicationId: MED.SALBUTAMOL,
      batchNumber: 'SAL-2025-002',
      quantity: 6,
      dispensedDaysAgo: 1,
    },
    // Ana Paula (LES alta) — Hidroxicloroquina — prescrição de alta
    {
      patientCpf: '44455566878',
      cid10: 'M32',
      medicationId: MED.HIDROXICLOROQUINA,
      batchNumber: 'HID-2024-005',
      quantity: 30,
      dispensedDaysAgo: 7,
    },
    // Ana Paula (LES alta) — Prednisolona
    {
      patientCpf: '44455566878',
      cid10: 'M32',
      medicationId: MED.PREDNISOLONA,
      batchNumber: 'PRE-2024-016',
      quantity: 30,
      dispensedDaysAgo: 7,
    },
  ];

  let disCreated = 0,
    disSkipped = 0;

  for (const disp of DISPENSATION_DATA) {
    const patientId = patientMap.get(disp.patientCpf);
    if (!patientId) continue;

    // Buscar a prescrição pelo prontuário do paciente + cid10
    const medRecordId = medRecordMap.get(disp.patientCpf);
    if (!medRecordId) continue;
    const prescription = await prescriptionRepo2.findOne({
      where: { medicalRecordId: medRecordId, cid10: disp.cid10 },
    });
    if (!prescription) continue;

    const batchId = batchMap.get(`${disp.medicationId}:${disp.batchNumber}`);
    if (!batchId) continue;

    // Idempotência: mesmo prescription + medication
    const exists = await dispensationRepo.findOne({
      where: { prescriptionId: prescription.id, medicationId: disp.medicationId },
    });
    if (exists) {
      disSkipped++;
      continue;
    }

    const dispensedAt = new Date();
    dispensedAt.setDate(dispensedAt.getDate() - disp.dispensedDaysAgo);

    const dispensation = dispensationRepo.create({
      prescriptionId: prescription.id,
      medicationId: disp.medicationId,
      patientId,
      dispensedById: adminId,
      secondCheckBy: null,
      quantity: disp.quantity,
      isReturned: false,
      returnReason: null,
      returnedAt: null,
    });
    // Override createdAt via QueryBuilder workaround — just save and accept auto timestamp
    const saved = await dispensationRepo.save(dispensation);

    await dispItemRepo.save(
      dispItemRepo.create({
        dispensationId: saved.id,
        batchId,
        quantity: disp.quantity,
      }),
    );

    const patientData = PATIENTS.find((p) => p.cpf === disp.patientCpf);
    const medData = MEDICATION_DATA.find((m) => m.id === disp.medicationId);
    console.log(
      `   ✅ ${(patientData?.name ?? disp.patientCpf).padEnd(30)} ${(medData?.activeIngredient ?? '?').padEnd(22)} qty: ${disp.quantity}`,
    );
    disCreated++;
  }
  if (disSkipped) console.log(`   ⚠️  ${disSkipped} dispensação(ões) já existiam — pulando`);

  // ── Exam Types ─────────────────────────────────────────────────────────────
  console.log('\n🔬 Criando tipos de exame...');
  let etCreated = 0,
    etSkipped = 0;

  for (const et of EXAM_TYPE_DATA) {
    let examType = await examTypeRepo.findOne({ where: { id: et.id } });
    if (!examType) {
      const entity = examTypeRepo.create({
        name: et.name,
        code: et.code,
        category: et.category,
        maxReportDays: et.maxReportDays,
        referenceValues: et.referenceValues,
        isActive: et.isActive,
      });
      entity.id = et.id;
      await examTypeRepo.save(entity);
      console.log(`   ✅ ${et.code.padEnd(12)} ${et.name.padEnd(40)} [${et.category}]`);
      etCreated++;
    } else {
      etSkipped++;
    }
  }
  if (etSkipped) console.log(`   ⚠️  ${etSkipped} tipo(s) já existiam — pulando`);

  // ── Exam Orders ────────────────────────────────────────────────────────────
  console.log('\n📋 Criando pedidos de exame...');
  // examOrderMap: `${patientCpf}:${examTypeId}` → examOrderId
  const examOrderMap = new Map<string, string>();
  let eoCreated = 0,
    eoSkipped = 0;

  for (const eo of EXAM_ORDER_DATA) {
    const medicalRecordId = medRecordMap.get(eo.patientCpf);
    const requesterId = userMap.get(eo.doctorCpf);
    if (!medicalRecordId || !requesterId) {
      console.log(`   ⚠️  Pulando pedido — dados incompletos (cpf: ${eo.patientCpf})`);
      continue;
    }

    const exists = await examOrderRepo.findOne({
      where: { medicalRecordId, examTypeId: eo.examTypeId },
    });
    if (exists) {
      eoSkipped++;
      examOrderMap.set(`${eo.patientCpf}:${eo.examTypeId}`, exists.id);
      continue;
    }

    const order = await examOrderRepo.save(
      examOrderRepo.create({
        medicalRecordId,
        requesterId,
        examTypeId: eo.examTypeId,
        priority: eo.priority,
        status: eo.status,
        clinicalInfo: eo.clinicalInfo,
        deadline: eo.deadline,
      }),
    );
    examOrderMap.set(`${eo.patientCpf}:${eo.examTypeId}`, order.id);

    const examTypeEntry = EXAM_TYPE_DATA.find((t) => t.id === eo.examTypeId);
    const patientData = PATIENTS.find((p) => p.cpf === eo.patientCpf);
    const statusIcon = {
      [ExamOrderStatus.PENDING]:     '⏳',
      [ExamOrderStatus.IN_PROGRESS]: '🔄',
      [ExamOrderStatus.COMPLETED]:   '✅',
      [ExamOrderStatus.CANCELLED]:   '❌',
    }[eo.status] ?? '❓';
    console.log(
      `   ${statusIcon} ${(examTypeEntry?.code ?? eo.examTypeId).padEnd(12)} ${(patientData?.name ?? eo.patientCpf).padEnd(30)} [${eo.priority}]`,
    );
    eoCreated++;
  }
  if (eoSkipped) console.log(`   ⚠️  ${eoSkipped} pedido(s) já existiam — pulando`);

  // ── Exam Results ───────────────────────────────────────────────────────────
  console.log('\n📄 Criando resultados de exame...');
  let erCreated = 0,
    erSkipped = 0;

  for (const er of EXAM_RESULT_DATA) {
    const examOrderId = examOrderMap.get(`${er.patientCpf}:${er.examTypeId}`);
    const validatedById = userMap.get(er.validatedByDoctorCpf);
    if (!examOrderId || !validatedById) {
      console.log(`   ⚠️  Pulando resultado — pedido não encontrado (cpf: ${er.patientCpf}, type: ${er.examTypeId})`);
      continue;
    }

    const exists = await examResultRepo.findOne({ where: { examOrderId } });
    if (exists) {
      erSkipped++;
      continue;
    }

    await examResultRepo.save(
      examResultRepo.create({
        examOrderId,
        validatedById,
        result: er.result,
        isCritical: er.isCritical,
        criticalNotifiedAt: er.criticalNotifiedAt,
        validatedAt: er.validatedAt,
        reportFileKey: null,
        version: 1,
        previousVersionId: null,
      }),
    );

    const examTypeEntry = EXAM_TYPE_DATA.find((t) => t.id === er.examTypeId);
    const patientData = PATIENTS.find((p) => p.cpf === er.patientCpf);
    const criticalFlag = er.isCritical ? ' 🚨 CRÍTICO' : '';
    console.log(
      `   ✅ ${(examTypeEntry?.code ?? er.examTypeId).padEnd(12)} ${(patientData?.name ?? er.patientCpf).padEnd(30)}${criticalFlag}`,
    );
    erCreated++;
  }
  if (erSkipped) console.log(`   ⚠️  ${erSkipped} resultado(s) já existiam — pulando`);

  // ── Insurance Plans ────────────────────────────────────────────────────────
  console.log('\n🏥 Criando planos de saúde...');
  const insurancePlanMap = new Map<string, string>(); // name → id
  let ipCreated = 0, ipSkipped = 0;

  for (const ip of INSURANCE_PLAN_DATA) {
    let plan = await insurancePlanRepo.findOne({ where: { name: ip.name } });
    if (plan) {
      ipSkipped++;
    } else {
      plan = await insurancePlanRepo.save(
        insurancePlanRepo.create({
          name: ip.name,
          ansCode: ip.ansCode,
          type: ip.type,
          contractNumber: ip.contractNumber,
          isActive: ip.isActive,
        }),
      );
      const typeIcon = ip.type === InsurancePlanType.PUBLIC ? '🏛️ ' :
        ip.type === InsurancePlanType.PRIVATE ? '🏢' : '💳';
      console.log(`   ${typeIcon} ${ip.name.padEnd(26)} ANS: ${ip.ansCode ?? '—'}`);
      ipCreated++;
    }
    insurancePlanMap.set(ip.name, plan.id);
  }
  if (ipSkipped) console.log(`   ⚠️  ${ipSkipped} plano(s) já existiam — pulando`);

  // ── Waiting Periods ────────────────────────────────────────────────────────
  console.log('\n⏱️  Criando carências...');
  let wpCreated = 0, wpSkipped = 0;

  for (const wp of WAITING_PERIOD_DATA) {
    const insurancePlanId = insurancePlanMap.get(wp.planName);
    if (!insurancePlanId) continue;

    const exists = await waitingPeriodRepo.findOne({
      where: { insurancePlanId, procedureCode: wp.procedureCode },
    });
    if (exists) { wpSkipped++; continue; }

    await waitingPeriodRepo.save(
      waitingPeriodRepo.create({ insurancePlanId, procedureCode: wp.procedureCode, days: wp.days }),
    );
    console.log(`   ✅ ${wp.planName.padEnd(22)} ${wp.procedureCode.padEnd(16)} ${wp.days} dias`);
    wpCreated++;
  }
  if (wpSkipped) console.log(`   ⚠️  ${wpSkipped} carência(s) já existiam — pulando`);

  // ── Coverages ──────────────────────────────────────────────────────────────
  console.log('\n📋 Criando coberturas...');
  let covCreated = 0, covSkipped = 0;

  for (const cov of COVERAGE_DATA) {
    const insurancePlanId = insurancePlanMap.get(cov.planName);
    if (!insurancePlanId) continue;

    const exists = await coverageRepo.findOne({
      where: { insurancePlanId, procedureCode: cov.procedureCode },
    });
    if (exists) { covSkipped++; continue; }

    await coverageRepo.save(
      coverageRepo.create({
        insurancePlanId,
        procedureCode: cov.procedureCode,
        procedureName: cov.procedureName,
        isCovered: cov.isCovered,
        coPayment: cov.coPayment,
      }),
    );
    const covIcon = cov.isCovered ? '✅' : '❌';
    const coPayStr = cov.coPayment != null ? `R$ ${cov.coPayment.toFixed(2)}` : 'sem co-part.';
    console.log(`   ${covIcon} ${cov.planName.padEnd(22)} ${cov.procedureCode.padEnd(16)} ${coPayStr}`);
    covCreated++;
  }
  if (covSkipped) console.log(`   ⚠️  ${covSkipped} cobertura(s) já existiam — pulando`);

  // ── Bills, BillItems & Glosas ──────────────────────────────────────────────
  console.log('\n💰 Criando contas hospitalares...');
  // map: tissGuideNumber | nfseNumber → Bill entity (for glosa lookup)
  const billLookupMap = new Map<string, Bill>();
  let billCreated = 0, billSkipped = 0;

  for (const b of BILL_DATA) {
    const patientId = patientMap.get(b.patientCpf);
    if (!patientId) continue;

    // Idempotency: check by tissGuideNumber or nfseNumber when available
    const idempotencyKey = b.tissGuideNumber ?? b.nfseNumber;
    if (idempotencyKey) {
      const existsByTiss = b.tissGuideNumber
        ? await billRepo.findOne({ where: { tissGuideNumber: b.tissGuideNumber } })
        : null;
      const existsByNfse = !existsByTiss && b.nfseNumber
        ? await billRepo.findOne({ where: { nfseNumber: b.nfseNumber } })
        : null;
      const existing = existsByTiss ?? existsByNfse;
      if (existing) {
        billSkipped++;
        if (idempotencyKey) billLookupMap.set(idempotencyKey, existing);
        continue;
      }
    } else {
      // No unique key: check by patientId + totalAmount + status (ambulatorial sem guia)
      const existing = await billRepo.findOne({
        where: { patientId, totalAmount: b.totalAmount, status: b.status },
      });
      if (existing) {
        billSkipped++;
        continue;
      }
    }

    // Lookup hospitalization if applicable
    let hospitalizationId: string | null = null;
    if (b.hospitalizationPatientCpf && b.hospitalizationAdmittedAt) {
      const hospPatientId = patientMap.get(b.hospitalizationPatientCpf);
      if (hospPatientId) {
        const hosp = await hospRepo.findOne({
          where: { patientId: hospPatientId, admittedAt: b.hospitalizationAdmittedAt },
        });
        hospitalizationId = hosp?.id ?? null;
      }
    }

    const insurancePlanId = b.planName ? insurancePlanMap.get(b.planName) ?? null : null;

    const savedBill = await billRepo.save(
      billRepo.create({
        patientId,
        hospitalizationId,
        insurancePlanId,
        status: b.status,
        totalAmount: b.totalAmount,
        discountAmount: b.discountAmount,
        discountApprovedBy: b.discountApprovedBy,
        paidAmount: b.paidAmount,
        paidAt: b.paidAt,
        nfseNumber: b.nfseNumber,
        tissGuideNumber: b.tissGuideNumber,
        closedAt: b.closedAt,
      }),
    );

    // Save items
    for (const item of b.items) {
      await billItemRepo.save(
        billItemRepo.create({
          billId: savedBill.id,
          description: item.description,
          tussCode: item.tussCode,
          cbhpmCode: item.cbhpmCode,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.quantity * item.unitPrice,
          isGlossed: item.isGlossed ?? false,
        }),
      );
    }

    // Register in lookup map for glosa resolution
    const key = b.tissGuideNumber ?? b.nfseNumber;
    if (key) billLookupMap.set(key, savedBill);

    const statusIcon: Record<string, string> = {
      [BillStatus.OPEN]:      '📂',
      [BillStatus.CLOSED]:    '📁',
      [BillStatus.PAID]:      '✅',
      [BillStatus.CANCELLED]: '🚫',
      [BillStatus.CONTESTED]: '⚖️ ',
    };
    const patientData = PATIENTS.find((p) => p.cpf === b.patientCpf);
    console.log(
      `   ${statusIcon[b.status] ?? '❓'} ${(patientData?.name ?? b.patientCpf).padEnd(30)} R$ ${b.totalAmount.toFixed(2).padStart(10)} ${b.planName ?? 'Particular'}`,
    );
    billCreated++;
  }
  if (billSkipped) console.log(`   ⚠️  ${billSkipped} conta(s) já existiam — pulando`);

  // ── Glosas ─────────────────────────────────────────────────────────────────
  console.log('\n⚖️  Criando glosas...');
  let glosaCreated = 0, glosaSkipped = 0;

  for (const g of GLOSA_DATA) {
    const bill = billLookupMap.get(g.billNfseOrTiss);
    if (!bill) { glosaSkipped++; continue; }

    // Idempotency: check by billId + reason slice
    const exists = await glosaRepo.findOne({
      where: { billId: bill.id, amount: g.amount, status: g.status },
    });
    if (exists) { glosaSkipped++; continue; }

    // Lookup billItem if description provided
    let billItemId: string | null = null;
    if (g.billItemDescription) {
      const item = await billItemRepo.findOne({
        where: { billId: bill.id, description: g.billItemDescription },
      });
      billItemId = item?.id ?? null;
    }

    await glosaRepo.save(
      glosaRepo.create({
        billId: bill.id,
        billItemId,
        reason: g.reason,
        amount: g.amount,
        status: g.status,
        contestedAt: g.contestedAt,
        resolvedAt: g.resolvedAt,
        resolution: g.resolution,
        contestedBy: g.contestedBy,
      }),
    );

    const gIcon = g.status === GlosaStatus.ACCEPTED ? '✅' :
      g.status === GlosaStatus.CONTESTED ? '🔄' :
      g.status === GlosaStatus.REJECTED  ? '❌' : '⏳';
    console.log(`   ${gIcon} ${g.status.padEnd(12)} R$ ${g.amount.toFixed(2).padStart(9)} — ${g.billNfseOrTiss}`);
    glosaCreated++;
  }
  if (glosaSkipped) console.log(`   ⚠️  ${glosaSkipped} glosa(s) já existiam — pulando`);

  // ── Notifications ──────────────────────────────────────────────────────────
  console.log('\n🔔 Criando notificações do sistema...');
  // Seed marker: unique critical exam notification about troponina (only in seed)
  const notifSeedMarker = await notificationRepo.findOne({
    where: { type: AppNotificationType.EXAM_CRITICAL, title: '⚠️ ALERTA: Valor crítico — Troponina I' },
  });
  let notifCreated = 0;

  if (!notifSeedMarker) {
    for (const n of NOTIFICATION_DATA) {
      const userId  = n.userCpf    ? userMap.get(n.userCpf)    ?? null : null;
      const patientId = n.patientCpf ? patientMap.get(n.patientCpf) ?? null : null;

      await notificationRepo.save(
        notificationRepo.create({
          userId,
          patientId,
          type: n.type,
          priority: n.priority,
          title: n.title,
          message: n.message,
          channel: n.channel,
          status: n.status,
          readAt: n.readAt,
          confirmedAt: n.confirmedAt,
          scheduledFor: n.scheduledFor,
          sentAt: n.sentAt,
        }),
      );

      const nIcon = n.priority === NotificationPriority.CRITICAL ? '🚨' :
        n.priority === NotificationPriority.HIGH ? '🔴' : '🔵';
      const channelTag = `[${n.channel}]`.padEnd(10);
      console.log(`   ${nIcon} ${channelTag} ${n.type.padEnd(28)} ${n.title.slice(0, 35)}`);
      notifCreated++;
    }
  } else {
    console.log(`   ⚠️  Notificações seed já existiam — pulando`);
  }

  // ── Notification Preferences ───────────────────────────────────────────────
  console.log('\n⚙️  Criando preferências de notificação...');
  let npCreated = 0, npSkipped = 0;

  for (const np of NOTIFICATION_PREFERENCE_DATA) {
    const userId = userMap.get(np.userCpf);
    if (!userId) continue;

    const exists = await notifPrefRepo.findOne({
      where: { userId, type: np.type, channel: np.channel },
    });
    if (exists) { npSkipped++; continue; }

    await notifPrefRepo.save(
      notifPrefRepo.create({ userId, type: np.type, channel: np.channel, isEnabled: np.isEnabled }),
    );
    npCreated++;
  }
  console.log(`   ✅ ${npCreated} preferência(s) criada(s)${npSkipped ? `, ${npSkipped} já existiam` : ''}`);

  // ── Appointment Notifications ──────────────────────────────────────────────
  console.log('\n🔔 Criando notificações de agendamento...');
  let anCreated = 0,
    anSkipped = 0;

  for (const n of APPOINTMENT_NOTIFICATION_DATA) {
    const patientId = patientMap.get(n.patientCpf);
    if (!patientId) continue;

    const appointment = await appointmentRepo.findOne({
      where: { patientId, scheduledAt: n.scheduledAt },
    });
    if (!appointment) continue;

    const exists = await apptNotifRepo.findOne({
      where: { appointmentId: appointment.id, type: n.type as string },
    });
    if (exists) {
      anSkipped++;
      continue;
    }

    await apptNotifRepo.save(
      apptNotifRepo.create({
        appointmentId: appointment.id,
        type: n.type as string,
        scheduledFor: n.scheduledFor,
        sentAt: n.sentAt,
        status: n.status as string,
        metadata: n.metadata,
      }),
    );

    const statusIcon = {
      [NotificationStatus.SENT]:      '📤',
      [NotificationStatus.PENDING]:   '⏳',
      [NotificationStatus.FAILED]:    '❌',
      [NotificationStatus.CANCELLED]: '🚫',
    }[n.status] ?? '❓';
    const patientData = PATIENTS.find((p) => p.cpf === n.patientCpf);
    console.log(
      `   ${statusIcon} ${n.type.padEnd(25)} ${(patientData?.name ?? n.patientCpf).padEnd(30)} ${n.scheduledAt.toISOString().slice(0, 10)}`,
    );
    anCreated++;
  }
  if (anSkipped) console.log(`   ⚠️  ${anSkipped} notificação(ões) já existiam — pulando`);

  // ── Patient History ────────────────────────────────────────────────────────
  console.log('\n🕓 Criando histórico de alterações de pacientes...');
  let phCreated = 0,
    phSkipped = 0;

  for (const ph of PATIENT_HISTORY_DATA) {
    const patientId = patientMap.get(ph.patientCpf);
    if (!patientId) continue;

    const exists = await patientHistoryRepo.findOne({
      where: { patientId, field: ph.field, newValue: ph.newValue ?? undefined },
    });
    if (exists) {
      phSkipped++;
      continue;
    }

    await patientHistoryRepo.save(
      patientHistoryRepo.create({
        patientId,
        changedBy: ph.changedBy,
        field: ph.field,
        oldValue: ph.oldValue,
        newValue: ph.newValue,
      }),
    );

    const patientData = PATIENTS.find((p) => p.cpf === ph.patientCpf);
    console.log(
      `   ✅ ${ph.field.padEnd(22)} ${(patientData?.name ?? ph.patientCpf).padEnd(30)} ${ph.oldValue ?? 'null'} → ${ph.newValue ?? 'null'}`,
    );
    phCreated++;
  }
  if (phSkipped) console.log(`   ⚠️  ${phSkipped} entrada(s) já existiam — pulando`);

  // ── Audit Logs ─────────────────────────────────────────────────────────────
  console.log('\n📋 Criando logs de auditoria...');
  // Marcador de seed: entrada exclusiva desta semente (não gerada pelo app)
  const alSeedMarker = await auditLogRepo.findOne({
    where: { action: 'USER_UNBLOCKED', resource: 'user' },
  });
  let alCreated = 0;

  if (!alSeedMarker) {
    for (const al of AUDIT_LOG_DATA) {
      const actorId = al.actorCpf ? userMap.get(al.actorCpf) ?? null : null;
      const userId = al.userCpf ? userMap.get(al.userCpf) ?? null : null;

      await auditLogRepo.save(
        auditLogRepo.create({
          actorId,
          userId,
          action: al.action,
          resource: al.resource,
          resourceId: al.resourceId,
          details: al.details,
          ipAddress: al.ipAddress,
          userAgent: al.userAgent,
        }),
      );

      const actionIcon =
        al.action === 'LOGIN' ? '🔑' :
        al.action === 'LOGIN_FAILED' ? '🚫' :
        al.action === 'LOGOUT' ? '🔓' :
        al.action === 'CREATE' ? '➕' :
        al.action === 'UPDATE' ? '✏️ ' :
        al.action === 'READ' ? '👁️ ' :
        al.action === 'VALIDATE' ? '✔️ ' :
        al.action === 'DISCHARGE' ? '🏁' : '🔷';

      console.log(`   ${actionIcon} ${al.action.padEnd(16)} ${al.resource.padEnd(18)} ${al.resourceId ?? '—'}`);
      alCreated++;
    }
  } else {
    console.log(`   ⚠️  Logs de auditoria seed já existiam — pulando`);
  }

  // ── Login Attempts ─────────────────────────────────────────────────────────
  console.log('\n🔐 Criando tentativas de login...');
  // Marcador: tentativa de ataque (IP externo) — só existe no seed
  const laSeedMarker = await loginAttemptRepo.findOne({
    where: { ipAddress: '189.50.33.142', success: false },
  });
  let laCreated = 0;

  if (!laSeedMarker) {
    for (const la of LOGIN_ATTEMPT_DATA) {
      const userId = userMap.get(la.userCpf) ?? null;

      await loginAttemptRepo.save(
        loginAttemptRepo.create({
          userId,
          cpf: la.userCpf,
          success: la.success,
          ipAddress: la.ipAddress,
          userAgent: la.userAgent,
        }),
      );
      laCreated++;
    }
    const successCount = LOGIN_ATTEMPT_DATA.filter((l) => l.success).length;
    const failCount = LOGIN_ATTEMPT_DATA.filter((l) => !l.success).length;
    console.log(`   ✅ ${laCreated} tentativa(s) criada(s) — ${successCount} sucesso(s), ${failCount} falha(s)`);
  } else {
    console.log(`   ⚠️  Tentativas de login seed já existiam — pulando`);
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n📊 Resumo final:');
  console.log(`   Usuários              : ${await userRepo.count()}`);
  console.log(`   Pacientes             : ${await patientRepo.count()}`);
  console.log(`   Agendamentos          : ${await appointmentRepo.count()}`);
  for (const [status, count] of Object.entries(statusCounts)) {
    console.log(`     ${status.padEnd(15)}: ${count}`);
  }
  console.log(`   Fila de espera        : ${await waitListRepo.count()} entradas`);
  console.log(`   Alergias              : ${await allergyRepo.count()}`);
  console.log(`   Condições crônicas    : ${await chronicRepo.count()}`);
  console.log(`   Alas                  : ${await wardRepo.count()}`);
  console.log(`   Leitos                : ${await bedRepo.count()}`);
  console.log(`   Internações           : ${await hospRepo.count()}`);
  console.log(`   Prontuários           : ${await medRecordRepo.count()}`);
  console.log(`   Entradas clínicas     : ${await medEntryRepo.count()}`);
  console.log(`   Emendas               : ${await amendmentRepo.count()}`);
  console.log(`   Prescrições           : ${await prescriptionRepo.count()}`);
  console.log(`   Staff (RH)            : ${await staffRepo.count()}`);
  console.log(`   Escalas               : ${await scheduleRepo.count()}`);
  console.log(`   Afastamentos          : ${await leaveRepo.count()}`);
  console.log(`   Fornecedores          : ${await supplierRepo.count()}`);
  console.log(`   Medicamentos          : ${await medicationRepo.count()}`);
  console.log(`   Interações            : ${await interactionRepo.count()}`);
  console.log(`   Lotes                 : ${await batchRepo.count()}`);
  console.log(`   Dispensações          : ${await dispensationRepo.count()}`);
  console.log(`   Tipos de exame        : ${await examTypeRepo.count()}`);
  console.log(`   Pedidos de exame      : ${await examOrderRepo.count()}`);
  console.log(`   Resultados de exame   : ${await examResultRepo.count()}`);
  console.log(`   Notif. agendamento    : ${await apptNotifRepo.count()}`);
  console.log(`   Histórico pacientes   : ${await patientHistoryRepo.count()}`);
  console.log(`   Logs de auditoria     : ${await auditLogRepo.count()}`);
  console.log(`   Tentativas de login   : ${await loginAttemptRepo.count()}`);
  console.log(`   Planos de saúde       : ${await insurancePlanRepo.count()}`);
  console.log(`   Carências             : ${await waitingPeriodRepo.count()}`);
  console.log(`   Coberturas            : ${await coverageRepo.count()}`);
  console.log(`   Contas (bills)        : ${await billRepo.count()}`);
  console.log(`   Itens de conta        : ${await billItemRepo.count()}`);
  console.log(`   Glosas                : ${await glosaRepo.count()}`);
  console.log(`   Notificações sistema  : ${await notificationRepo.count()}`);
  console.log(`   Pref. notificação     : ${await notifPrefRepo.count()}`);
  console.log('\n⚠️  Troque as senhas após o primeiro login em produção!\n');

  await dataSource.destroy();
}

seed().catch((err) => {
  console.error('❌ Erro ao executar seed:', err);
  process.exit(1);
});
