import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ITokenRevocationRepository } from '../domain/token-revocation.repository';
import { TokenRevocadoOrmEntity } from './token-revocado.orm-entity';

@Injectable()
export class TypeOrmTokenRevocationRepository implements ITokenRevocationRepository {
  constructor(
    @InjectRepository(TokenRevocadoOrmEntity)
    private readonly repo: Repository<TokenRevocadoOrmEntity>,
  ) {}

  async revoke(jti: string, expiraEn: Date): Promise<void> {
    const entity = new TokenRevocadoOrmEntity();
    entity.jti = jti;
    entity.expiraEn = expiraEn;
    entity.revocadoEn = new Date();
    await this.repo.save(entity);
  }

  async isRevoked(jti: string): Promise<boolean> {
    const count = await this.repo.count({ where: { jti } });
    return count > 0;
  }
}
