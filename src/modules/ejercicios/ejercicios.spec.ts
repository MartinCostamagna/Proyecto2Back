import {
  DomainConflictError,
  DomainForbiddenError,
  DomainNotFoundError,
  DomainRuleViolationError,
} from '../../common/domain/domain-error';
import { AuthenticatedUser } from '../../common/domain/authenticated-user';
import { Usuario } from '../usuarios/domain/usuario.entity';
import { IUsuarioRepository } from '../usuarios/domain/usuario.repository';
import { CrearEjercicioUseCase } from './application/crear-ejercicio.use-case';
import { DarDeBajaEjercicioUseCase } from './application/dar-de-baja-ejercicio.use-case';
import { EditarEjercicioUseCase } from './application/editar-ejercicio.use-case';
import { ListarEjerciciosUseCase } from './application/listar-ejercicios.use-case';
import { Ejercicio } from './domain/ejercicio.entity';
import { IEjercicioRepository } from './domain/ejercicio.repository';

class InMemoryUsuarioRepo implements IUsuarioRepository {
  items = new Map<string, Usuario>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByIds(ids: string[]) {
    return ids.map((id) => this.items.get(id)).filter((u): u is Usuario => !!u);
  }
  async findByEmail() {
    return null;
  }
  async save(u: Usuario) {
    this.items.set(u.id, u);
    return u;
  }
}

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

  it('US-02 / RN-02 / RN-03: lista ejercicios con filtros, creadorNombre, enUso y valida edición de tipoRegistro sin uso y errores 400/403/404/409', async () => {
    const userRepo = new InMemoryUsuarioRepo();
    const uTrainerA = Usuario.crear({
      id: trainerA.id,
      nombre: 'Laura',
      apellido: 'Benítez',
      fechaNacimiento: '1988-01-01',
      email: trainerA.email,
      passwordHash: 'h',
      roles: ['ENTRENADOR'],
    });
    await userRepo.save(uTrainerA);

    const listar = new ListarEjerciciosUseCase(repo, userRepo);
    const ej = await crear.execute(trainerA, {
      nombre: 'Dominadas',
      grupoMuscular: 'Espalda',
      tipoRegistro: 'TIEMPO',
    });
    await crear.execute(trainerA, {
      nombre: 'Press militar',
      grupoMuscular: 'Hombros',
      tipoRegistro: 'PESO_REPS',
    });

    // Sin uso, puede cambiar tipoRegistro
    const editOk = await editar.execute(trainerA, ej.id, {
      tipoRegistro: 'PESO_REPS',
      descripcionTecnica: 'Agarre prono',
    });
    expect(editOk.tipoRegistro).toBe('PESO_REPS');

    repo.used.add(ej.id);
    const listados = await listar.execute({
      grupoMuscular: 'Espalda',
      q: 'dom',
    });
    expect(listados).toHaveLength(1);
    expect(listados[0].creadorNombre).toBe('Laura Benítez');
    expect(listados[0].enUso).toBe(true);

    // Validaciones de errores
    await expect(
      crear.execute(trainerA, {
        nombre: ' ',
        grupoMuscular: 'Pecho',
        tipoRegistro: 'PESO_REPS',
      }),
    ).rejects.toThrow(DomainRuleViolationError);

    await expect(
      editar.execute(student, ej.id, { nombre: 'Otro' }),
    ).rejects.toThrow(DomainForbiddenError);

    await expect(
      editar.execute(trainerA, 'no-existe', { nombre: 'Otro' }),
    ).rejects.toThrow(DomainNotFoundError);

    await expect(
      editar.execute(trainerA, ej.id, { nombre: 'Press militar' }),
    ).rejects.toThrow(DomainConflictError);

    await expect(baja.execute(student, ej.id)).rejects.toThrow(
      DomainForbiddenError,
    );
    await expect(baja.execute(trainerA, 'no-existe')).rejects.toThrow(
      DomainNotFoundError,
    );
  });
});
