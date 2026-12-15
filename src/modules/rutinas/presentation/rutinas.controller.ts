import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ConsultarHistorialVersionesUseCase } from '../application/consultar-historial-versiones.use-case';
import { CrearRutinaUseCase } from '../application/crear-rutina.use-case';
import { EditarRutinaUseCase } from '../application/editar-rutina.use-case';
import { ListarMisRutinasUseCase } from '../application/listar-mis-rutinas.use-case';
import { ObtenerRutinaUseCase } from '../application/obtener-rutina.use-case';
import { GuardarRutinaDto } from './dto/guardar-rutina.dto';

@ApiTags('Rutinas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rutinas')
export class RutinasController {
  constructor(
    private readonly crearRutina: CrearRutinaUseCase,
    private readonly editarRutina: EditarRutinaUseCase,
    private readonly listarMisRutinas: ListarMisRutinasUseCase,
    private readonly obtenerRutina: ObtenerRutinaUseCase,
    private readonly consultarHistorialVersiones: ConsultarHistorialVersionesUseCase,
  ) {}

  @Get()
  @Roles('ENTRENADOR')
  listar(@CurrentUser() user: AuthenticatedUser) {
    return this.listarMisRutinas.execute(user);
  }

  @Get(':id')
  @Roles('ENTRENADOR')
  obtener(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.obtenerRutina.execute(user, id);
  }

  @Post()
  @Roles('ENTRENADOR')
  crear(@CurrentUser() user: AuthenticatedUser, @Body() dto: GuardarRutinaDto) {
    return this.crearRutina.execute(user, dto);
  }

  @Put(':id')
  @Roles('ENTRENADOR')
  editar(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: GuardarRutinaDto,
  ) {
    return this.editarRutina.execute(user, id, dto);
  }

  @Get(':id/versiones')
  historialVersiones(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.consultarHistorialVersiones.execute(user, id);
  }
}
