import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Usuario } from '../domain/usuario.entity';
import { IUsuarioRepository } from '../domain/usuario.repository';
import { UsuarioMapper } from './usuario.mapper';
import { UsuarioOrmEntity } from './usuario.orm-entity';

@Injectable()
export class TypeOrmUsuarioRepository implements IUsuarioRepository {
  constructor(
    @InjectRepository(UsuarioOrmEntity)
    private readonly repo: Repository<UsuarioOrmEntity>,
  ) {}

  async findById(id: string): Promise<Usuario | null> {
    const found = await this.repo.findOne({ where: { id } });
    return found ? UsuarioMapper.toDomain(found) : null;
  }

  async findByIds(ids: string[]): Promise<Usuario[]> {
    if (ids.length === 0) {
      return [];
    }
    const unique = Array.from(new Set(ids));
    const found = await this.repo.find({ where: { id: In(unique) } });
    return found.map((item) => UsuarioMapper.toDomain(item));
  }

  async findByEmail(email: string): Promise<Usuario | null> {
    const normalized = email.trim().toLowerCase();
    const found = await this.repo
      .createQueryBuilder('u')
      .where('LOWER(u.email) = :email', { email: normalized })
      .getOne();
    return found ? UsuarioMapper.toDomain(found) : null;
  }

  async save(usuario: Usuario): Promise<Usuario> {
    const saved = await this.repo.save(UsuarioMapper.toOrm(usuario));
    return UsuarioMapper.toDomain(saved);
  }
}
