import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn
} from 'typeorm';

@Entity('tuition-posts-subjects')
export class TuitionPostSubjectModel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  tuitionPostSubjectId: string;

  @Column({ type: 'varchar', length: 50 })
  jobId: string;

  @Column({ type: 'varchar', length: 50 })
  subjectId: string;
}
