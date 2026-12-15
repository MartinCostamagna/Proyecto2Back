import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Asignacion } from '../domain/asignacion.entity';
import { IAsignacionRepository } from '../domain/asignacion.repository';
import { AsignacionMapper } from './asignacion.mapper';
import { AsignacionOrmEntity } from './asignacion.orm-entity';

@Injectable()
export class TypeOrmAsignacionRepository implements IAsignacionRepository {
  constructor(
    @InjectRepository(AsignacionOrmEntity)
    private readonly repo: Repository<AsignacionOrmEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async findById(id: string): Promise<Asignacion | null> {
    const found = await this.repo.findOne({ where: { id } });
    return found ? AsignacionMapper.toDomain(found) : null;
  }

  async findActiveByAlumno(alumnoId: string): Promise<Asignacion | null> {
    const found = await this.repo.findOne({
      where: { alumnoId, estado: 'ACTIVA' },
    });
    return found ? AsignacionMapper.toDomain(found) : null;
  }

  async save(asignacion: Asignacion): Promise<Asignacion> {
    const saved = await this.repo.save(AsignacionMapper.toOrm(asignacion));
    return AsignacionMapper.toDomain(saved);
  }

  async saveReplacingActive(
    nueva: Asignacion,
    anterior?: Asignacion | null,
  ): Promise<Asignacion> {
    return this.dataSource.transaction(async (manager) => {
      if (anterior) {
        await manager.save(
          AsignacionOrmEntity,
          AsignacionMapper.toOrm(anterior),
        );
      }
      const saved = await manager.save(
        AsignacionOrmEntity,
        AsignacionMapper.toOrm(nueva),
      );
      return AsignacionMapper.toDomain(saved);
    });
  }

  async finalizeActiveByAlumnoAndAsignador(
    alumnoId: string,
    asignadorId: string,
    fechaFin: string,
  ): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(AsignacionOrmEntity)
      .set({ estado: 'FINALIZADA', fechaFin })
      .where('alumno_id = :alumnoId', { alumnoId })
      .andWhere('asignador_id = :asignadorId', { asignadorId })
      .andWhere('estado = :estado', { estado: 'ACTIVA' })
      .execute();
  }
}
