import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  DomainConflictError,
  DomainNotFoundError,
  DomainRuleViolationError,
  DomainUnauthorizedError,
} from '../../common/domain/domain-error';
import { CerrarSesionUseCase } from './application/cerrar-sesion.use-case';
import { IniciarSesionUseCase } from './application/iniciar-sesion.use-case';
import { ObtenerPerfilUseCase } from './application/obtener-perfil.use-case';
import { RegistrarUsuarioUseCase } from './application/registrar-usuario.use-case';
import { BcryptPasswordHasher } from './infrastructure/bcrypt-password-hasher';
import { JwtTokenService } from './infrastructure/jwt-token.service';
import { JwtStrategy } from './infrastructure/jwt.strategy';
import { IPasswordHasher } from './domain/password-hasher.port';
import { ITokenRevocationRepository } from './domain/token-revocation.repository';
import { ITokenService } from './domain/token-service.port';
import { Usuario } from '../usuarios/domain/usuario.entity';
import { IUsuarioRepository } from '../usuarios/domain/usuario.repository';

class InMemoryUsuarioRepo implements IUsuarioRepository {
  items = new Map<string, Usuario>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByIds(ids: string[]) {
    return ids.map((id) => this.items.get(id)).filter((u): u is Usuario => !!u);
  }
  async findByEmail(email: string) {
    const norm = email.trim().toLowerCase();
    for (const u of this.items.values()) {
      if (u.email === norm) return u;
    }
    return null;
  }
  async save(usuario: Usuario) {
    this.items.set(usuario.id, usuario);
    return usuario;
  }
}

class FakeHasher implements IPasswordHasher {
  async hash(plain: string) {
    return `hashed:${plain}`;
  }
  async compare(plain: string, hashed: string) {
    return hashed === `hashed:${plain}`;
  }
}

class FakeTokenService implements ITokenService {
  async sign(payload: { sub: string; email: string; roles: string[] }) {
    return `jwt:${payload.sub}:${payload.roles.join(',')}`;
  }
}

class InMemoryRevocationRepo implements ITokenRevocationRepository {
  revoked = new Set<string>();
  async revoke(jti: string) {
    this.revoked.add(jti);
  }
  async isRevoked(jti: string) {
    return this.revoked.has(jti);
  }
}

describe('Auth & Usuarios (US-01, US-24, US-25, RN-47..RN-52)', () => {
  let usuarioRepo: InMemoryUsuarioRepo;
  let registrar: RegistrarUsuarioUseCase;
  let login: IniciarSesionUseCase;
  let logout: CerrarSesionUseCase;
  let revocationRepo: InMemoryRevocationRepo;

  beforeEach(() => {
    usuarioRepo = new InMemoryUsuarioRepo();
    const hasher = new FakeHasher();
    const tokenService = new FakeTokenService();
    revocationRepo = new InMemoryRevocationRepo();
    registrar = new RegistrarUsuarioUseCase(usuarioRepo, hasher);
    login = new IniciarSesionUseCase(usuarioRepo, hasher, tokenService);
    logout = new CerrarSesionUseCase(revocationRepo);
  });

  it('US-01: registra usuario válido sin exponer passwordHash (RN-47, RN-50)', async () => {
    const user = await registrar.execute({
      nombre: 'Laura',
      apellido: 'Benítez',
      fechaNacimiento: '1990-05-10',
      email: 'LAURA@demo.com',
      password: 'password123',
      roles: ['ENTRENADOR', 'ALUMNO'],
    });

    expect(user.email).toBe('laura@demo.com');
    expect(user.roles).toEqual(['ENTRENADOR', 'ALUMNO']);
    expect(
      (user as unknown as Record<string, unknown>).passwordHash,
    ).toBeUndefined();
  });

  it('RN-48: rechaza correo duplicado o inválido', async () => {
    await registrar.execute({
      nombre: 'Laura',
      apellido: 'Benítez',
      fechaNacimiento: '1990-05-10',
      email: 'laura@demo.com',
      password: 'password123',
      roles: ['ENTRENADOR'],
    });

    const p1 = registrar.execute({
      nombre: 'Otra',
      apellido: 'Persona',
      fechaNacimiento: '1995-01-01',
      email: 'laura@demo.com',
      password: 'password123',
      roles: ['ALUMNO'],
    });
    await expect(p1).rejects.toThrow(DomainConflictError);

    const p2 = registrar.execute({
      nombre: 'Otra',
      apellido: 'Persona',
      fechaNacimiento: '1995-01-01',
      email: 'correo-invalido',
      password: 'password123',
      roles: ['ALUMNO'],
    });
    await expect(p2).rejects.toThrow(DomainRuleViolationError);
  });

  it('RN-49 y RN-47: rechaza fecha futura o ausencia de roles', async () => {
    await expect(
      registrar.execute({
        nombre: 'Juan',
        apellido: 'Pérez',
        fechaNacimiento: '2099-01-01',
        email: 'juan@demo.com',
        password: 'password123',
        roles: ['ALUMNO'],
      }),
    ).rejects.toThrow(DomainRuleViolationError);

    await expect(
      registrar.execute({
        nombre: 'Juan',
        apellido: 'Pérez',
        fechaNacimiento: '1995-01-01',
        email: 'juan@demo.com',
        password: 'password123',
        roles: [],
      }),
    ).rejects.toThrow(DomainRuleViolationError);
  });

  it('US-24 / RN-51: login exitoso y rechazo genérico ante credenciales erróneas', async () => {
    await registrar.execute({
      nombre: 'Martín',
      apellido: 'Gómez',
      fechaNacimiento: '1996-09-03',
      email: 'martin@demo.com',
      password: 'demo1234',
      roles: ['ALUMNO'],
    });

    const ok = await login.execute({
      email: 'martin@demo.com',
      password: 'demo1234',
    });
    expect(ok.accessToken).toContain('jwt:');

    let errWrongEmail = '';
    let errWrongPass = '';
    try {
      await login.execute({ email: 'noexiste@demo.com', password: 'demo1234' });
    } catch (e) {
      expect(e).toBeInstanceOf(DomainUnauthorizedError);
      errWrongEmail = (e as Error).message;
    }
    try {
      await login.execute({ email: 'martin@demo.com', password: 'otra' });
    } catch (e) {
      expect(e).toBeInstanceOf(DomainUnauthorizedError);
      errWrongPass = (e as Error).message;
    }
    expect(errWrongEmail).toBe(errWrongPass);
  });

  it('US-25: cerrar sesión revoca el jti del token sin borrar datos', async () => {
    await logout.execute({
      id: 'u1',
      email: 'martin@demo.com',
      roles: ['ALUMNO'],
      jti: 'token-jti-1',
    });
    expect(await revocationRepo.isRevoked('token-jti-1')).toBe(true);
  });

  it('ObtenerPerfilUseCase retorna perfil público y lanza NotFound si no existe', async () => {
    const obtenerPerfil = new ObtenerPerfilUseCase(usuarioRepo);
    const created = await registrar.execute({
      nombre: 'Diego',
      apellido: 'Ponce',
      fechaNacimiento: '1994-03-20',
      email: 'diego@demo.com',
      password: 'password123',
      roles: ['ALUMNO'],
    });

    const perfil = await obtenerPerfil.execute(created.id);
    expect(perfil.email).toBe('diego@demo.com');
    expect(perfil.nombre).toBe('Diego');
    expect(perfil.apellido).toBe('Ponce');

    await expect(obtenerPerfil.execute('inexistente')).rejects.toThrow(
      DomainNotFoundError,
    );
  });

  it('JwtStrategy valida tokens vigentes y rechaza tokens inválidos o revocados', async () => {
    const config = new ConfigService({ JWT_SECRET: 'test-secret' });
    const strategy = new JwtStrategy(config, revocationRepo);

    const valid = await strategy.validate({
      sub: 'u1',
      email: 'laura@demo.com',
      roles: ['ENTRENADOR'],
      jti: 'jti-ok',
    });
    expect(valid.id).toBe('u1');

    await expect(
      strategy.validate({
        sub: '',
        email: 'x@demo.com',
        roles: ['ALUMNO'],
        jti: '',
      }),
    ).rejects.toThrow(DomainUnauthorizedError);

    await revocationRepo.revoke('jti-ok');
    await expect(
      strategy.validate({
        sub: 'u1',
        email: 'laura@demo.com',
        roles: ['ENTRENADOR'],
        jti: 'jti-ok',
      }),
    ).rejects.toThrow(DomainUnauthorizedError);
  });

  it('BcryptPasswordHasher y JwtTokenService generan y verifican credenciales reales', async () => {
    const hasher = new BcryptPasswordHasher();
    const hash = await hasher.hash('MiClaveSegura1');
    expect(hash).not.toBe('MiClaveSegura1');
    expect(await hasher.compare('MiClaveSegura1', hash)).toBe(true);
    expect(await hasher.compare('otra', hash)).toBe(false);

    const jwtService = new JwtService({ secret: 'test-secret' });
    const tokenSvc = new JwtTokenService(jwtService);
    const token = await tokenSvc.sign({
      sub: 'u-jwt',
      email: 'u@demo.com',
      roles: ['ALUMNO'],
    });
    const decoded = await jwtService.verifyAsync<{ sub: string; jti: string }>(
      token,
    );
    expect(decoded.sub).toBe('u-jwt');
    expect(typeof decoded.jti).toBe('string');
  });
});
