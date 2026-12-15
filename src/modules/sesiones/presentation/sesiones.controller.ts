import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ConsultarDetalleSesionUseCase } from '../application/consultar-detalle-sesion.use-case';
import { ConsultarHistorialSesionesUseCase } from '../application/consultar-historial-sesiones.use-case';
import { EditarSerieUseCase } from '../application/editar-serie.use-case';
import { EliminarSerieUseCase } from '../application/eliminar-serie.use-case';
import { FinalizarSesionUseCase } from '../application/finalizar-sesion.use-case';
import { IniciarSesionEntrenamientoUseCase } from '../application/iniciar-sesion-entrenamiento.use-case';
import { ObtenerSesionEnCursoUseCase } from '../application/obtener-sesion-en-curso.use-case';
import { RegistrarSerieUseCase } from '../application/registrar-serie.use-case';
import {
  EditarSerieDto,
  HistorialQueryDto,
  IniciarSesionDto,
  RegistrarSerieDto,
} from './dto/sesiones.dto';

@ApiTags('Sesiones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('sesiones')
export class SesionesController {
  constructor(
    private readonly iniciarSesion: IniciarSesionEntrenamientoUseCase,
    private readonly obtenerEnCurso: ObtenerSesionEnCursoUseCase,
    private readonly registrarSerie: RegistrarSerieUseCase,
    private readonly editarSerie: EditarSerieUseCase,
    private readonly eliminarSerie: EliminarSerieUseCase,
    private readonly finalizarSesion: FinalizarSesionUseCase,
    private readonly consultarHistorial: ConsultarHistorialSesionesUseCase,
    private readonly consultarDetalle: ConsultarDetalleSesionUseCase,
  ) {}

  @Get('en-curso')
  @Roles('ALUMNO')
  enCurso(@CurrentUser() user: AuthenticatedUser) {
    return this.obtenerEnCurso.execute(user);
  }

  @Post('iniciar')
  @Roles('ALUMNO')
  iniciar(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: IniciarSesionDto,
  ) {
    return this.iniciarSesion.execute(user, dto.diaRutinaId);
  }

  @Post(':id/series')
  @Roles('ALUMNO')
  agregarSerie(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RegistrarSerieDto,
  ) {
    return this.registrarSerie.execute(user, id, dto);
  }

  @Patch(':id/series/:serieId')
  @Roles('ALUMNO')
  actualizarSerie(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('serieId', ParseUUIDPipe) serieId: string,
    @Body() dto: EditarSerieDto,
  ) {
    return this.editarSerie.execute(user, id, serieId, dto);
  }

  @Delete(':id/series/:serieId')
  @Roles('ALUMNO')
  quitarSerie(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('serieId', ParseUUIDPipe) serieId: string,
  ) {
    return this.eliminarSerie.execute(user, id, serieId);
  }

  @Post(':id/finalizar')
  @HttpCode(HttpStatus.OK)
  @Roles('ALUMNO')
  finalizar(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.finalizarSesion.execute(user, id);
  }

  @Get('historial')
  historial(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: HistorialQueryDto,
  ) {
    return this.consultarHistorial.execute(user, query.alumnoId);
  }

  @Get(':id/detalle')
  detalle(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.consultarDetalle.execute(user, id);
  }
}
