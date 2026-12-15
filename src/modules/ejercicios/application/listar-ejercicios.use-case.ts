import { Inject, Injectable } from '@nestjs/common';
import {
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../usuarios/domain/usuario.repository';
import {
  EstadoEjercicio,
  TipoRegistroEjercicio,
} from '../domain/ejercicio.entity';
import {
  EJERCICIO_REPOSITORY,
  EjercicioFiltro,
  IEjercicioRepository,
} from '../domain/ejercicio.repository';

export interface EjercicioView {
  id: string;
  nombre: string;
  grupoMuscular: string;
  descripcionTecnica: string | null;
  tipoRegistro: TipoRegistroEjercicio;
  creadorId: string;
  creadorNombre: string;
  estado: EstadoEjercicio;
  enUso: boolean;
}

@Injectable()
export class ListarEjerciciosUseCase {
  constructor(
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
  ) {}

  async execute(filtro?: EjercicioFiltro): Promise<EjercicioView[]> {
    const ejercicios = await this.ejercicioRepo.findAll({
      grupoMuscular: filtro?.grupoMuscular?.trim() || undefined,
      q: filtro?.q?.trim() || undefined,
      incluirDadosDeBaja: filtro?.incluirDadosDeBaja ?? false,
    });

    const [creadores, usedSet] = await Promise.all([
      this.usuarioRepo.findByIds(ejercicios.map((e) => e.creadorId)),
      this.ejercicioRepo.usedIds(ejercicios.map((e) => e.id)),
    ]);

    const creadorMap = new Map(creadores.map((u) => [u.id, u.nombreCompleto]));

    return ejercicios.map((e) => ({
      id: e.id,
      nombre: e.nombre,
      grupoMuscular: e.grupoMuscular,
      descripcionTecnica: e.descripcionTecnica,
      tipoRegistro: e.tipoRegistro,
      creadorId: e.creadorId,
      creadorNombre: creadorMap.get(e.creadorId) ?? 'Usuario',
      estado: e.estado,
      enUso: usedSet.has(e.id),
    }));
  }
}
