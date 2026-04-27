import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Index
} from 'typeorm';

export enum TuitionPostStatus {
    PENDING = 'pending',
    LIVE = 'live',
    APPOINTED = 'appointed',
    CONFIRMED = 'confirmed',
    CANCELLED = 'cancelled',
}

@Entity('tuition-posts')
export class TuitionPostModel {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'varchar', length: 50, unique: true })
    jobId: string;

    @Index()
    @Column({ type: 'varchar', length: 50 })
    guardianId: string;

    @Column({ type: 'varchar', length: 50 })
    userId: string;

    @Column({ type: 'varchar', length: 50 })
    tuitionType: string;

    @Column({ type: 'varchar', length: 50 })
    cityId: string;

    @Column({ type: 'varchar', length: 50 })
    locationId: string;

    @Column({ type: 'varchar', length: 50 })
    categoryId: string;

    @Column({ type: 'varchar', length: 50 })
    classId: string;

    @Column({ type: 'varchar', length: 10 })
    studentGender: string;

    @Column({ type: 'varchar', length: 100 })
    curriculumName: string;

    @Column({ type: 'varchar', length: 5 })
    numberOfStudents: string;

    @Column({ type: 'varchar', length: 8 })
    tutorGenderPreference: string;

    @Column({ type: 'int' })
    daysPerWeek: number;

    @Column({ type: 'varchar' })
    salary: string;

    @Column({ type: 'date', nullable: true })
    hireDate: Date | null;

    @Column({ type: 'text', nullable: true })
    addressDetails: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    instituteName: string | null;

    @Column({ type: 'varchar', length: 50, nullable: true })
    tutoringTime: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    howDidYouHear: string | null;

    @Column({ type: 'varchar', nullable: true })
    moreRequirements: string;

    @Column({ type: 'enum', enum: TuitionPostStatus, default: TuitionPostStatus.PENDING })
    status: TuitionPostStatus;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
