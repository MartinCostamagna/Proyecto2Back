import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { createInMemoryTestApp } from './helpers/in-memory-app';

async function registerLogin(
  app: INestApplication<App>,
  email: string,
  roles: string[],
  nombre: string,
) {
  const reg = await request(app.getHttpServer())
    .post('/api/auth/register')
    .send({
      nombre,
      apellido: 'Demo',
      fechaNacimiento: '1993-01-01',
      email,
      password: 'password123',
      roles,
    })
    .expect(201);
  const login = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email, password: 'password123' })
    .expect(200);
  return {
    id: (reg.body as { id: string }).id,
    token: (login.body as { accessToken: string }).accessToken,
  };
}

describe('Rutinas, Vínculos y Asignaciones HTTP (Supertest in-process)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const ctx = await createInMemoryTestApp();
    app = ctx.app;
  });

  afterEach(async () => {
    await app.close();
  });

  it('Flujo completo de rutina, vínculo, asignación, versionado y finalización', async () => {
    const trainer = await registerLogin(
      app,
      'trainer@demo.com',
      ['ENTRENADOR'],
      'Laura',
    );
    const student = await registerLogin(
      app,
      'student@demo.com',
      ['ALUMNO'],
      'Martín',
    );

    const ejRes = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Authorization', `Bearer ${trainer.token}`)
      .send({
        nombre: 'Sentadilla trasera',
        grupoMuscular: 'Piernas',
        tipoRegistro: 'PESO_REPS',
      })
      .expect(201);
    const ejId = (ejRes.body as { id: string }).id;

    // Crear rutina
    const rutRes = await request(app.getHttpServer())
      .post('/api/rutinas')
      .set('Authorization', `Bearer ${trainer.token}`)
      .send({
        nombre: 'Fuerza Base',
        dias: [
          {
            nombre: 'Día A',
            orden: 1,
            detalles: [
              {
                ejercicioId: ejId,
                orden: 1,
                series: 3,
                repeticionesObjetivo: 8,
                rpe: 8,
                cargaSugerida: 60,
              },
            ],
          },
        ],
      })
      .expect(201);
    const rutinaId = (rutRes.body as { id: string }).id;

    // Asignar sin vínculo activo -> 403
    await request(app.getHttpServer())
      .post('/api/asignaciones')
      .set('Authorization', `Bearer ${trainer.token}`)
      .send({
        alumnoId: student.id,
        rutinaId,
        fechaInicio: '2026-12-01',
      })
      .expect(403);

    // Solicitar y aceptar vínculo
    const vincRes = await request(app.getHttpServer())
      .post('/api/vinculos')
      .set('Authorization', `Bearer ${trainer.token}`)
      .send({ alumnoEmail: 'student@demo.com' })
      .expect(201);
    const vinculoId = (vincRes.body as { id: string }).id;

    await request(app.getHttpServer())
      .patch(`/api/vinculos/${vinculoId}/aceptar`)
      .set('Authorization', `Bearer ${student.token}`)
      .expect(200);

    // Asignar rutina
    await request(app.getHttpServer())
      .post('/api/asignaciones')
      .set('Authorization', `Bearer ${trainer.token}`)
      .send({
        alumnoId: student.id,
        rutinaId,
        fechaInicio: '2026-12-01',
      })
      .expect(201);

    // Alumno consulta asignación activa
    const actRes = await request(app.getHttpServer())
      .get('/api/asignaciones/activa')
      .set('Authorization', `Bearer ${student.token}`)
      .expect(200);
    expect(
      (actRes.body as { activa: { rutina: { nombre: string } } | null }).activa
        ?.rutina.nombre,
    ).toBe('Fuerza Base');

    // Al editar una rutina ya asignada, crea versión 2 (RN-39)
    const editRes = await request(app.getHttpServer())
      .put(`/api/rutinas/${rutinaId}`)
      .set('Authorization', `Bearer ${trainer.token}`)
      .send({
        nombre: 'Fuerza Base v2',
        dias: [
          {
            nombre: 'Día A',
            orden: 1,
            detalles: [
              {
                ejercicioId: ejId,
                orden: 1,
                series: 4,
                repeticionesObjetivo: 6,
                rpe: 8,
                cargaSugerida: 70,
              },
            ],
          },
        ],
      })
      .expect(200);
    const editBody = editRes.body as {
      versionCreada: boolean;
      versionVigente: number;
    };
    expect(editBody.versionCreada).toBe(true);
    expect(editBody.versionVigente).toBe(2);

    // Historial de versiones del creador
    const versRes = await request(app.getHttpServer())
      .get(`/api/rutinas/${rutinaId}/versiones`)
      .set('Authorization', `Bearer ${trainer.token}`)
      .expect(200);
    expect((versRes.body as { versiones: unknown[] }).versiones).toHaveLength(
      2,
    );

    // Finalizar vínculo cancela la asignación activa (RN-31)
    await request(app.getHttpServer())
      .patch(`/api/vinculos/${vinculoId}/finalizar`)
      .set('Authorization', `Bearer ${student.token}`)
      .expect(200);

    const actAfter = await request(app.getHttpServer())
      .get('/api/asignaciones/activa')
      .set('Authorization', `Bearer ${student.token}`)
      .expect(200);
    expect((actAfter.body as { activa: null }).activa).toBeNull();
  });
});
