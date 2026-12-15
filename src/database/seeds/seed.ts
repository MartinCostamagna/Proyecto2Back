import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { AppDataSource } from '../data-source';
import { UsuarioOrmEntity } from '../../modules/usuarios/infrastructure/usuario.orm-entity';
import { EjercicioOrmEntity } from '../../modules/ejercicios/infrastructure/ejercicio.orm-entity';
import {
  DetalleEjercicioOrmEntity,
  DiaRutinaOrmEntity,
  RutinaOrmEntity,
  VersionRutinaOrmEntity,
} from '../../modules/rutinas/infrastructure/rutina.orm-entities';
import { VinculoOrmEntity } from '../../modules/vinculos/infrastructure/vinculo.orm-entity';
import { AsignacionOrmEntity } from '../../modules/asignaciones/infrastructure/asignacion.orm-entity';
import {
  EjercicioPlanificadoOrmEntity,
  SerieRegistradaOrmEntity,
  SesionOrmEntity,
} from '../../modules/sesiones/infrastructure/sesion.orm-entities';

async function runSeed() {
  await AppDataSource.initialize();

  const existing = await AppDataSource.getRepository(UsuarioOrmEntity).count();
  if (existing > 0) {
    console.log('La base de datos ya contiene datos. Seed omitido.');
    await AppDataSource.destroy();
    return;
  }

  const passwordHash = await bcrypt.hash('demo1234', 10);

  const lauraId = randomUUID();
  const martinId = randomUUID();
  const sofiaId = randomUUID();

  await AppDataSource.getRepository(UsuarioOrmEntity).save([
    {
      id: lauraId,
      nombre: 'Laura',
      apellido: 'Benítez',
      fechaNacimiento: '1988-04-12',
      email: 'laura@demo.com',
      passwordHash,
      roles: ['ENTRENADOR'],
    },
    {
      id: martinId,
      nombre: 'Martín',
      apellido: 'Gómez',
      fechaNacimiento: '1996-09-03',
      email: 'martin@demo.com',
      passwordHash,
      roles: ['ALUMNO'],
    },
    {
      id: sofiaId,
      nombre: 'Sofía',
      apellido: 'Ruiz',
      fechaNacimiento: '1993-01-27',
      email: 'sofia@demo.com',
      passwordHash,
      roles: ['ENTRENADOR', 'ALUMNO'],
    },
  ]);

  const e1 = randomUUID();
  const e2 = randomUUID();
  const e3 = randomUUID();
  const e4 = randomUUID();
  const e5 = randomUUID();
  const e6 = randomUUID();

  await AppDataSource.getRepository(EjercicioOrmEntity).save([
    {
      id: e1,
      nombre: 'Press de banca',
      grupoMuscular: 'Pecho',
      descripcionTecnica: 'Barra a la altura del pecho, codos a 45°.',
      tipoRegistro: 'PESO_REPS',
      creadorId: lauraId,
      estado: 'ACTIVO',
    },
    {
      id: e2,
      nombre: 'Sentadilla',
      grupoMuscular: 'Piernas',
      descripcionTecnica: 'Barra alta, profundidad paralela.',
      tipoRegistro: 'PESO_REPS',
      creadorId: lauraId,
      estado: 'ACTIVO',
    },
    {
      id: e3,
      nombre: 'Peso muerto',
      grupoMuscular: 'Espalda',
      descripcionTecnica: 'Espalda neutra, barra pegada a las piernas.',
      tipoRegistro: 'PESO_REPS',
      creadorId: lauraId,
      estado: 'ACTIVO',
    },
    {
      id: e4,
      nombre: 'Remo con barra',
      grupoMuscular: 'Espalda',
      descripcionTecnica: 'Torso inclinado, tracción controlada.',
      tipoRegistro: 'PESO_REPS',
      creadorId: lauraId,
      estado: 'ACTIVO',
    },
    {
      id: e5,
      nombre: 'Plancha',
      grupoMuscular: 'Core',
      descripcionTecnica: 'Apoyo en antebrazos, abdomen firme.',
      tipoRegistro: 'TIEMPO',
      creadorId: lauraId,
      estado: 'ACTIVO',
    },
    {
      id: e6,
      nombre: 'Curl de bíceps',
      grupoMuscular: 'Brazos',
      descripcionTecnica: 'Barra recta, sin balanceo.',
      tipoRegistro: 'PESO_REPS',
      creadorId: sofiaId,
      estado: 'ACTIVO',
    },
  ]);

  const rutId = randomUUID();
  const verId = randomUUID();
  const diaAId = randomUUID();
  const diaBId = randomUUID();

  await AppDataSource.getRepository(RutinaOrmEntity).save({
    id: rutId,
    nombre: 'Fuerza base',
    creadorId: lauraId,
  });

  await AppDataSource.getRepository(VersionRutinaOrmEntity).save({
    id: verId,
    rutinaId: rutId,
    numeroVersion: 1,
    estado: 'VIGENTE',
    creadorId: lauraId,
  });

  await AppDataSource.getRepository(DiaRutinaOrmEntity).save([
    { id: diaAId, versionRutinaId: verId, nombre: 'Día A: Torso', orden: 1 },
    { id: diaBId, versionRutinaId: verId, nombre: 'Día B: Pierna', orden: 2 },
  ]);

  await AppDataSource.getRepository(DetalleEjercicioOrmEntity).save([
    {
      id: randomUUID(),
      diaRutinaId: diaAId,
      ejercicioId: e1,
      orden: 1,
      series: 4,
      repeticionesObjetivo: 8,
      rpe: '8.0',
      cargaSugerida: '60.00',
    },
    {
      id: randomUUID(),
      diaRutinaId: diaAId,
      ejercicioId: e4,
      orden: 2,
      series: 3,
      repeticionesObjetivo: 10,
      rpe: '8.0',
      cargaSugerida: '50.00',
    },
    {
      id: randomUUID(),
      diaRutinaId: diaBId,
      ejercicioId: e2,
      orden: 1,
      series: 4,
      repeticionesObjetivo: 6,
      rpe: '8.5',
      cargaSugerida: '80.00',
    },
    {
      id: randomUUID(),
      diaRutinaId: diaBId,
      ejercicioId: e5,
      orden: 2,
      series: 3,
      repeticionesObjetivo: 45,
      rpe: null,
      cargaSugerida: null,
    },
  ]);

  await AppDataSource.getRepository(VinculoOrmEntity).save([
    {
      id: randomUUID(),
      entrenadorId: lauraId,
      alumnoId: martinId,
      estado: 'ACTIVO',
      fechaInicio: '2026-11-01',
      fechaFin: null,
    },
    {
      id: randomUUID(),
      entrenadorId: lauraId,
      alumnoId: sofiaId,
      estado: 'PENDIENTE',
      fechaInicio: '2026-12-10',
      fechaFin: null,
    },
  ]);

  const asigId = randomUUID();
  await AppDataSource.getRepository(AsignacionOrmEntity).save({
    id: asigId,
    alumnoId: martinId,
    rutinaId: rutId,
    asignadorId: lauraId,
    fechaInicio: '2026-11-01',
    fechaFin: null,
    estado: 'ACTIVA',
  });

  const ses1 = randomUUID();
  const ses2 = randomUUID();
  const now = Date.now();
  await AppDataSource.getRepository(SesionOrmEntity).save([
    {
      id: ses1,
      alumnoId: martinId,
      asignacionId: asigId,
      rutinaId: rutId,
      versionRutinaId: verId,
      numeroVersion: 1,
      diaRutinaId: diaAId,
      diaNombre: 'Día A: Torso',
      fechaInicio: new Date(now - 7 * 86400000),
      fechaFin: new Date(now - 7 * 86400000 + 3600000),
      estado: 'FINALIZADA',
    },
    {
      id: ses2,
      alumnoId: martinId,
      asignacionId: asigId,
      rutinaId: rutId,
      versionRutinaId: verId,
      numeroVersion: 1,
      diaRutinaId: diaAId,
      diaNombre: 'Día A: Torso',
      fechaInicio: new Date(now - 3 * 86400000),
      fechaFin: new Date(now - 3 * 86400000 + 3600000),
      estado: 'FINALIZADA',
    },
  ]);

  await AppDataSource.getRepository(EjercicioPlanificadoOrmEntity).save([
    {
      id: randomUUID(),
      sesionId: ses1,
      ejercicioId: e1,
      orden: 1,
      seriesObjetivo: 4,
      repeticionesObjetivo: 8,
      rpe: '8.0',
      cargaSugerida: '60.00',
    },
    {
      id: randomUUID(),
      sesionId: ses2,
      ejercicioId: e1,
      orden: 1,
      seriesObjetivo: 4,
      repeticionesObjetivo: 8,
      rpe: '8.0',
      cargaSugerida: '60.00',
    },
  ]);

  await AppDataSource.getRepository(SerieRegistradaOrmEntity).save([
    {
      id: randomUUID(),
      sesionId: ses1,
      ejercicioId: e1,
      numeroSerie: 1,
      pesoKg: '60.00',
      repeticiones: 8,
    },
    {
      id: randomUUID(),
      sesionId: ses1,
      ejercicioId: e1,
      numeroSerie: 2,
      pesoKg: '60.00',
      repeticiones: 8,
    },
    {
      id: randomUUID(),
      sesionId: ses2,
      ejercicioId: e1,
      numeroSerie: 1,
      pesoKg: '65.00',
      repeticiones: 8,
    },
    {
      id: randomUUID(),
      sesionId: ses2,
      ejercicioId: e6,
      numeroSerie: 1,
      pesoKg: '15.00',
      repeticiones: 12,
    },
  ]);

  console.log(
    'Seed Mi Rutina completado (laura@demo.com / martin@demo.com / sofia@demo.com, pass: demo1234).',
  );
  await AppDataSource.destroy();
}

runSeed().catch((err) => {
  console.error('Error al ejecutar seed:', err);
  process.exit(1);
});
