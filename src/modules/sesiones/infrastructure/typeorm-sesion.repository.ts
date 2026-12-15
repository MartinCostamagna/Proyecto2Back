import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { SesionEntrenamiento } from '../domain/sesion.entity';
import { ISesionRepository } from '../domain/sesion.repository';
import { SesionMapper } from './sesion.mapper';
import {
  EjercicioPlanificadoOrmEntity,
  SerieRegistradaOrmEntity,
  SesionOrmEntity,
} from './sesion.orm-entities';

@Injectable()
export class TypeOrmSesionRepository implements ISesionRepository {
  constructor(
    @InjectRepository(SesionOrmEntity)
    private readonly repo: Repository<SesionOrmEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async findById(id: string): Promise<SesionEntrenamiento | null> {
    const found = await this.repo.findOne({
      where: { id },
      relations: { planificados: true, series: true },
    });
    return found ? SesionMapper.toDomain(found) : null;
  }

  async findInProgressByAlumno(
    alumnoId: string,
  ): Promise<SesionEntrenamiento | null> {
    const found = await this.repo.findOne({
      where: { alumnoId, estado: 'EN_CURSO' },
      relations: { planificados: true, series: true },
    });
    return found ? SesionMapper.toDomain(found) : null;
  }

  async findByAlumno(alumnoId: string): Promise<SesionEntrenamiento[]> {
    const found = await this.repo.find({
      where: { alumnoId },
      relations: { planificados: true, series: true },
      order: { fechaInicio: 'DESC' },
    });
    return found.map((item) => SesionMapper.toDomain(item));
  }

  async findFinishedByAlumno(alumnoId: string): Promise<SesionEntrenamiento[]> {
    const found = await this.repo.find({
      where: { alumnoId, estado: 'FINALIZADA' },
      relations: { planificados: true, series: true },
      order: { fechaInicio: 'ASC' },
    });
    return found.map((item) => SesionMapper.toDomain(item));
  }

  async save(sesion: SesionEntrenamiento): Promise<SesionEntrenamiento> {
    await this.dataSource.transaction(async (manager) => {
      const sesionOrm = new SesionOrmEntity();
      sesionOrm.id = sesion.id;
      sesionOrm.alumnoId = sesion.alumnoId;
      sesionOrm.asignacionId = sesion.asignacionId;
      sesionOrm.rutinaId = sesion.rutinaId;
      sesionOrm.versionRutinaId = sesion.versionRutinaId;
      sesionOrm.numeroVersion = sesion.numeroVersion;
      sesionOrm.diaRutinaId = sesion.diaRutinaId;
      sesionOrm.diaNombre = sesion.diaNombre;
      sesionOrm.fechaInicio = sesion.fechaInicio;
      sesionOrm.fechaFin = sesion.fechaFin;
      sesionOrm.estado = sesion.estado;
      await manager.save(SesionOrmEntity, sesionOrm);

      const existingPlanCount = await manager.count(
        EjercicioPlanificadoOrmEntity,
        { where: { sesionId: sesion.id } },
      );

      // RN-34: Ejercicios planificados are created once at session start and stay immutable.
      if (existingPlanCount === 0 && sesion.planificados.length > 0) {
        const planOrm = sesion.planificados.map((p) => {
          const orm = new EjercicioPlanificadoOrmEntity();
          orm.id = p.id;
          orm.sesionId = sesion.id;
          orm.ejercicioId = p.ejercicioId;
          orm.orden = p.orden;
          orm.seriesObjetivo = p.seriesObjetivo;
          orm.repeticionesObjetivo = p.repeticionesObjetivo;
          orm.rpe = p.rpe !== null ? String(p.rpe) : null;
          orm.cargaSugerida =
            p.cargaSugerida !== null ? String(p.cargaSugerida) : null;
          return orm;
        });
        await manager.save(EjercicioPlanificadoOrmEntity, planOrm);
      }

      await manager.delete(SerieRegistradaOrmEntity, { sesionId: sesion.id });
      if (sesion.series.length > 0) {
        const seriesOrm = sesion.series.map((s) => {
          const orm = new SerieRegistradaOrmEntity();
          orm.id = s.id;
          orm.sesionId = sesion.id;
          orm.ejercicioId = s.ejercicioId;
          orm.numeroSerie = s.numeroSerie;
          orm.pesoKg = String(s.pesoKg);
          orm.repeticiones = s.repeticiones;
          return orm;
        });
        await manager.save(SerieRegistradaOrmEntity, seriesOrm);
      }
    });

    const reloaded = await this.findById(sesion.id);
    return reloaded ?? sesion;
  }
}
