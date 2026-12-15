import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import {
  RolUsuario,
  ROLES_USUARIO,
} from '../../../../common/domain/authenticated-user';

export class RegisterDto {
  @ApiProperty({ example: 'Laura' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  nombre: string;

  @ApiProperty({ example: 'Benítez' })
  @IsString()
  @IsNotEmpty({ message: 'El apellido es obligatorio.' })
  apellido: string;

  @ApiProperty({ example: '1992-05-14' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha de nacimiento debe tener formato YYYY-MM-DD.',
  })
  fechaNacimiento: string;

  @ApiProperty({ example: 'laura@mirutina.com' })
  @IsEmail({}, { message: 'El correo electrónico no tiene un formato válido.' })
  email: string;

  @ApiProperty({ example: 'segura123' })
  @IsString()
  @MinLength(6, {
    message: 'La contraseña debe tener al menos 6 caracteres.',
  })
  password: string;

  @ApiProperty({ example: ['ENTRENADOR'], enum: ROLES_USUARIO, isArray: true })
  @IsArray()
  @ArrayNotEmpty({ message: 'Debe seleccionar al menos un rol.' })
  @IsIn(ROLES_USUARIO, { each: true })
  roles: RolUsuario[];
}
