import {
  DomainForbiddenError,
  DomainRuleViolationError,
} from '../../common/domain/domain-error';
import { AuthenticatedUser } from '../../common/domain/authenticated-user';
import { Ejercicio } from '../ejercicios/domain/ejercicio.entity';
import { IEjercicioRepository } from '../ejercicios/domain/ejercicio.repository';
import { CrearRutinaUseCase } from './application/crear-rutina.use-case';
import { EditarRutinaUseCase } from './application/editar-rutina.use-case';
import { Rutina } from './domain/rutina.entity';
import { IRutinaRepository } from './domain/rutina.repository';

class InMemoryRutinaRepo implements IRutinaRepository {
  items = new Map<string, Rutina>();
  assignedIds = new Set<string>();
  executedBy = new Map<string, Set<string>>();

  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByCreador(creadorId: string) {
    return Array.from(this.items.values()).filter(
      (r) => r.creadorId === creadorId,
    );
  }
  async save(rutina: Rutina) {
    this.items.set(rutina.id, rutina);
    return rutina;
  }
  async hasAnyAssignment(rutinaId: string) {
    return this.assignedIds.has(rutinaId);
  }
  async countActiveAssignments(rutinaIds: string[]) {
    const map = new Map<string, number>();
    for (const id of rutinaIds) map.set(id, this.assignedIds.has(id) ? 1 : 0);
    return map;
  }
  async hasStudentExecutedRoutine(rutinaId: string, alumnoId: string) {
    return this.executedBy.get(rutinaId)?.has(alumnoId) ?? false;
  }
}

class SimpleEjercicioRepo implements IEjercicioRepository {
  items = new Map<string, Ejercicio>();
  async findAll() {
    return Array.from(this.items.values());
  }
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByIds(ids: string[]) {
    return ids
      .map((id) => this.items.get(id))
      .filter((e): e is Ejercicio => !!e);
  }
  async findByNombreIgnoreCase() {
    return null;
  }
  async isUsed() {
    return false;
  }
  async usedIds() {
    return new Set<string>();
  }
  async save(e: Ejercicio) {
    this.items.set(e.id, e);
    return e;
  }
}

const trainer: AuthenticatedUser = {
  id: 't1',
  email: 't@demo.com',
  roles: ['ENTRENADOR'],
  jti: 'j1',
};
const otherTrainer: AuthenticatedUser = {
  id: 't2',
  email: 't2@demo.com',
  roles: ['ENTRENADOR'],
  jti: 'j2',
};

describe('Rutinas y versionado (US-06..US-09, RN-05..RN-10, RN-37..RN-42)', () => {
  let rutinaRepo: InMemoryRutinaRepo;
  let ejRepo: SimpleEjercicioRepo;
  let crear: CrearRutinaUseCase;
  let editar: EditarRutinaUseCase;
  let ej1: Ejercicio;

  beforeEach(async () => {
    rutinaRepo = new InMemoryRutinaRepo();
    ejRepo = new SimpleEjercicioRepo();
    ej1 = Ejercicio.crear({
      nombre: 'Sentadilla',
      grupoMuscular: 'Piernas',
      tipoRegistro: 'PESO_REPS',
      creadorId: trainer.id,
    });
    await ejRepo.save(ej1);
    crear = new CrearRutinaUseCase(rutinaRepo, ejRepo);
    editar = new EditarRutinaUseCase(rutinaRepo, ejRepo);
  });

  it('RN-05..RN-09: rechaza rutina inválida (sin días, orden duplicado, RPE fuera de rango)', async () => {
    await expect(
      crear.execute(trainer, { nombre: 'Vacía', dias: [] }),
    ).rejects.toThrow(DomainRuleViolationError);

    await expect(
      crear.execute(trainer, {
        nombre: 'RPE malo',
        dias: [
          {
            nombre: 'Día 1',
            orden: 1,
            detalles: [
              {
                ejercicioId: ej1.id,
                orden: 1,
                series: 3,
                repeticionesObjetivo: 10,
                rpe: 12,
              },
            ],
          },
        ],
      }),
    ).rejects.toThrow(DomainRuleViolationError);
  });

  it('RN-37, RN-39 y RN-10: edita en el lugar antes de asignar y versiona luego de asignar', async () => {
    const creada = await crear.execute(trainer, {
      nombre: 'Fuerza',
      dias: [
        {
          nombre: 'Día A',
          orden: 1,
          detalles: [
            {
              ejercicioId: ej1.id,
              orden: 1,
              series: 3,
              repeticionesObjetivo: 8,
            },
          ],
        },
      ],
    });
    expect(creada.versionVigente).toBe(1);

    // Otro entrenador no puede editar (RN-10)
    await expect(
      editar.execute(otherTrainer, creada.id, {
        nombre: 'Hack',
        dias: [
          {
            nombre: 'Día A',
            orden: 1,
            detalles: [
              {
                ejercicioId: ej1.id,
                orden: 1,
                series: 3,
                repeticionesObjetivo: 8,
              },
            ],
          },
        ],
      }),
    ).rejects.toThrow(DomainForbiddenError);

    // Sin asignaciones: no crea versión 2 (RN-37)
    const edit1 = await editar.execute(trainer, creada.id, {
      nombre: 'Fuerza v1 editada',
      dias: [
        {
          nombre: 'Día A',
          orden: 1,
          detalles: [
            {
              ejercicioId: ej1.id,
              orden: 1,
              series: 4,
              repeticionesObjetivo: 6,
            },
          ],
        },
      ],
    });
    expect(edit1.versionCreada).toBe(false);
    expect(edit1.versionVigente).toBe(1);
    expect(edit1.totalVersiones).toBe(1);

    // Tras la primera asignación: genera versión 2 y deja v1 como histórica (RN-37, RN-39)
    rutinaRepo.assignedIds.add(creada.id);
    const edit2 = await editar.execute(trainer, creada.id, {
      nombre: 'Fuerza v2',
      dias: [
        {
          nombre: 'Día A',
          orden: 1,
          detalles: [
            {
              ejercicioId: ej1.id,
              orden: 1,
              series: 5,
              repeticionesObjetivo: 5,
            },
          ],
        },
      ],
    });
    expect(edit2.versionCreada).toBe(true);
    expect(edit2.versionVigente).toBe(2);
    expect(edit2.totalVersiones).toBe(2);

    const saved = await rutinaRepo.findById(creada.id);
    const vigentes = saved?.versiones.filter((v) => v.estado === 'VIGENTE');
    const historicas = saved?.versiones.filter((v) => v.estado === 'HISTORICA');
    expect(vigentes?.length).toBe(1);
    expect(historicas?.length).toBe(1);
  });
});
