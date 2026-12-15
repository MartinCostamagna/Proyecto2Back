import {
  Body,
  Controller,
  Get,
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
import { CrearEjercicioUseCase } from '../application/crear-ejercicio.use-case';
import { DarDeBajaEjercicioUseCase } from '../application/dar-de-baja-ejercicio.use-case';
import { EditarEjercicioUseCase } from '../application/editar-ejercicio.use-case';
import { ListarEjerciciosUseCase } from '../application/listar-ejercicios.use-case';
import { Ejercicio } from '../domain/ejercicio.entity';
import { CrearEjercicioDto } from './dto/crear-ejercicio.dto';
import { EditarEjercicioDto } from './dto/editar-ejercicio.dto';
import { ListarEjerciciosQuery } from './dto/listar-ejercicios.query';

function toResponse(e: Ejercicio) {
  return {
    id: e.id,
    nombre: e.nombre,
    grupoMuscular: e.grupoMuscular,
    descripcionTecnica: e.descripcionTecnica,
    tipoRegistro: e.tipoRegistro,
    creadorId: e.creadorId,
    estado: e.estado,
  };
}

@ApiTags('Ejercicios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ejercicios')
export class EjerciciosController {
  constructor(
    private readonly crearEjercicio: CrearEjercicioUseCase,
    private readonly listarEjercicios: ListarEjerciciosUseCase,
    private readonly editarEjercicio: EditarEjercicioUseCase,
    private readonly darDeBajaEjercicio: DarDeBajaEjercicioUseCase,
  ) {}

  @Get()
  listar(@Query() query: ListarEjerciciosQuery) {
    return this.listarEjercicios.execute(query);
  }

  @Post()
  @Roles('ENTRENADOR')
  async crear(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CrearEjercicioDto,
  ) {
    const ejercicio = await this.crearEjercicio.execute(user, dto);
    return toResponse(ejercicio);
  }

  @Patch(':id')
  @Roles('ENTRENADOR')
  async editar(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EditarEjercicioDto,
  ) {
    const ejercicio = await this.editarEjercicio.execute(user, id, dto);
    return toResponse(ejercicio);
  }

  @Patch(':id/baja')
  @Roles('ENTRENADOR')
  async darDeBaja(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const ejercicio = await this.darDeBajaEjercicio.execute(user, id);
    return toResponse(ejercicio);
  }
}
