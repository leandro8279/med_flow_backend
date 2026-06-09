import { Patient } from '@/modules/patients/entities/Patient';

import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Appointment } from './Appointment';

export enum WaitListStatus {
  WAITING = 'WAITING',
  NOTIFIED = 'NOTIFIED',
  SCHEDULED = 'SCHEDULED',
  EXPIRED = 'EXPIRED',
}

@Entity('wait_list_entries')
@Index(['patientId'])
@Index(['doctorId'])
@Index(['status'])
@Index(['createdAt'])
@Index(['doctorId', 'status'])
export class WaitListEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'patient_id' })
  patientId: string;

  @ManyToOne(() => Patient)
  @JoinColumn({ name: 'patient_id' })
  patient: Patient;

  @Column({ name: 'doctor_id' })
  doctorId: string;

  @Column({ name: 'preferred_date', type: 'timestamp', nullable: true })
  preferredDate: Date | null;

  @Column({ name: 'cancelled_appointment_id', nullable: true })
  cancelledAppointmentId: string | null;

  @ManyToOne(() => Appointment, { nullable: true })
  @JoinColumn({ name: 'cancelled_appointment_id' })
  cancelledAppointment: Appointment | null;

  @Column({ type: 'enum', enum: WaitListStatus, default: WaitListStatus.WAITING })
  status: WaitListStatus;

  @Column({ name: 'notified_at', type: 'timestamp', nullable: true })
  notifiedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
