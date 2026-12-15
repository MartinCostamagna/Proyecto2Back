import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'ejercicios' })
export class EjercicioOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  nombre: string;

  @Column({ name: 'grupo_muscular', type: 'varchar', length: 80 })
  grupoMuscular: string;

  @Column({ name: 'descripcion_tecnica', type: 'text', nullable: true })
  descripcionTecnica: string | null;

  @Column({ name: 'tipo_registro', type: 'varchar', length: 20 })
  tipoRegistro: string;

  @Column({ name: 'creador_id', type: 'uuid' })
  creadorId: string;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVO' })
  estado: string;

  @Column({
    name: 'creado_en',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  creadoEn: Date;
}
