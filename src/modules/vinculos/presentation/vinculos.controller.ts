import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { AceptarVinculoUseCase } from '../application/aceptar-vinculo.use-case';
import { FinalizarVinculoUseCase } from '../application/finalizar-vinculo.use-case';
import { ListarVinculosUseCase } from '../application/listar-vinculos.use-case';
import { SolicitarVinculoUseCase } from '../application/solicitar-vinculo.use-case';
import { SolicitarVinculoDto } from './dto/solicitar-vinculo.dto';

@ApiTags('Vínculos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('vinculos')
export class VinculosController {
  constructor(
    private readonly solicitarVinculo: SolicitarVinculoUseCase,
    private readonly aceptarVinculo: AceptarVinculoUseCase,
    private readonly finalizarVinculo: FinalizarVinculoUseCase,
    private readonly listarVinculos: ListarVinculosUseCase,
  ) {}

  @Get()
  listar(@CurrentUser() user: AuthenticatedUser) {
    return this.listarVinculos.execute(user);
  }

  @Post()
  @Roles('ENTRENADOR')
  solicitar(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SolicitarVinculoDto,
  ) {
    return this.solicitarVinculo.execute(user, dto.alumnoEmail);
  }

  @Patch(':id/aceptar')
  @Roles('ALUMNO')
  aceptar(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.aceptarVinculo.execute(user, id);
  }

  @Patch(':id/finalizar')
  finalizar(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.finalizarVinculo.execute(user, id);
  }
}
