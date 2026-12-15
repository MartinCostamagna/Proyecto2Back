import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Vinculo } from '../domain/vinculo.entity';
import { IVinculoRepository } from '../domain/vinculo.repository';
import { VinculoMapper } from './vinculo.mapper';
import { VinculoOrmEntity } from './vinculo.orm-entity';

@Injectable()
export class TypeOrmVinculoRepository implements IVinculoRepository {
  constructor(
    @InjectRepository(VinculoOrmEntity)
    private readonly repo: Repository<VinculoOrmEntity>,
  ) {}

  async findById(id: string): Promise<Vinculo | null> {
    const found = await this.repo.findOne({ where: { id } });
    return found ? VinculoMapper.toDomain(found) : null;
  }

  async findPendingOrActive(
    entrenadorId: string,
    alumnoId: string,
  ): Promise<Vinculo | null> {
    const found = await this.repo.findOne({
      where: {
        entrenadorId,
        alumnoId,
        estado: In(['PENDIENTE', 'ACTIVO']),
      },
    });
    return found ? VinculoMapper.toDomain(found) : null;
  }

  async hasActiveLink(
    entrenadorId: string,
    alumnoId: string,
  ): Promise<boolean> {
    const count = await this.repo.count({
      where: { entrenadorId, alumnoId, estado: 'ACTIVO' },
    });
    return count > 0;
  }

  async findByEntrenador(entrenadorId: string): Promise<Vinculo[]> {
    const found = await this.repo.find({
      where: { entrenadorId },
      order: { creadoEn: 'DESC' },
    });
    return found.map((v) => VinculoMapper.toDomain(v));
  }

  async findByAlumno(alumnoId: string): Promise<Vinculo[]> {
    const found = await this.repo.find({
      where: { alumnoId },
      order: { creadoEn: 'DESC' },
    });
    return found.map((v) => VinculoMapper.toDomain(v));
  }

  async save(vinculo: Vinculo): Promise<Vinculo> {
    const saved = await this.repo.save(VinculoMapper.toOrm(vinculo));
    return VinculoMapper.toDomain(saved);
  }
}
