import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

@Entity('student_profiles')
export class StudentProfile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid', { nullable: false })
  userId!: string;

  @OneToOne(() => User, {
    nullable: false,
    onDelete: 'RESTRICT',
    cascade: false,
  })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user!: User;

  @Column('varchar', { length: 100, nullable: false })
  firstName!: string;

  @Column('varchar', { length: 100, nullable: false })
  lastName!: string;

  @Column('varchar', { length: 30, nullable: true })
  phone!: string | null;

  @CreateDateColumn({
    type: 'timestamptz',
    nullable: false,
  })
  createdAt!: Date;

  @UpdateDateColumn({
    type: 'timestamptz',
    nullable: false,
  })
  updatedAt!: Date;
}
