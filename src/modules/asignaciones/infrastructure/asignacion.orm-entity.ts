import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'asignaciones' })
export class AsignacionOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'alumno_id', type: 'uuid' })
  alumnoId: string;

  @Column({ name: 'rutina_id', type: 'uuid' })
  rutinaId: string;

  @Column({ name: 'asignador_id', type: 'uuid' })
  asignadorId: string;

  @Column({ name: 'fecha_inicio', type: 'date' })
  fechaInicio: string;

  @Column({ name: 'fecha_fin', type: 'date', nullable: true })
  fechaFin: string | null;

  @Column({ type: 'varchar', length: 20 })
  estado: string;

  @Column({
    name: 'creado_en',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  creadoEn: Date;
}
