import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID, Matches } from 'class-validator';

export class AsignarRutinaDto {
  @ApiProperty()
  @IsUUID('4', { message: 'El alumnoId debe ser un UUID válido.' })
  alumnoId: string;

  @ApiProperty()
  @IsUUID('4', { message: 'El rutinaId debe ser un UUID válido.' })
  rutinaId: string;

  @ApiProperty({ example: '2026-12-15' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha de inicio debe tener formato YYYY-MM-DD.',
  })
  fechaInicio: string;

  @ApiPropertyOptional({ example: '2027-01-15' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha de fin debe tener formato YYYY-MM-DD.',
  })
  fechaFin?: string | null;
}
