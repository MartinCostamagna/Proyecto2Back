import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';

@Entity({ name: 'rutinas' })
export class RutinaOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  nombre: string;

  @Column({ name: 'creador_id', type: 'uuid' })
  creadorId: string;

  @Column({
    name: 'creado_en',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  creadoEn: Date;

  @OneToMany(() => VersionRutinaOrmEntity, (v) => v.rutina)
  versiones: VersionRutinaOrmEntity[];
}

@Entity({ name: 'versiones_rutina' })
export class VersionRutinaOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'rutina_id', type: 'uuid' })
  rutinaId: string;

  @Column({ name: 'numero_version', type: 'integer' })
  numeroVersion: number;

  @Column({ type: 'varchar', length: 20 })
  estado: string;

  @Column({ name: 'creador_id', type: 'uuid' })
  creadorId: string;

  @Column({
    name: 'fecha_creacion',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fechaCreacion: Date;

  @ManyToOne(() => RutinaOrmEntity, (r) => r.versiones, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'rutina_id' })
  rutina: RutinaOrmEntity;

  @OneToMany(() => DiaRutinaOrmEntity, (d) => d.version)
  dias: DiaRutinaOrmEntity[];
}

@Entity({ name: 'dias_rutina' })
export class DiaRutinaOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'version_rutina_id', type: 'uuid' })
  versionRutinaId: string;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'integer' })
  orden: number;

  @ManyToOne(() => VersionRutinaOrmEntity, (v) => v.dias, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'version_rutina_id' })
  version: VersionRutinaOrmEntity;

  @OneToMany(() => DetalleEjercicioOrmEntity, (det) => det.dia)
  detalles: DetalleEjercicioOrmEntity[];
}

@Entity({ name: 'detalles_ejercicio' })
export class DetalleEjercicioOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'dia_rutina_id', type: 'uuid' })
  diaRutinaId: string;

  @Column({ name: 'ejercicio_id', type: 'uuid' })
  ejercicioId: string;

  @Column({ type: 'integer' })
  orden: number;

  @Column({ type: 'integer' })
  series: number;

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

  @ManyToOne(() => DiaRutinaOrmEntity, (d) => d.detalles, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'dia_rutina_id' })
  dia: DiaRutinaOrmEntity;
}
