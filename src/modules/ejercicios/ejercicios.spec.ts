import {
  DomainConflictError,
  DomainForbiddenError,
} from '../../common/domain/domain-error';
import { AuthenticatedUser } from '../../common/domain/authenticated-user';
import { CrearEjercicioUseCase } from './application/crear-ejercicio.use-case';
import { DarDeBajaEjercicioUseCase } from './application/dar-de-baja-ejercicio.use-case';
import { EditarEjercicioUseCase } from './application/editar-ejercicio.use-case';
import { Ejercicio } from './domain/ejercicio.entity';
import { IEjercicioRepository } from './domain/ejercicio.repository';

class InMemoryEjercicioRepo implements IEjercicioRepository {
  items = new Map<string, Ejercicio>();
  used = new Set<string>();

  async findAll(filtro?: {
    grupoMuscular?: string;
    q?: string;
    incluirDadosDeBaja?: boolean;
  }) {
    return Array.from(this.items.values()).filter((e) => {
      if (!filtro?.incluirDadosDeBaja && !e.estaActivo()) return false;
      if (
        filtro?.grupoMuscular &&
        e.grupoMuscular.toLowerCase() !== filtro.grupoMuscular.toLowerCase()
      )
        return false;
      if (filtro?.q && !e.nombre.toLowerCase().includes(filtro.q.toLowerCase()))
        return false;
      return true;
    });
  }
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByIds(ids: string[]) {
    return ids
      .map((id) => this.items.get(id))
      .filter((e): e is Ejercicio => !!e);
  }
  async findByNombreIgnoreCase(nombre: string) {
    for (const e of this.items.values()) {
      if (e.nombre.toLowerCase() === nombre.trim().toLowerCase()) return e;
    }
    return null;
  }
  async isUsed(id: string) {
    return this.used.has(id);
  }
  async usedIds(ids: string[]) {
    return new Set(ids.filter((id) => this.used.has(id)));
  }
  async save(ejercicio: Ejercicio) {
    this.items.set(ejercicio.id, ejercicio);
    return ejercicio;
  }
}

const trainerA: AuthenticatedUser = {
  id: 'e1',
  email: 'a@demo.com',
  roles: ['ENTRENADOR'],
  jti: 'j1',
};
const trainerB: AuthenticatedUser = {
  id: 'e2',
  email: 'b@demo.com',
  roles: ['ENTRENADOR'],
  jti: 'j2',
};
const student: AuthenticatedUser = {
  id: 'a1',
  email: 's@demo.com',
  roles: ['ALUMNO'],
  jti: 'j3',
};

describe('Ejercicios (US-02..US-05, RN-01..RN-04, RN-45, RN-46)', () => {
  let repo: InMemoryEjercicioRepo;
  let crear: CrearEjercicioUseCase;
  let editar: EditarEjercicioUseCase;
  let baja: DarDeBajaEjercicioUseCase;

  beforeEach(() => {
    repo = new InMemoryEjercicioRepo();
    crear = new CrearEjercicioUseCase(repo);
    editar = new EditarEjercicioUseCase(repo);
    baja = new DarDeBajaEjercicioUseCase(repo);
  });

  it('RN-01 y RN-45: entrenador crea ejercicio y rechaza duplicado o alumno', async () => {
    const ej = await crear.execute(trainerA, {
      nombre: 'Press de banca',
      grupoMuscular: 'Pecho',
      tipoRegistro: 'PESO_REPS',
    });
    expect(ej.estado).toBe('ACTIVO');

    await expect(
      crear.execute(trainerB, {
        nombre: 'press de banca',
        grupoMuscular: 'Pecho',
        tipoRegistro: 'PESO_REPS',
      }),
    ).rejects.toThrow(DomainConflictError);

    await expect(
      crear.execute(student, {
        nombre: 'Sentadilla',
        grupoMuscular: 'Piernas',
        tipoRegistro: 'PESO_REPS',
      }),
    ).rejects.toThrow(DomainForbiddenError);
  });

  it('RN-45 y RN-46: otro entrenador puede editar, pero no cambiar tipoRegistro si ya está en uso', async () => {
    const ej = await crear.execute(trainerA, {
      nombre: 'Plancha',
      grupoMuscular: 'Core',
      tipoRegistro: 'TIEMPO',
    });

    repo.used.add(ej.id);

    await expect(
      editar.execute(trainerB, ej.id, { tipoRegistro: 'PESO_REPS' }),
    ).rejects.toThrow(DomainConflictError);

    const updated = await editar.execute(trainerB, ej.id, {
      nombre: 'Plancha abdominal',
    });
    expect(updated.nombre).toBe('Plancha abdominal');
  });

  it('US-05 / RN-04: baja lógica mantiene registro y cambia estado a DADO_DE_BAJA', async () => {
    const ej = await crear.execute(trainerA, {
      nombre: 'Remo',
      grupoMuscular: 'Espalda',
      tipoRegistro: 'PESO_REPS',
    });

    const dadoDeBaja = await baja.execute(trainerB, ej.id);
    expect(dadoDeBaja.estado).toBe('DADO_DE_BAJA');
    expect((await repo.findAll()).length).toBe(0);
    expect((await repo.findAll({ incluirDadosDeBaja: true })).length).toBe(1);
  });
});
