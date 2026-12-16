import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { createInMemoryTestApp } from './helpers/in-memory-app';

interface AuthResponse {
  accessToken: string;
  usuario: {
    id: string;
    email: string;
    roles: string[];
  };
}

describe('Health & Auth (Supertest in-process)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const ctx = await createInMemoryTestApp();
    app = ctx.app;
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/health responde ok y servicio Mi Rutina API', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);
    const body = res.body as { status: string; app: string };
    expect(body.status).toBe('ok');
    expect(body.app).toBe('Mi Rutina');
  });

  it('US-01 / US-24 / US-25: registro, validación DTO, login, /me y logout con revocación JWT', async () => {
    // DTO inválido (whitelist / MinLength / roles vacío)
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        nombre: 'A',
        apellido: 'B',
        fechaNacimiento: '1990-01-01',
        email: 'mal',
        password: '123',
        roles: [],
        extra: 'no-permitido',
      })
      .expect(400);

    const reg = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        nombre: 'Laura',
        apellido: 'Benítez',
        fechaNacimiento: '1990-05-10',
        email: 'laura@demo.com',
        password: 'password123',
        roles: ['ENTRENADOR', 'ALUMNO'],
      })
      .expect(201);
    expect((reg.body as { email: string }).email).toBe('laura@demo.com');

    // Duplicado devuelve 409
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        nombre: 'Laura',
        apellido: 'Otra',
        fechaNacimiento: '1990-05-10',
        email: 'laura@demo.com',
        password: 'password123',
        roles: ['ENTRENADOR'],
      })
      .expect(409);

    // Credenciales erróneas devuelven 401
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'laura@demo.com', password: 'wrong' })
      .expect(401);

    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'laura@demo.com', password: 'password123' })
      .expect(200);
    const auth = login.body as AuthResponse;
    expect(auth.accessToken).toBeTruthy();

    // /me sin token -> 401
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);

    // /me con token -> 200
    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .expect(200);
    expect((me.body as { email: string }).email).toBe('laura@demo.com');

    // Logout revoca token (US-25)
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .expect(401);
  });
});
