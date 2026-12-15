import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class DetalleEjercicioDto {
  @ApiProperty()
  @IsUUID('4', { message: 'El ejercicioId debe ser un UUID válido.' })
  ejercicioId: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  orden: number;

  @ApiProperty({ example: 4 })
  @IsInt()
  @Min(1)
  series: number;

  @ApiProperty({ example: 8 })
  @IsInt()
  @Min(1)
  repeticionesObjetivo: number;

  @ApiPropertyOptional({ example: 8 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  rpe?: number | null;

  @ApiPropertyOptional({ example: 60 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  cargaSugerida?: number | null;
}

export class DiaRutinaDto {
  @ApiProperty({ example: 'Día A: Torso' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del día es obligatorio.' })
  nombre: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  orden: number;

  @ApiProperty({ type: [DetalleEjercicioDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Cada día debe tener al menos un ejercicio.' })
  @ValidateNested({ each: true })
  @Type(() => DetalleEjercicioDto)
  detalles: DetalleEjercicioDto[];
}

export class GuardarRutinaDto {
  @ApiProperty({ example: 'Fuerza base' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la rutina es obligatorio.' })
  nombre: string;

  @ApiProperty({ type: [DiaRutinaDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'La rutina debe tener al menos un día.' })
  @ValidateNested({ each: true })
  @Type(() => DiaRutinaDto)
  dias: DiaRutinaDto[];
}
