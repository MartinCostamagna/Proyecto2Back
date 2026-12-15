import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'tokens_revocados' })
export class TokenRevocadoOrmEntity {
  @PrimaryColumn('uuid')
  jti: string;

  @Column({ name: 'expira_en', type: 'timestamptz' })
  expiraEn: Date;

  @Column({
    name: 'revocado_en',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  revocadoEn: Date;
}
