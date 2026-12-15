import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ConsultarEvolucionUseCase } from '../application/consultar-evolucion.use-case';
import { ListarEjerciciosEvolucionUseCase } from '../application/listar-ejercicios-evolucion.use-case';
import {
  EvolucionEjerciciosQueryDto,
  EvolucionQueryDto,
} from './dto/evolucion.dto';

@ApiTags('Evolución')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('evolucion')
export class EvolucionController {
  constructor(
    private readonly listarEjercicios: ListarEjerciciosEvolucionUseCase,
    private readonly consultarEvolucion: ConsultarEvolucionUseCase,
  ) {}

  @Get('ejercicios')
  ejercicios(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: EvolucionEjerciciosQueryDto,
  ) {
    return this.listarEjercicios.execute(user, query.alumnoId);
  }

  @Get()
  evolucion(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: EvolucionQueryDto,
  ) {
    return this.consultarEvolucion.execute(user, {
      ejercicioId: query.ejercicioId,
      alumnoId: query.alumnoId,
    });
  }
}
