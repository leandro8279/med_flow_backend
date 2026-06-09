import { User } from '@/modules/users/entities/User';

// medical-entry.entity.ts
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { MedicalEntryAmendment } from './MedicalEntryAmendment';
import { MedicalRecord } from './MedicalRecord';

export enum EntryType {
  CLINICAL_EVOLUTION = 'CLINICAL_EVOLUTION', // Evolução clínica
  ANAMNESIS = 'ANAMNESIS', // Anamnese
  PHYSICAL_EXAM = 'PHYSICAL_EXAM', // Exame físico
  PROCEDURE = 'PROCEDURE', // Procedimento
  OBSERVATION = 'OBSERVATION', // Observação
}

@Entity('medical_entries')
@Index(['medicalRecordId'])
@Index(['createdAt'])
@Index(['authorId'])
@Index(['type'])
export class MedicalEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'medical_record_id' })
  medicalRecordId: string;

  @ManyToOne(() => MedicalRecord, (record) => record.entries)
  @JoinColumn({ name: 'medical_record_id' })
  medicalRecord: MedicalRecord;

  @Column({ name: 'author_id' })
  authorId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'author_id' })
  author: User;

  @Column({ type: 'enum', enum: EntryType })
  type: EntryType;

  @Column({ type: 'text' })
  content: string;

  @Column({ length: 10, nullable: true })
  cid10: string | null;

  @Column({ name: 'signed_at', type: 'timestamp', nullable: true })
  signedAt: Date | null;

  @Column({ name: 'signature_hash', length: 255, nullable: true })
  signatureHash: string | null;

  @Column({ name: 'is_amended', default: false })
  isAmended: boolean;

  @OneToMany(() => MedicalEntryAmendment, (amendment) => amendment.entry)
  amendments: MedicalEntryAmendment[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
