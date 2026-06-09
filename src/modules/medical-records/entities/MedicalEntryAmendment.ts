import { User } from '@/modules/users/entities/User';

import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { MedicalEntry } from './MedicalEntry';

@Entity('medical_entry_amendments')
@Index(['entryId'])
@Index(['createdAt'])
export class MedicalEntryAmendment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'entry_id' })
  entryId: string;

  @ManyToOne(() => MedicalEntry, (entry) => entry.amendments)
  @JoinColumn({ name: 'entry_id' })
  entry: MedicalEntry;

  @Column({ name: 'author_id' })
  authorId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'author_id' })
  author: User;

  @Column({ type: 'text' })
  content: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
