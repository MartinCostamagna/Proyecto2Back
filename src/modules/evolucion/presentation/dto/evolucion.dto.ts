import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class EvolucionEjerciciosQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  alumnoId?: string;
}

export class EvolucionQueryDto {
  @ApiProperty()
  @IsUUID('4', { message: 'El ejercicioId debe ser un UUID válido.' })
  ejercicioId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  alumnoId?: string;
}
