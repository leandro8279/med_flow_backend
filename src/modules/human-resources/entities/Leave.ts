import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Staff } from './Staff';

export enum LeaveType {
  VACATION = 'VACATION', // Férias
  SICK = 'SICK', // Licença médica
  MATERNITY = 'MATERNITY', // Licença maternidade
  PATERNITY = 'PATERNITY', // Licença paternidade
  BEREAVEMENT = 'BEREAVEMENT', // Luto
  OTHER = 'OTHER', // Outros
}

export enum LeaveStatus {
  PENDING = 'PENDING', // Pendente
  APPROVED = 'APPROVED', // Aprovado
  REJECTED = 'REJECTED', // Rejeitado
}

@Entity('leaves')
@Index(['staffId'])
@Index(['startDate', 'endDate'])
@Index(['status'])
@Index(['type'])
export class Leave {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'staff_id' })
  staffId: string;

  @ManyToOne(() => Staff, (staff) => staff.leaves, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'staff_id' })
  staff: Staff;

  @Column({ type: 'enum', enum: LeaveType })
  type: LeaveType;

  @Column({ name: 'start_date', type: 'date' })
  startDate: Date;

  @Column({ name: 'end_date', type: 'date' })
  endDate: Date;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ name: 'approved_by', length: 255, nullable: true })
  approvedBy: string | null;

  @Column({ type: 'enum', enum: LeaveStatus, default: LeaveStatus.PENDING })
  status: LeaveStatus;

  @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
  approvedAt: Date | null;

  @Column({ name: 'document_url', nullable: true })
  documentUrl: string | null; // Atestado médico, etc.

  @Column({ type: 'int', default: 0 })
  daysUsed: number; // Dias úteis de licença

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
