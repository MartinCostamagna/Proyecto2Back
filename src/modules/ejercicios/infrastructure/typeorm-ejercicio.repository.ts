import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Ejercicio } from '../domain/ejercicio.entity';
import {
  EjercicioFiltro,
  IEjercicioRepository,
} from '../domain/ejercicio.repository';
import { EjercicioMapper } from './ejercicio.mapper';
import { EjercicioOrmEntity } from './ejercicio.orm-entity';

@Injectable()
export class TypeOrmEjercicioRepository implements IEjercicioRepository {
  constructor(
    @InjectRepository(EjercicioOrmEntity)
    private readonly repo: Repository<EjercicioOrmEntity>,
  ) {}

  async findAll(filtro?: EjercicioFiltro): Promise<Ejercicio[]> {
    const qb = this.repo.createQueryBuilder('e');
    if (!filtro?.incluirDadosDeBaja) {
      qb.andWhere('e.estado = :estado', { estado: 'ACTIVO' });
    }
    if (filtro?.grupoMuscular) {
      qb.andWhere('LOWER(e.grupoMuscular) = LOWER(:grupo)', {
        grupo: filtro.grupoMuscular,
      });
    }
    if (filtro?.q) {
      qb.andWhere('LOWER(e.nombre) LIKE LOWER(:q)', {
        q: `%${filtro.q}%`,
      });
    }
    qb.orderBy('e.nombre', 'ASC');
    const items = await qb.getMany();
    return items.map((item) => EjercicioMapper.toDomain(item));
  }

  async findById(id: string): Promise<Ejercicio | null> {
    const found = await this.repo.findOne({ where: { id } });
    return found ? EjercicioMapper.toDomain(found) : null;
  }

  async findByIds(ids: string[]): Promise<Ejercicio[]> {
    if (ids.length === 0) {
      return [];
    }
    const unique = Array.from(new Set(ids));
    const found = await this.repo.find({ where: { id: In(unique) } });
    return found.map((item) => EjercicioMapper.toDomain(item));
  }

  async findByNombreIgnoreCase(nombre: string): Promise<Ejercicio | null> {
    const found = await this.repo
      .createQueryBuilder('e')
      .where('LOWER(e.nombre) = LOWER(:nombre)', { nombre: nombre.trim() })
      .getOne();
    return found ? EjercicioMapper.toDomain(found) : null;
  }

  async isUsed(id: string): Promise<boolean> {
    const rows = await this.repo.manager.query<Array<{ used: boolean }>>(
      `SELECT (
        EXISTS (SELECT 1 FROM detalles_ejercicio WHERE ejercicio_id = $1)
        OR EXISTS (SELECT 1 FROM series_registradas WHERE ejercicio_id = $1)
      ) AS used`,
      [id],
    );
    return Boolean(rows[0]?.used);
  }

  async usedIds(ids: string[]): Promise<Set<string>> {
    if (ids.length === 0) {
      return new Set<string>();
    }
    const rows = await this.repo.manager.query<Array<{ id: string }>>(
      `SELECT DISTINCT ejercicio_id AS id
       FROM (
         SELECT ejercicio_id FROM detalles_ejercicio WHERE ejercicio_id = ANY($1)
         UNION
         SELECT ejercicio_id FROM series_registradas WHERE ejercicio_id = ANY($1)
       ) u`,
      [ids],
    );
    return new Set(rows.map((r) => r.id));
  }

  async save(ejercicio: Ejercicio): Promise<Ejercicio> {
    const saved = await this.repo.save(EjercicioMapper.toOrm(ejercicio));
    return EjercicioMapper.toDomain(saved);
  }
}
