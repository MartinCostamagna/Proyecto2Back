import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { createInMemoryTestApp } from './helpers/in-memory-app';

describe('Evolución HTTP (Supertest in-process)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const ctx = await createInMemoryTestApp();
    app = ctx.app;
  });

  afterEach(async () => {
    await app.close();
  });

  it('US-22 / US-23 / RN-26..RN-29: calcula evolución, PRs y bloquea entrenador sin vínculo', async () => {
    const regDual = await request(app.getHttpServer())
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
    const sofiaId = (regDual.body as { id: string }).id;
    const sofiaToken = (
      (
        await request(app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'sofia@demo.com', password: 'password123' })
          .expect(200)
      ).body as { accessToken: string }
    ).accessToken;

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        nombre: 'Otro',
        apellido: 'Entrenador',
        fechaNacimiento: '1985-01-01',
        email: 'otro@demo.com',
        password: 'password123',
        roles: ['ENTRENADOR'],
      })
      .expect(201);
    const otroToken = (
      (
        await request(app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'otro@demo.com', password: 'password123' })
          .expect(200)
      ).body as { accessToken: string }
    ).accessToken;

    const ejId = (
      (
        await request(app.getHttpServer())
          .post('/api/ejercicios')
          .set('Authorization', `Bearer ${sofiaToken}`)
          .send({
            nombre: 'Peso muerto',
            grupoMuscular: 'Espalda',
            tipoRegistro: 'PESO_REPS',
          })
          .expect(201)
      ).body as { id: string }
    ).id;

    const rutId = (
      (
        await request(app.getHttpServer())
          .post('/api/rutinas')
          .set('Authorization', `Bearer ${sofiaToken}`)
          .send({
            nombre: 'Fuerza',
            dias: [
              {
                nombre: 'Día A',
                orden: 1,
                detalles: [
                  {
                    ejercicioId: ejId,
                    orden: 1,
                    series: 3,
                    repeticionesObjetivo: 5,
                  },
                ],
              },
            ],
          })
          .expect(201)
      ).body as { id: string }
    ).id;

    await request(app.getHttpServer())
      .post('/api/asignaciones')
      .set('Authorization', `Bearer ${sofiaToken}`)
      .send({ alumnoId: sofiaId, rutinaId: rutId, fechaInicio: '2026-12-01' })
      .expect(201);

    const diaId = (
      (
        await request(app.getHttpServer())
          .get('/api/asignaciones/activa')
          .set('Authorization', `Bearer ${sofiaToken}`)
          .expect(200)
      ).body as {
        activa: { rutina: { versionVigente: { dias: Array<{ id: string }> } } };
      }
    ).activa.rutina.versionVigente.dias[0].id;

    // 2 sesiones finalizadas con mejora de marca
    for (const peso of [80, 95]) {
      const sesId = (
        (
          await request(app.getHttpServer())
            .post('/api/sesiones/iniciar')
            .set('Authorization', `Bearer ${sofiaToken}`)
            .send({ diaRutinaId: diaId })
            .expect(201)
        ).body as { id: string }
      ).id;
      await request(app.getHttpServer())
        .post(`/api/sesiones/${sesId}/series`)
        .set('Authorization', `Bearer ${sofiaToken}`)
        .send({ ejercicioId: ejId, pesoKg: peso, repeticiones: 5 })
        .expect(201);
      await request(app.getHttpServer())
        .post(`/api/sesiones/${sesId}/finalizar`)
        .set('Authorization', `Bearer ${sofiaToken}`)
        .expect(200);
    }

    const listaEj = await request(app.getHttpServer())
      .get('/api/evolucion/ejercicios')
      .set('Authorization', `Bearer ${sofiaToken}`)
      .expect(200);
    expect((listaEj.body as Array<{ id: string }>)[0].id).toBe(ejId);

    const evol = await request(app.getHttpServer())
      .get(`/api/evolucion?ejercicioId=${ejId}`)
      .set('Authorization', `Bearer ${sofiaToken}`)
      .expect(200);
    const evolBody = evol.body as {
      resumen: { cargaMaximaHistoricaKg: number; totalRecords: number };
      puntos: Array<{ esRecordPersonal: boolean }>;
    };
    expect(evolBody.resumen.cargaMaximaHistoricaKg).toBe(95);
    expect(evolBody.resumen.totalRecords).toBe(1);
    expect(evolBody.puntos[1].esRecordPersonal).toBe(true);

    // Entrenador ajeno sin vínculo recibe 403 (RN-29)
    await request(app.getHttpServer())
      .get(`/api/evolucion?ejercicioId=${ejId}&alumnoId=${sofiaId}`)
      .set('Authorization', `Bearer ${otroToken}`)
      .expect(403);
  });
});
