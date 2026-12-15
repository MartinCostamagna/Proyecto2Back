import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';

@Entity({ name: 'sesiones_entrenamiento' })
export class SesionOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'alumno_id', type: 'uuid' })
  alumnoId: string;

  @Column({ name: 'asignacion_id', type: 'uuid' })
  asignacionId: string;

  @Column({ name: 'rutina_id', type: 'uuid' })
  rutinaId: string;

  @Column({ name: 'version_rutina_id', type: 'uuid' })
  versionRutinaId: string;

  @Column({ name: 'numero_version', type: 'integer' })
  numeroVersion: number;

  @Column({ name: 'dia_rutina_id', type: 'uuid' })
  diaRutinaId: string;

  @Column({ name: 'dia_nombre', type: 'varchar', length: 120 })
  diaNombre: string;

  @Column({ name: 'fecha_inicio', type: 'timestamptz' })
  fechaInicio: Date;

  @Column({ name: 'fecha_fin', type: 'timestamptz', nullable: true })
  fechaFin: Date | null;

  @Column({ type: 'varchar', length: 20 })
  estado: string;

  @OneToMany(() => EjercicioPlanificadoOrmEntity, (p) => p.sesion)
  planificados: EjercicioPlanificadoOrmEntity[];

  @OneToMany(() => SerieRegistradaOrmEntity, (s) => s.sesion)
  series: SerieRegistradaOrmEntity[];
}

@Entity({ name: 'ejercicios_planificados' })
export class EjercicioPlanificadoOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'sesion_id', type: 'uuid' })
  sesionId: string;

  @Column({ name: 'ejercicio_id', type: 'uuid' })
  ejercicioId: string;

  @Column({ type: 'integer' })
  orden: number;

  @Column({ name: 'series_objetivo', type: 'integer' })
  seriesObjetivo: number;

  @Column({ name: 'repeticiones_objetivo', type: 'integer' })
  repeticionesObjetivo: number;

  @Column({ type: 'numeric', precision: 4, scale: 1, nullable: true })
  rpe: string | null;

  @Column({
    name: 'carga_sugerida',
    type: 'numeric',
    precision: 7,
    scale: 2,
    nullable: true,
  })
  cargaSugerida: string | null;

  @ManyToOne(() => SesionOrmEntity, (s) => s.planificados, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'sesion_id' })
  sesion: SesionOrmEntity;
}

@Entity({ name: 'series_registradas' })
export class SerieRegistradaOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'sesion_id', type: 'uuid' })
  sesionId: string;

  @Column({ name: 'ejercicio_id', type: 'uuid' })
  ejercicioId: string;

  @Column({ name: 'numero_serie', type: 'integer' })
  numeroSerie: number;

  @Column({ name: 'peso_kg', type: 'numeric', precision: 7, scale: 2 })
  pesoKg: string;

  @Column({ type: 'integer' })
  repeticiones: number;

  @ManyToOne(() => SesionOrmEntity, (s) => s.series, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'sesion_id' })
  sesion: SesionOrmEntity;
}
