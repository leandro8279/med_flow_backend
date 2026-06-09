import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Appointment } from './Appointment';

export enum NotificationType {
  REMINDER = 'REMINDER', // Lembrete
  CONFIRMATION = 'CONFIRMATION', // Confirmação
  CANCELLATION = 'CANCELLATION', // Cancelamento
  RESCHEDULE = 'RESCHEDULE', // Reagendamento
  WAITLIST_NOTIFICATION = 'WAITLIST_NOTIFICATION', // Notificação de lista de espera
}

export enum NotificationStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

@Entity('appointment_notifications')
@Index(['appointmentId'])
@Index(['scheduledFor'])
@Index(['status'])
@Index(['type'])
export class AppointmentNotification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'appointment_id' })
  appointmentId: string;

  @ManyToOne(() => Appointment)
  @JoinColumn({ name: 'appointment_id' })
  appointment: Appointment;

  @Column({ length: 50 })
  type: string;

  @Column({ name: 'scheduled_for', type: 'timestamp' })
  scheduledFor: Date;

  @Column({ name: 'sent_at', type: 'timestamp', nullable: true })
  sentAt: Date | null;

  @Column({ length: 20, default: NotificationStatus.PENDING })
  status: string;

  @Column({ type: 'json', nullable: true })
  metadata: {
    channel?: 'EMAIL' | 'SMS' | 'PUSH';
    recipient?: string;
    error?: string;
    attempts?: number;
  } | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
