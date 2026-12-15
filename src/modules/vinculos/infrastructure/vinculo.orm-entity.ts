import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'vinculos' })
export class VinculoOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'entrenador_id', type: 'uuid' })
  entrenadorId: string;

  @Column({ name: 'alumno_id', type: 'uuid' })
  alumnoId: string;

  @Column({ type: 'varchar', length: 20 })
  estado: string;

  @Column({ name: 'fecha_inicio', type: 'date' })
  fechaInicio: string;

  @Column({ name: 'fecha_fin', type: 'date', nullable: true })
  fechaFin: string | null;

  @Column({
    name: 'creado_en',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  creadoEn: Date;
}
