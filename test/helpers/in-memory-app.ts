import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types';
import { AppController } from '../../src/app.controller';
import { AppService } from '../../src/app.service';
import { DomainExceptionFilter } from '../../src/common/filters/domain-exception.filter';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { AsignarRutinaUseCase } from '../../src/modules/asignaciones/application/asignar-rutina.use-case';
import { ObtenerAsignacionActivaUseCase } from '../../src/modules/asignaciones/application/obtener-asignacion-activa.use-case';
import { Asignacion } from '../../src/modules/asignaciones/domain/asignacion.entity';
import {
  ASIGNACION_REPOSITORY,
  IAsignacionRepository,
} from '../../src/modules/asignaciones/domain/asignacion.repository';
import { AsignacionesController } from '../../src/modules/asignaciones/presentation/asignaciones.controller';
import { CerrarSesionUseCase } from '../../src/modules/auth/application/cerrar-sesion.use-case';
import { IniciarSesionUseCase } from '../../src/modules/auth/application/iniciar-sesion.use-case';
import { ObtenerPerfilUseCase } from '../../src/modules/auth/application/obtener-perfil.use-case';
import { RegistrarUsuarioUseCase } from '../../src/modules/auth/application/registrar-usuario.use-case';
import {
  IPasswordHasher,
  PASSWORD_HASHER,
} from '../../src/modules/auth/domain/password-hasher.port';
import {
  ITokenRevocationRepository,
  TOKEN_REVOCATION_REPOSITORY,
} from '../../src/modules/auth/domain/token-revocation.repository';
import { TOKEN_SERVICE } from '../../src/modules/auth/domain/token-service.port';
import { JwtTokenService } from '../../src/modules/auth/infrastructure/jwt-token.service';
import { JwtStrategy } from '../../src/modules/auth/infrastructure/jwt.strategy';
import { AuthController } from '../../src/modules/auth/presentation/auth.controller';
import { CrearEjercicioUseCase } from '../../src/modules/ejercicios/application/crear-ejercicio.use-case';
import { DarDeBajaEjercicioUseCase } from '../../src/modules/ejercicios/application/dar-de-baja-ejercicio.use-case';
import { EditarEjercicioUseCase } from '../../src/modules/ejercicios/application/editar-ejercicio.use-case';
import { ListarEjerciciosUseCase } from '../../src/modules/ejercicios/application/listar-ejercicios.use-case';
import { Ejercicio } from '../../src/modules/ejercicios/domain/ejercicio.entity';
import {
  EJERCICIO_REPOSITORY,
  EjercicioFiltro,
  IEjercicioRepository,
} from '../../src/modules/ejercicios/domain/ejercicio.repository';
import { EjerciciosController } from '../../src/modules/ejercicios/presentation/ejercicios.controller';
import { ConsultarEvolucionUseCase } from '../../src/modules/evolucion/application/consultar-evolucion.use-case';
import { ListarEjerciciosEvolucionUseCase } from '../../src/modules/evolucion/application/listar-ejercicios-evolucion.use-case';
import { CalculadorEvolucionService } from '../../src/modules/evolucion/domain/calculador-evolucion.service';
import { EpleyFormula1RM } from '../../src/modules/evolucion/domain/epley-formula-1rm';
import { FORMULA_1RM } from '../../src/modules/evolucion/domain/formula-1rm.interface';
import { EvolucionController } from '../../src/modules/evolucion/presentation/evolucion.controller';
import { ConsultarHistorialVersionesUseCase } from '../../src/modules/rutinas/application/consultar-historial-versiones.use-case';
import { CrearRutinaUseCase } from '../../src/modules/rutinas/application/crear-rutina.use-case';
import { EditarRutinaUseCase } from '../../src/modules/rutinas/application/editar-rutina.use-case';
import { ListarMisRutinasUseCase } from '../../src/modules/rutinas/application/listar-mis-rutinas.use-case';
import { ObtenerRutinaUseCase } from '../../src/modules/rutinas/application/obtener-rutina.use-case';
import { Rutina } from '../../src/modules/rutinas/domain/rutina.entity';
import {
  IRutinaRepository,
  RUTINA_REPOSITORY,
} from '../../src/modules/rutinas/domain/rutina.repository';
import { RutinasController } from '../../src/modules/rutinas/presentation/rutinas.controller';
import { ConsultarDetalleSesionUseCase } from '../../src/modules/sesiones/application/consultar-detalle-sesion.use-case';
import { ConsultarHistorialSesionesUseCase } from '../../src/modules/sesiones/application/consultar-historial-sesiones.use-case';
import { EditarSerieUseCase } from '../../src/modules/sesiones/application/editar-serie.use-case';
import { EliminarSerieUseCase } from '../../src/modules/sesiones/application/eliminar-serie.use-case';
import { FinalizarSesionUseCase } from '../../src/modules/sesiones/application/finalizar-sesion.use-case';
import { IniciarSesionEntrenamientoUseCase } from '../../src/modules/sesiones/application/iniciar-sesion-entrenamiento.use-case';
import { ObtenerSesionEnCursoUseCase } from '../../src/modules/sesiones/application/obtener-sesion-en-curso.use-case';
import { RegistrarSerieUseCase } from '../../src/modules/sesiones/application/registrar-serie.use-case';
import { SesionEntrenamiento } from '../../src/modules/sesiones/domain/sesion.entity';
import {
  ISesionRepository,
  SESION_REPOSITORY,
} from '../../src/modules/sesiones/domain/sesion.repository';
import { SesionesController } from '../../src/modules/sesiones/presentation/sesiones.controller';
import { Usuario } from '../../src/modules/usuarios/domain/usuario.entity';
import {
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../src/modules/usuarios/domain/usuario.repository';
import { AceptarVinculoUseCase } from '../../src/modules/vinculos/application/aceptar-vinculo.use-case';
import { FinalizarVinculoUseCase } from '../../src/modules/vinculos/application/finalizar-vinculo.use-case';
import { ListarVinculosUseCase } from '../../src/modules/vinculos/application/listar-vinculos.use-case';
import { SolicitarVinculoUseCase } from '../../src/modules/vinculos/application/solicitar-vinculo.use-case';
import { Vinculo } from '../../src/modules/vinculos/domain/vinculo.entity';
import {
  IVinculoRepository,
  VINCULO_REPOSITORY,
} from '../../src/modules/vinculos/domain/vinculo.repository';
import { VinculosController } from '../../src/modules/vinculos/presentation/vinculos.controller';

export interface InMemoryStore {
  usuarios: Map<string, Usuario>;
  revokedTokens: Set<string>;
  ejercicios: Map<string, Ejercicio>;
  rutinas: Map<string, Rutina>;
  vinculos: Map<string, Vinculo>;
  asignaciones: Map<string, Asignacion>;
  sesiones: Map<string, SesionEntrenamiento>;
}

class FastTestPasswordHasher implements IPasswordHasher {
  hash(plain: string): Promise<string> {
    return Promise.resolve(`fast-hash:${plain}`);
  }
  compare(plain: string, hashed: string): Promise<boolean> {
    return Promise.resolve(hashed === `fast-hash:${plain}`);
  }
}

export async function createInMemoryTestApp(): Promise<{
  app: INestApplication<App>;
  store: InMemoryStore;
}> {
  const store: InMemoryStore = {
    usuarios: new Map(),
    revokedTokens: new Set(),
    ejercicios: new Map(),
    rutinas: new Map(),
    vinculos: new Map(),
    asignaciones: new Map(),
    sesiones: new Map(),
  };

  const usuarioRepo: IUsuarioRepository = {
    findById: (id) => Promise.resolve(store.usuarios.get(id) ?? null),
    findByIds: (ids) =>
      Promise.resolve(
        ids
          .map((id) => store.usuarios.get(id))
          .filter((u): u is Usuario => !!u),
      ),
    findByEmail: (email) => {
      const norm = email.trim().toLowerCase();
      for (const u of store.usuarios.values()) {
        if (u.email === norm) return Promise.resolve(u);
      }
      return Promise.resolve(null);
    },
    save: (usuario) => {
      store.usuarios.set(usuario.id, usuario);
      return Promise.resolve(usuario);
    },
  };

  const revocationRepo: ITokenRevocationRepository = {
    revoke: (jti) => {
      store.revokedTokens.add(jti);
      return Promise.resolve();
    },
    isRevoked: (jti) => Promise.resolve(store.revokedTokens.has(jti)),
  };

  const computeUsedExerciseIds = (): Set<string> => {
    const used = new Set<string>();
    for (const r of store.rutinas.values()) {
      for (const id of r.obtenerTodosEjercicioIds()) used.add(id);
    }
    for (const s of store.sesiones.values()) {
      for (const p of s.planificados) used.add(p.ejercicioId);
      for (const ser of s.series) used.add(ser.ejercicioId);
    }
    return used;
  };

  const ejercicioRepo: IEjercicioRepository = {
    findAll: (filtro?: EjercicioFiltro) => {
      const res = Array.from(store.ejercicios.values()).filter((e) => {
        if (!filtro?.incluirDadosDeBaja && !e.estaActivo()) return false;
        if (
          filtro?.grupoMuscular &&
          e.grupoMuscular.toLowerCase() !== filtro.grupoMuscular.toLowerCase()
        ) {
          return false;
        }
        if (
          filtro?.q &&
          !e.nombre.toLowerCase().includes(filtro.q.toLowerCase())
        ) {
          return false;
        }
        return true;
      });
      return Promise.resolve(res);
    },
    findById: (id) => Promise.resolve(store.ejercicios.get(id) ?? null),
    findByIds: (ids) =>
      Promise.resolve(
        ids
          .map((id) => store.ejercicios.get(id))
          .filter((e): e is Ejercicio => !!e),
      ),
    findByNombreIgnoreCase: (nombre) => {
      const norm = nombre.trim().toLowerCase();
      for (const e of store.ejercicios.values()) {
        if (e.nombre.toLowerCase() === norm) return Promise.resolve(e);
      }
      return Promise.resolve(null);
    },
    isUsed: (id) => Promise.resolve(computeUsedExerciseIds().has(id)),
    usedIds: (ids) => {
      const used = computeUsedExerciseIds();
      return Promise.resolve(new Set(ids.filter((id) => used.has(id))));
    },
    save: (e) => {
      store.ejercicios.set(e.id, e);
      return Promise.resolve(e);
    },
  };

  const rutinaRepo: IRutinaRepository = {
    findById: (id) => Promise.resolve(store.rutinas.get(id) ?? null),
    findByCreador: (creadorId) =>
      Promise.resolve(
        Array.from(store.rutinas.values()).filter(
          (r) => r.creadorId === creadorId,
        ),
      ),
    save: (r) => {
      store.rutinas.set(r.id, r);
      return Promise.resolve(r);
    },
    hasAnyAssignment: (rutinaId) =>
      Promise.resolve(
        Array.from(store.asignaciones.values()).some(
          (a) => a.rutinaId === rutinaId,
        ),
      ),
    countActiveAssignments: (rutinaIds) => {
      const counts = new Map<string, number>();
      for (const id of rutinaIds) {
        const c = Array.from(store.asignaciones.values()).filter(
          (a) => a.rutinaId === id && a.estado === 'ACTIVA',
        ).length;
        counts.set(id, c);
      }
      return Promise.resolve(counts);
    },
    hasStudentExecutedRoutine: (rutinaId, alumnoId) =>
      Promise.resolve(
        Array.from(store.sesiones.values()).some(
          (s) => s.rutinaId === rutinaId && s.alumnoId === alumnoId,
        ),
      ),
  };

  const vinculoRepo: IVinculoRepository = {
    findById: (id) => Promise.resolve(store.vinculos.get(id) ?? null),
    findPendingOrActive: (entrenadorId, alumnoId) => {
      for (const v of store.vinculos.values()) {
        if (
          v.entrenadorId === entrenadorId &&
          v.alumnoId === alumnoId &&
          v.estado !== 'FINALIZADO'
        ) {
          return Promise.resolve(v);
        }
      }
      return Promise.resolve(null);
    },
    hasActiveLink: (entrenadorId, alumnoId) => {
      for (const v of store.vinculos.values()) {
        if (
          v.entrenadorId === entrenadorId &&
          v.alumnoId === alumnoId &&
          v.estado === 'ACTIVO'
        ) {
          return Promise.resolve(true);
        }
      }
      return Promise.resolve(false);
    },
    findByEntrenador: (entrenadorId) =>
      Promise.resolve(
        Array.from(store.vinculos.values()).filter(
          (v) => v.entrenadorId === entrenadorId,
        ),
      ),
    findByAlumno: (alumnoId) =>
      Promise.resolve(
        Array.from(store.vinculos.values()).filter(
          (v) => v.alumnoId === alumnoId,
        ),
      ),
    save: (v) => {
      store.vinculos.set(v.id, v);
      return Promise.resolve(v);
    },
  };

  const asignacionRepo: IAsignacionRepository = {
    findById: (id) => Promise.resolve(store.asignaciones.get(id) ?? null),
    findActiveByAlumno: (alumnoId) => {
      for (const a of store.asignaciones.values()) {
        if (a.alumnoId === alumnoId && a.estado === 'ACTIVA') {
          return Promise.resolve(a);
        }
      }
      return Promise.resolve(null);
    },
    save: (a) => {
      store.asignaciones.set(a.id, a);
      return Promise.resolve(a);
    },
    saveReplacingActive: (nueva, anterior) => {
      if (anterior) {
        store.asignaciones.set(anterior.id, anterior);
      }
      store.asignaciones.set(nueva.id, nueva);
      return Promise.resolve(nueva);
    },
    finalizeActiveByAlumnoAndAsignador: (alumnoId, asignadorId, fechaFin) => {
      for (const a of store.asignaciones.values()) {
        if (
          a.alumnoId === alumnoId &&
          a.asignadorId === asignadorId &&
          a.estado === 'ACTIVA'
        ) {
          a.finalizar(fechaFin);
        }
      }
      return Promise.resolve();
    },
  };

  const sesionRepo: ISesionRepository = {
    findById: (id) => Promise.resolve(store.sesiones.get(id) ?? null),
    findInProgressByAlumno: (alumnoId) => {
      for (const s of store.sesiones.values()) {
        if (s.alumnoId === alumnoId && s.estaEnCurso()) {
          return Promise.resolve(s);
        }
      }
      return Promise.resolve(null);
    },
    findByAlumno: (alumnoId) =>
      Promise.resolve(
        Array.from(store.sesiones.values())
          .filter((s) => s.alumnoId === alumnoId)
          .sort((a, b) => b.fechaInicio.getTime() - a.fechaInicio.getTime()),
      ),
    findFinishedByAlumno: (alumnoId) =>
      Promise.resolve(
        Array.from(store.sesiones.values())
          .filter((s) => s.alumnoId === alumnoId && s.estaFinalizada())
          .sort((a, b) => a.fechaInicio.getTime() - b.fechaInicio.getTime()),
      ),
    save: (s) => {
      store.sesiones.set(s.id, s);
      return Promise.resolve(s);
    },
  };

  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        load: [() => ({ JWT_SECRET: 'test-secret' })],
      }),
      PassportModule.register({ defaultStrategy: 'jwt' }),
      JwtModule.register({
        secret: 'test-secret',
        signOptions: { expiresIn: '1h' },
      }),
    ],
    controllers: [
      AppController,
      AuthController,
      EjerciciosController,
      RutinasController,
      VinculosController,
      AsignacionesController,
      SesionesController,
      EvolucionController,
    ],
    providers: [
      AppService,
      RolesGuard,
      JwtStrategy,
      { provide: USUARIO_REPOSITORY, useValue: usuarioRepo },
      { provide: PASSWORD_HASHER, useClass: FastTestPasswordHasher },
      { provide: TOKEN_SERVICE, useClass: JwtTokenService },
      { provide: TOKEN_REVOCATION_REPOSITORY, useValue: revocationRepo },
      { provide: EJERCICIO_REPOSITORY, useValue: ejercicioRepo },
      { provide: RUTINA_REPOSITORY, useValue: rutinaRepo },
      { provide: VINCULO_REPOSITORY, useValue: vinculoRepo },
      { provide: ASIGNACION_REPOSITORY, useValue: asignacionRepo },
      { provide: SESION_REPOSITORY, useValue: sesionRepo },
      { provide: FORMULA_1RM, useClass: EpleyFormula1RM },
      RegistrarUsuarioUseCase,
      IniciarSesionUseCase,
      CerrarSesionUseCase,
      ObtenerPerfilUseCase,
      CrearEjercicioUseCase,
      ListarEjerciciosUseCase,
      EditarEjercicioUseCase,
      DarDeBajaEjercicioUseCase,
      CrearRutinaUseCase,
      EditarRutinaUseCase,
      ListarMisRutinasUseCase,
      ObtenerRutinaUseCase,
      ConsultarHistorialVersionesUseCase,
      SolicitarVinculoUseCase,
      AceptarVinculoUseCase,
      FinalizarVinculoUseCase,
      ListarVinculosUseCase,
      AsignarRutinaUseCase,
      ObtenerAsignacionActivaUseCase,
      IniciarSesionEntrenamientoUseCase,
      ObtenerSesionEnCursoUseCase,
      RegistrarSerieUseCase,
      EditarSerieUseCase,
      EliminarSerieUseCase,
      FinalizarSesionUseCase,
      ConsultarHistorialSesionesUseCase,
      ConsultarDetalleSesionUseCase,
      ListarEjerciciosEvolucionUseCase,
      ConsultarEvolucionUseCase,
      CalculadorEvolucionService,
    ],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new DomainExceptionFilter());
  await app.init();

  return { app, store };
}
