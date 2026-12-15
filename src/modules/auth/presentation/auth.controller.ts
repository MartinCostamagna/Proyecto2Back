import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CerrarSesionUseCase } from '../application/cerrar-sesion.use-case';
import { IniciarSesionUseCase } from '../application/iniciar-sesion.use-case';
import { ObtenerPerfilUseCase } from '../application/obtener-perfil.use-case';
import { RegistrarUsuarioUseCase } from '../application/registrar-usuario.use-case';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registrarUsuario: RegistrarUsuarioUseCase,
    private readonly iniciarSesion: IniciarSesionUseCase,
    private readonly cerrarSesion: CerrarSesionUseCase,
    private readonly obtenerPerfil: ObtenerPerfilUseCase,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.registrarUsuario.execute(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.iniciarSesion.execute(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  logout(@CurrentUser() user: AuthenticatedUser) {
    return this.cerrarSesion.execute(user);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.obtenerPerfil.execute(user.id);
  }
}
