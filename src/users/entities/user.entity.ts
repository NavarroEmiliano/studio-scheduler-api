import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole } from '../enums/user-role.enum.js';

@Entity({
  name: 'users',
})
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: false,
  })
  firstName!: string;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: false,
  })
  lastName!: string;

  @Column({
    type: 'varchar',
    length: 320,
    nullable: false,
    unique: true,
  })
  email!: string;

  @Column({
    type: 'varchar',
    length: 20,
    nullable: false,
    unique: true,
  })
  phone!: string;

  @Column({
    type: 'varchar',
    nullable: false,
  })
  passwordHash!: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    nullable: false,
  })
  role!: UserRole;

  @Column({
    nullable: false,
    default: true,
  })
  active!: boolean;

  @CreateDateColumn({
    nullable: false,
  })
  createdAt!: Date;

  @UpdateDateColumn({
    nullable: false,
  })
  updatedAt!: Date;
}
