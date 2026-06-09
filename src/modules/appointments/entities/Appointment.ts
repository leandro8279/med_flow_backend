import { Patient } from '@/modules/patients/entities/Patient';
import { User } from '@/modules/users/entities/User';

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { AppointmentNotification } from './AppointmentNotification';
import { WaitListEntry } from './WaitListEntry';

export enum AppointmentStatus {
  SCHEDULED = 'SCHEDULED',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
}

export enum AppointmentType {
  REGULAR = 'REGULAR',
  RETURN = 'RETURN',
  EMERGENCY = 'EMERGENCY',
  TELEMEDICINE = 'TELEMEDICINE',
}

@Entity('appointments')
@Index(['patientId'])
@Index(['doctorId'])
@Index(['scheduledAt'])
@Index(['status'])
@Index(['scheduledAt', 'status'])
@Index(['doctorId', 'scheduledAt'])
@Index(['patientId', 'status'])
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'patient_id' })
  patientId: string;

  @ManyToOne(() => Patient)
  @JoinColumn({ name: 'patient_id' })
  patient: Patient;

  @Column({ name: 'doctor_id' })
  doctorId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'doctor_id' })
  doctor: User;

  @Column({ name: 'scheduled_at', type: 'timestamp' })
  scheduledAt: Date;

  @Column({ name: 'duration_minutes', default: 30 })
  durationMinutes: number;

  @Column({ type: 'enum', enum: AppointmentStatus, default: AppointmentStatus.SCHEDULED })
  status: AppointmentStatus;

  @Column({ type: 'enum', enum: AppointmentType, default: AppointmentType.REGULAR })
  type: AppointmentType;

  @Column({ name: 'parent_appointment_id', nullable: true })
  parentAppointmentId: string | null;

  @ManyToOne(() => Appointment, { nullable: true })
  @JoinColumn({ name: 'parent_appointment_id' })
  parentAppointment: Appointment | null;

  @OneToMany(() => Appointment, (appointment) => appointment.parentAppointment)
  returnVisits: Appointment[];

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'cancelled_at', type: 'timestamp', nullable: true })
  cancelledAt: Date | null;

  @Column({ name: 'cancelled_by', length: 255, nullable: true })
  cancelledBy: string | null;

  @Column({ name: 'cancel_reason', type: 'text', nullable: true })
  cancelReason: string | null;

  @Column({ name: 'rescheduled_count', default: 0 })
  rescheduledCount: number;

  @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true })
  confirmedAt: Date | null;

  @Column({ name: 'idempotency_key', unique: true, nullable: true })
  idempotencyKey: string | null;

  @OneToMany(() => WaitListEntry, (entry) => entry.cancelledAppointment)
  waitListEntries: WaitListEntry[];

  @OneToMany(() => AppointmentNotification, (notification) => notification.appointment)
  appointmentNotifications: AppointmentNotification[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
