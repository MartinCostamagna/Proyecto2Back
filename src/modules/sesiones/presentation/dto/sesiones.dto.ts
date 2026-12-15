import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, IsUUID, Min } from 'class-validator';

export class IniciarSesionDto {
  @ApiProperty()
  @IsUUID('4', { message: 'El diaRutinaId debe ser un UUID válido.' })
  diaRutinaId: string;
}

export class RegistrarSerieDto {
  @ApiProperty()
  @IsUUID('4', { message: 'El ejercicioId debe ser un UUID válido.' })
  ejercicioId: string;

  @ApiPropertyOptional({ example: 60 })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'El peso no puede ser negativo.' })
  pesoKg?: number;

  @ApiProperty({ example: 8 })
  @IsInt({ message: 'Las repeticiones o duración deben ser un número entero.' })
  @Min(1, { message: 'Las repeticiones o duración deben ser mayores a cero.' })
  repeticiones: number;
}

export class EditarSerieDto {
  @ApiPropertyOptional({ example: 65 })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'El peso no puede ser negativo.' })
  pesoKg?: number;

  @ApiProperty({ example: 8 })
  @IsInt({ message: 'Las repeticiones o duración deben ser un número entero.' })
  @Min(1, { message: 'Las repeticiones o duración deben ser mayores a cero.' })
  repeticiones: number;
}

export class HistorialQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  alumnoId?: string;
}
