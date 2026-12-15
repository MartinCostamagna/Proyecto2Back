import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class SolicitarVinculoDto {
  @ApiProperty({ example: 'martin@mirutina.com' })
  @IsEmail({}, { message: 'Debe ingresar un correo electrónico válido.' })
  alumnoEmail: string;
}
