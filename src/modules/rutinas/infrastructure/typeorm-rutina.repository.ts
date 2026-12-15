import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Rutina } from '../domain/rutina.entity';
import { IRutinaRepository } from '../domain/rutina.repository';
import { RutinaMapper } from './rutina.mapper';
import {
  DetalleEjercicioOrmEntity,
  DiaRutinaOrmEntity,
  RutinaOrmEntity,
  VersionRutinaOrmEntity,
} from './rutina.orm-entities';

@Injectable()
export class TypeOrmRutinaRepository implements IRutinaRepository {
  constructor(
    @InjectRepository(RutinaOrmEntity)
    private readonly repo: Repository<RutinaOrmEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async findById(id: string): Promise<Rutina | null> {
    const found = await this.repo.findOne({
      where: { id },
      relations: { versiones: { dias: { detalles: true } } },
    });
    return found ? RutinaMapper.toDomain(found) : null;
  }

  async findByCreador(creadorId: string): Promise<Rutina[]> {
    const found = await this.repo.find({
      where: { creadorId },
      relations: { versiones: { dias: { detalles: true } } },
      order: { creadoEn: 'DESC' },
    });
    return found.map((item) => RutinaMapper.toDomain(item));
  }

  async save(rutina: Rutina): Promise<Rutina> {
    await this.dataSource.transaction(async (manager) => {
      const rutOrm = new RutinaOrmEntity();
      rutOrm.id = rutina.id;
      rutOrm.nombre = rutina.nombre;
      rutOrm.creadorId = rutina.creadorId;
      rutOrm.creadoEn = rutina.creadoEn;
      await manager.save(RutinaOrmEntity, rutOrm);

      for (const version of rutina.versiones) {
        if (version.estado === 'HISTORICA') {
          await manager.update(
            VersionRutinaOrmEntity,
            { id: version.id },
            { estado: 'HISTORICA' },
          );
          continue;
        }

        const existingVersion = await manager.findOne(VersionRutinaOrmEntity, {
          where: { id: version.id },
        });

        if (existingVersion) {
          await manager.delete(DiaRutinaOrmEntity, {
            versionRutinaId: version.id,
          });
        } else {
          const verOrm = new VersionRutinaOrmEntity();
          verOrm.id = version.id;
          verOrm.rutinaId = rutina.id;
          verOrm.numeroVersion = version.numeroVersion;
          verOrm.estado = version.estado;
          verOrm.creadorId = version.creadorId;
          verOrm.fechaCreacion = version.fechaCreacion;
          await manager.save(VersionRutinaOrmEntity, verOrm);
        }

        for (const dia of version.dias) {
          const diaOrm = new DiaRutinaOrmEntity();
          diaOrm.id = dia.id;
          diaOrm.versionRutinaId = version.id;
          diaOrm.nombre = dia.nombre;
          diaOrm.orden = dia.orden;
          await manager.save(DiaRutinaOrmEntity, diaOrm);

          const detallesOrm = dia.detalles.map((det) => {
            const detOrm = new DetalleEjercicioOrmEntity();
            detOrm.id = det.id;
            detOrm.diaRutinaId = dia.id;
            detOrm.ejercicioId = det.ejercicioId;
            detOrm.orden = det.orden;
            detOrm.series = det.series;
            detOrm.repeticionesObjetivo = det.repeticionesObjetivo;
            detOrm.rpe = det.rpe !== null ? String(det.rpe) : null;
            detOrm.cargaSugerida =
              det.cargaSugerida !== null ? String(det.cargaSugerida) : null;
            return detOrm;
          });

          if (detallesOrm.length > 0) {
            await manager.save(DetalleEjercicioOrmEntity, detallesOrm);
          }
        }
      }
    });

    const reloaded = await this.findById(rutina.id);
    if (!reloaded) {
      return rutina;
    }
    return reloaded;
  }

  async hasAnyAssignment(rutinaId: string): Promise<boolean> {
    const rows = await this.dataSource.query<Array<{ used: boolean }>>(
      `SELECT EXISTS (SELECT 1 FROM asignaciones WHERE rutina_id = $1) AS used`,
      [rutinaId],
    );
    return Boolean(rows[0]?.used);
  }

  async countActiveAssignments(
    rutinaIds: string[],
  ): Promise<Map<string, number>> {
    const map = new Map<string, number>();
    if (rutinaIds.length === 0) {
      return map;
    }
    const rows = await this.dataSource.query<
      Array<{ rutinaId: string; total: number }>
    >(
      `SELECT rutina_id AS "rutinaId", COUNT(*)::int AS total
       FROM asignaciones
       WHERE rutina_id = ANY($1) AND estado = 'ACTIVA'
       GROUP BY rutina_id`,
      [rutinaIds],
    );

    for (const r of rows) {
      map.set(r.rutinaId, Number(r.total));
    }
    return map;
  }

  async hasStudentExecutedRoutine(
    rutinaId: string,
    alumnoId: string,
  ): Promise<boolean> {
    const rows = await this.dataSource.query<Array<{ executed: boolean }>>(
      `SELECT EXISTS (
         SELECT 1 FROM sesiones_entrenamiento
         WHERE rutina_id = $1 AND alumno_id = $2
       ) AS executed`,
      [rutinaId, alumnoId],
    );
    return Boolean(rows[0]?.executed);
  }
}
