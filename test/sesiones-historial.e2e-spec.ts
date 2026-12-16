import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { createInMemoryTestApp } from './helpers/in-memory-app';

async function setupDualTraining(app: INestApplication<App>) {
  const reg = await request(app.getHttpServer())
    .post('/api/auth/register')
    .send({
      nombre: 'Sofía',
      apellido: 'Ruiz',
      fechaNacimiento: '1993-01-01',
      email: 'sofia@demo.com',
      password: 'password123',
      roles: ['ENTRENADOR', 'ALUMNO'],
    })
    .expect(201);
  const login = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: 'sofia@demo.com', password: 'password123' })
    .expect(200);
  const token = (login.body as { accessToken: string }).accessToken;
  const userId = (reg.body as { id: string }).id;

  const ejPlan = await request(app.getHttpServer())
    .post('/api/ejercicios')
    .set('Authorization', `Bearer ${token}`)
    .send({
      nombre: 'Dominadas',
      grupoMuscular: 'Espalda',
      tipoRegistro: 'PESO_REPS',
    })
    .expect(201);
  const ejExtra = await request(app.getHttpServer())
    .post('/api/ejercicios')
    .set('Authorization', `Bearer ${token}`)
    .send({
      nombre: 'Curl de bíceps',
      grupoMuscular: 'Brazos',
      tipoRegistro: 'PESO_REPS',
    })
    .expect(201);

  const ejPlanId = (ejPlan.body as { id: string }).id;
  const ejExtraId = (ejExtra.body as { id: string }).id;

  const rutina = await request(app.getHttpServer())
    .post('/api/rutinas')
    .set('Authorization', `Bearer ${token}`)
    .send({
      nombre: 'Autogestión',
      dias: [
        {
          nombre: 'Día 1',
          orden: 1,
          detalles: [
            {
              ejercicioId: ejPlanId,
              orden: 1,
              series: 3,
              repeticionesObjetivo: 10,
            },
          ],
        },
      ],
    })
    .expect(201);
  const rutinaId = (rutina.body as { id: string }).id;

  await request(app.getHttpServer())
    .post('/api/asignaciones')
    .set('Authorization', `Bearer ${token}`)
    .send({
      alumnoId: userId,
      rutinaId,
      fechaInicio: '2026-12-01',
    })
    .expect(201);

  const activa = await request(app.getHttpServer())
    .get('/api/asignaciones/activa')
    .set('Authorization', `Bearer ${token}`)
    .expect(200);
  const diaId = (
    activa.body as {
      activa: { rutina: { versionVigente: { dias: Array<{ id: string }> } } };
    }
  ).activa.rutina.versionVigente.dias[0].id;

  return { token, diaId, ejPlanId, ejExtraId };
}

describe('Sesiones e Historial HTTP (Supertest in-process)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const ctx = await createInMemoryTestApp();
    app = ctx.app;
  });

  afterEach(async () => {
    await app.close();
  });

  it('US-15..US-21: iniciar sesión, registrar/editar/eliminar series, ejercicio no previsto, finalizar y detalle', async () => {
    const { token, diaId, ejPlanId, ejExtraId } = await setupDualTraining(app);

    const sesionRes = await request(app.getHttpServer())
      .post('/api/sesiones/iniciar')
      .set('Authorization', `Bearer ${token}`)
      .send({ diaRutinaId: diaId })
      .expect(201);
    const sesionId = (sesionRes.body as { id: string }).id;

    // Segunda sesión simultánea -> 409 (RN-19)
    await request(app.getHttpServer())
      .post('/api/sesiones/iniciar')
      .set('Authorization', `Bearer ${token}`)
      .send({ diaRutinaId: diaId })
      .expect(409);

    // Registrar 2 series en planificado y 1 no previsto
    const s1 = await request(app.getHttpServer())
      .post(`/api/sesiones/${sesionId}/series`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ejercicioId: ejPlanId, pesoKg: 0, repeticiones: 10 })
      .expect(201);
    const s1Id = (s1.body as { id: string }).id;

    await request(app.getHttpServer())
      .post(`/api/sesiones/${sesionId}/series`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ejercicioId: ejPlanId, pesoKg: 10, repeticiones: 8 })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/sesiones/${sesionId}/series`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ejercicioId: ejExtraId, pesoKg: 14, repeticiones: 12 })
      .expect(201);

    // Editar y eliminar serie
    await request(app.getHttpServer())
      .patch(`/api/sesiones/${sesionId}/series/${s1Id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ pesoKg: 5, repeticiones: 10 })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/sesiones/${sesionId}/series/${s1Id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    // Finalizar sesión
    await request(app.getHttpServer())
      .post(`/api/sesiones/${sesionId}/finalizar`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    // No se puede modificar tras finalizar -> 409
    await request(app.getHttpServer())
      .post(`/api/sesiones/${sesionId}/series`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ejercicioId: ejPlanId, pesoKg: 10, repeticiones: 8 })
      .expect(409);

    const historial = await request(app.getHttpServer())
      .get('/api/sesiones/historial')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(historial.body as unknown[]).toHaveLength(1);

    const detalle = await request(app.getHttpServer())
      .get(`/api/sesiones/${sesionId}/detalle`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    const detBody = detalle.body as {
      estado: string;
      comparacion: Array<{ esNoPrevisto: boolean }>;
    };
    expect(detBody.estado).toBe('FINALIZADA');
    expect(detBody.comparacion.some((e) => e.esNoPrevisto)).toBe(true);
  });
});
