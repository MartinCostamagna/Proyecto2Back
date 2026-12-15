import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { AsignarRutinaUseCase } from '../application/asignar-rutina.use-case';
import { ObtenerAsignacionActivaUseCase } from '../application/obtener-asignacion-activa.use-case';
import { AsignarRutinaDto } from './dto/asignar-rutina.dto';

@ApiTags('Asignaciones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('asignaciones')
export class AsignacionesController {
  constructor(
    private readonly asignarRutina: AsignarRutinaUseCase,
    private readonly obtenerAsignacionActiva: ObtenerAsignacionActivaUseCase,
  ) {}

  @Get('activa')
  @Roles('ALUMNO')
  obtenerActiva(@CurrentUser() user: AuthenticatedUser) {
    return this.obtenerAsignacionActiva.execute(user);
  }

  @Post()
  @Roles('ENTRENADOR')
  asignar(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AsignarRutinaDto,
  ) {
    return this.asignarRutina.execute(user, dto);
  }
}
