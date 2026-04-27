import { UserModel } from '../../auth/models/user.model';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn
} from 'typeorm';

@Entity('tutors')
export class TutorModel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  tutorId: string;

  @Column({ type: 'varchar', length: 50 })
  userId: string;

//   @OneToOne(() => UserModel, { eager: false, onDelete: 'CASCADE' })
//   @JoinColumn({ name: 'userId', referencedColumnName: 'userId' })
//   user: UserModel;

  @Column({ type: 'varchar', length: 50 })
  cityId: string;

  @Column({ type: 'varchar', length: 50 })
  locationId: string;

  @Column({ type: 'time', nullable: true })
  tutoringTimeFrom: string | null;

  @Column({ type: 'time', nullable: true })
  tutoringTimeTo: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  expectedSalary: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  tutoringMethod: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  placeOfTutoring: string | null;

  @Column({ type: 'varchar', nullable: true })
  totalExperience: string | null;

  @Column({ type: 'text', nullable: true })
  experienceDetails: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  identityType: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  identityNumber: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  nationality: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  religion: string | null;

  @Column({ type: 'varchar', nullable: true})
  address: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  gender: string | null;

  @Column({ type: 'date', nullable: true })
  dob: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  facebookProfileLink: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  linkedInProfileLink: string | null;

  @Column({ type: 'varchar', nullable: true })
  overview: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  fatherName: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  fatherNumber: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  motherName: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  motherNumber: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  nameOfEmergencyContact: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  numberOfEmergencyContact: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  relationWithEmergencyContact: string | null;

  @Column({ type: 'varchar', nullable: true })
  addressWithEmergencyContact: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
