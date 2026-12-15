import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { createInMemoryTestApp } from './helpers/in-memory-app';

async function registerAndLogin(
  app: INestApplication<App>,
  data: { email: string; roles: string[]; nombre: string },
): Promise<string> {
  await request(app.getHttpServer())
    .post('/api/auth/register')
    .send({
      nombre: data.nombre,
      apellido: 'Test',
      fechaNacimiento: '1992-01-01',
      email: data.email,
      password: 'password123',
      roles: data.roles,
    })
    .expect(201);
  const res = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: data.email, password: 'password123' })
    .expect(200);
  return (res.body as { accessToken: string }).accessToken;
}

describe('Ejercicios HTTP (Supertest in-process)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const ctx = await createInMemoryTestApp();
    app = ctx.app;
  });

  afterEach(async () => {
    await app.close();
  });

  it('US-02..US-05 / RN-01..RN-04: CRUD, roles, duplicados, filtros y baja lógica', async () => {
    const trainerToken = await registerAndLogin(app, {
      email: 't@demo.com',
      roles: ['ENTRENADOR'],
      nombre: 'Laura',
    });
    const studentToken = await registerAndLogin(app, {
      email: 'a@demo.com',
      roles: ['ALUMNO'],
      nombre: 'Martín',
    });

    // Alumno no puede crear ejercicio -> 403
    await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        nombre: 'Press de banca',
        grupoMuscular: 'Pecho',
        tipoRegistro: 'PESO_REPS',
      })
      .expect(403);

    const created = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        nombre: 'Press de banca',
        grupoMuscular: 'Pecho',
        descripcionTecnica: 'Bajada controlada al esternón',
        tipoRegistro: 'PESO_REPS',
      })
      .expect(201);
    const ejId = (created.body as { id: string }).id;

    // Nombre duplicado -> 409
    await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        nombre: 'press de banca',
        grupoMuscular: 'Pecho',
        tipoRegistro: 'PESO_REPS',
      })
      .expect(409);

    // Alumno sí puede listar
    const listado = await request(app.getHttpServer())
      .get('/api/ejercicios?q=press')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(listado.body as Array<{ id: string }>).toHaveLength(1);

    // UUID inválido -> 400
    await request(app.getHttpServer())
      .patch('/api/ejercicios/no-uuid')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ nombre: 'Otro' })
      .expect(400);

    // Baja lógica
    await request(app.getHttpServer())
      .patch(`/api/ejercicios/${ejId}/baja`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .expect(200);

    const activos = await request(app.getHttpServer())
      .get('/api/ejercicios')
      .set('Authorization', `Bearer ${trainerToken}`)
      .expect(200);
    expect(activos.body as unknown[]).toHaveLength(0);

    const conBaja = await request(app.getHttpServer())
      .get('/api/ejercicios?incluirDadosDeBaja=true')
      .set('Authorization', `Bearer ${trainerToken}`)
      .expect(200);
    expect((conBaja.body as Array<{ estado: string }>)[0].estado).toBe(
      'DADO_DE_BAJA',
    );
  });
});
