import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import {
  TIPOS_REGISTRO,
  TipoRegistroEjercicio,
} from '../../domain/ejercicio.entity';

export class EditarEjercicioDto {
  @ApiPropertyOptional({ example: 'Press de banca plano' })
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional({ example: 'Pecho' })
  @IsOptional()
  @IsString()
  grupoMuscular?: string;

  @ApiPropertyOptional({ example: 'Mantener escápulas retraídas.' })
  @IsOptional()
  @IsString()
  descripcionTecnica?: string | null;

  @ApiPropertyOptional({ enum: TIPOS_REGISTRO })
  @IsOptional()
  @IsIn(TIPOS_REGISTRO)
  tipoRegistro?: TipoRegistroEjercicio;
}
