import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import {
  TIPOS_REGISTRO,
  TipoRegistroEjercicio,
} from '../../domain/ejercicio.entity';

export class CrearEjercicioDto {
  @ApiProperty({ example: 'Press de banca' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del ejercicio es obligatorio.' })
  nombre: string;

  @ApiProperty({ example: 'Pecho' })
  @IsString()
  @IsNotEmpty({ message: 'El grupo muscular principal es obligatorio.' })
  grupoMuscular: string;

  @ApiPropertyOptional({ example: 'Barra a la altura del pecho, codos a 45°.' })
  @IsOptional()
  @IsString()
  descripcionTecnica?: string | null;

  @ApiProperty({ enum: TIPOS_REGISTRO, example: 'PESO_REPS' })
  @IsIn(TIPOS_REGISTRO, {
    message: 'El tipo de registro debe ser PESO_REPS o TIEMPO.',
  })
  tipoRegistro: TipoRegistroEjercicio;
}
