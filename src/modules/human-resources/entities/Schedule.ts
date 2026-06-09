import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Staff } from './Staff';

export enum ScheduleType {
  REGULAR = 'REGULAR', // Escala regular
  OVERTIME = 'OVERTIME', // Hora extra
  ON_CALL = 'ON_CALL', // Plantão
  HOLIDAY = 'HOLIDAY', // Feriado
}

@Entity('schedules')
@Index(['staffId'])
@Index(['date'])
@Index(['staffId', 'date'])
@Index(['type', 'date'])
export class Schedule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'staff_id' })
  staffId: string;

  @ManyToOne(() => Staff, (staff) => staff.schedules, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'staff_id' })
  staff: Staff;

  @Column({ type: 'date' })
  date: Date;

  @Column({ name: 'start_time', length: 5 }) // Formato HH:MM
  startTime: string;

  @Column({ name: 'end_time', length: 5 }) // Formato HH:MM
  endTime: string;

  @Column({ type: 'enum', enum: ScheduleType, default: ScheduleType.REGULAR })
  type: ScheduleType;

  @Column({ name: 'is_confirmed', default: false })
  isConfirmed: boolean;

  @Column({ name: 'swapped_with', length: 255, nullable: true })
  swappedWith: string | null; // ID do staff com quem trocou

  @Column({ type: 'json', nullable: true })
  metadata: {
    originalStaffId?: string;
    swapRequestId?: string;
    approvedBy?: string;
    notes?: string;
  } | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
