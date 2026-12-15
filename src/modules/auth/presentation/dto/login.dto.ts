import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'laura@mirutina.com' })
  @IsEmail({}, { message: 'Debe ingresar un correo electrónico válido.' })
  email: string;

  @ApiProperty({ example: 'segura123' })
  @IsString()
  @IsNotEmpty({ message: 'Debe ingresar su contraseña.' })
  password: string;
}
