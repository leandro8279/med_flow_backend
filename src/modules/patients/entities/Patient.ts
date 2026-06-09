import { User } from '@/modules/users/entities/User';

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
  PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY',
}

@Entity('patients')
@Index(['cpf'])
@Index(['medicalRecordNumber'])
@Index(['name'])
export class Patient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'medical_record_number', unique: true, length: 50 })
  medicalRecordNumber: string;

  @Column({ name: 'user_id', unique: true, nullable: true })
  userId: string | null;

  @OneToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 11, unique: true })
  cpf: string;

  @Column({ name: 'birth_date', type: 'date' })
  birthDate: Date;

  @Column({ type: 'enum', enum: Gender })
  gender: Gender;

  @Column({ length: 20, nullable: true })
  phone: string | null;

  @Column({ length: 255, nullable: true })
  email: string | null;

  @Column({ type: 'json', nullable: true })
  address: any | null;

  @Column({ name: 'blood_type', length: 3, nullable: true })
  bloodType: string | null;

  @Column({ name: 'is_deceased', default: false })
  isDeceased: boolean;

  @Column({ name: 'deceased_at', type: 'timestamp', nullable: true })
  deceasedAt: Date | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;

  @Column({ name: 'deleted_by', length: 255, nullable: true })
  deletedBy: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
