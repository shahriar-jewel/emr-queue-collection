import { UserModel } from '../../auth/models/user.model';
import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
    OneToOne,
    JoinColumn,
} from 'typeorm';

@Entity('guardians')
export class GuardianModel {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'varchar', length: 50, unique: true })
    guardianId: string;

    @Index()
    @Column({ type: 'varchar', length: 50 })
    userId: string;

    @Column({ type: 'varchar', length: 255 })
    address: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    description: string | null;

    @Column({ type: 'varchar', length: 100, nullable: true })
    cityId: string | null;

    @Column({ type: 'varchar', length: 100, nullable: true })
    locationId: string | null;

    @Column({ type: 'varchar', length: 10 })
    gender: string; // Optionally use enum

    @Column({ type: 'varchar', length: 255, nullable: true })
    socialMediaProfileLink: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    picture: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    profession: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    hearingSource: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    emergencyName: string | null;

    @Column({ type: 'varchar', length: 20, nullable: true })
    emergencyPhone: string | null;

    @Column({ type: 'varchar', length: 50, nullable: true })
    relation: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    emergencyAddress: string | null;

    @Column({ type: 'varchar', length: 30, nullable: true })
    verificationType: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    credential: string | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
