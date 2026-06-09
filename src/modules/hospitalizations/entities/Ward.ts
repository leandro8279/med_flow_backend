import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { Bed } from './Bed';

export enum WardType {
  GENERAL = 'GENERAL', // Enfermaria geral
  ICU = 'ICU', // UTI
  PEDIATRIC = 'PEDIATRIC', // Pediatria
  MATERNITY = 'MATERNITY', // Maternidade
  SURGICAL = 'SURGICAL', // Cirúrgica
  EMERGENCY = 'EMERGENCY', // Emergência
  PSYCHIATRIC = 'PSYCHIATRIC', // Psiquiatria
}

@Entity('wards')
@Index(['type'])
@Index(['isActive'])
export class Ward {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'enum', enum: WardType })
  type: WardType;

  @Column({ type: 'int', nullable: true })
  floor: number | null;

  @Column({ length: 100, nullable: true })
  building: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => Bed, (bed) => bed.ward)
  beds: Bed[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
