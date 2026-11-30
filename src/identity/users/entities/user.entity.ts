import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole } from '../enums/user-role.enum.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('IDX_users_email_unique', { unique: true })
  @Column('varchar', { length: 254, nullable: false })
  email!: string;

  @Column('varchar', { length: 254, nullable: false, select: false })
  passwordHash!: string;

  @Column({ type: 'enum', enum: UserRole, nullable: false })
  role!: UserRole;

  @Column({
    type: 'boolean',
    nullable: false,
    default: true,
  })
  isActive!: boolean;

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
