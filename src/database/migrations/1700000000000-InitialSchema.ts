import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "usuarios" (
        "id" uuid NOT NULL,
        "nombre" character varying(100) NOT NULL,
        "apellido" character varying(100) NOT NULL,
        "fecha_nacimiento" date NOT NULL,
        "email" character varying(255) NOT NULL,
        "password_hash" character varying(255) NOT NULL,
        "roles" text array NOT NULL,
        "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_usuarios_id" PRIMARY KEY ("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_usuarios_email_lower" ON "usuarios" (LOWER("email"));
    `);

    await queryRunner.query(`
      CREATE TABLE "tokens_revocados" (
        "jti" uuid NOT NULL,
        "expira_en" TIMESTAMP WITH TIME ZONE NOT NULL,
        "revocado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_tokens_revocados_jti" PRIMARY KEY ("jti")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "ejercicios" (
        "id" uuid NOT NULL,
        "nombre" character varying(150) NOT NULL,
        "grupo_muscular" character varying(80) NOT NULL,
        "descripcion_tecnica" text,
        "tipo_registro" character varying(20) NOT NULL,
        "creador_id" uuid NOT NULL,
        "estado" character varying(20) NOT NULL DEFAULT 'ACTIVO',
        "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ejercicios_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ejercicios_creador" FOREIGN KEY ("creador_id") REFERENCES "usuarios"("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_ejercicios_nombre_lower" ON "ejercicios" (LOWER("nombre"));
    `);

    await queryRunner.query(`
      CREATE TABLE "rutinas" (
        "id" uuid NOT NULL,
        "nombre" character varying(150) NOT NULL,
        "creador_id" uuid NOT NULL,
        "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rutinas_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_rutinas_creador" FOREIGN KEY ("creador_id") REFERENCES "usuarios"("id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "versiones_rutina" (
        "id" uuid NOT NULL,
        "rutina_id" uuid NOT NULL,
        "numero_version" integer NOT NULL,
        "estado" character varying(20) NOT NULL,
        "creador_id" uuid NOT NULL,
        "fecha_creacion" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_versiones_rutina_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_versiones_rutina_num" UNIQUE ("rutina_id", "numero_version"),
        CONSTRAINT "FK_versiones_rutina" FOREIGN KEY ("rutina_id") REFERENCES "rutinas"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_versiones_creador" FOREIGN KEY ("creador_id") REFERENCES "usuarios"("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_versiones_rutina_vigente"
      ON "versiones_rutina" ("rutina_id")
      WHERE "estado" = 'VIGENTE';
    `);

    await queryRunner.query(`
      CREATE TABLE "dias_rutina" (
        "id" uuid NOT NULL,
        "version_rutina_id" uuid NOT NULL,
        "nombre" character varying(120) NOT NULL,
        "orden" integer NOT NULL,
        CONSTRAINT "PK_dias_rutina_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_dias_rutina_orden" UNIQUE ("version_rutina_id", "orden"),
        CONSTRAINT "FK_dias_version" FOREIGN KEY ("version_rutina_id") REFERENCES "versiones_rutina"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "detalles_ejercicio" (
        "id" uuid NOT NULL,
        "dia_rutina_id" uuid NOT NULL,
        "ejercicio_id" uuid NOT NULL,
        "orden" integer NOT NULL,
        "series" integer NOT NULL,
        "repeticiones_objetivo" integer NOT NULL,
        "rpe" numeric(4,1),
        "carga_sugerida" numeric(7,2),
        CONSTRAINT "PK_detalles_ejercicio_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_detalles_ejercicio_orden" UNIQUE ("dia_rutina_id", "orden"),
        CONSTRAINT "FK_detalles_dia" FOREIGN KEY ("dia_rutina_id") REFERENCES "dias_rutina"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_detalles_ejercicio" FOREIGN KEY ("ejercicio_id") REFERENCES "ejercicios"("id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "vinculos" (
        "id" uuid NOT NULL,
        "entrenador_id" uuid NOT NULL,
        "alumno_id" uuid NOT NULL,
        "estado" character varying(20) NOT NULL,
        "fecha_inicio" date NOT NULL,
        "fecha_fin" date,
        "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_vinculos_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_vinculos_entrenador" FOREIGN KEY ("entrenador_id") REFERENCES "usuarios"("id"),
        CONSTRAINT "FK_vinculos_alumno" FOREIGN KEY ("alumno_id") REFERENCES "usuarios"("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_vinculos_pendiente_o_activo"
      ON "vinculos" ("entrenador_id", "alumno_id")
      WHERE "estado" IN ('PENDIENTE', 'ACTIVO');
    `);

    await queryRunner.query(`
      CREATE TABLE "asignaciones" (
        "id" uuid NOT NULL,
        "alumno_id" uuid NOT NULL,
        "rutina_id" uuid NOT NULL,
        "asignador_id" uuid NOT NULL,
        "fecha_inicio" date NOT NULL,
        "fecha_fin" date,
        "estado" character varying(20) NOT NULL,
        "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_asignaciones_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_asignaciones_alumno" FOREIGN KEY ("alumno_id") REFERENCES "usuarios"("id"),
        CONSTRAINT "FK_asignaciones_rutina" FOREIGN KEY ("rutina_id") REFERENCES "rutinas"("id"),
        CONSTRAINT "FK_asignaciones_asignador" FOREIGN KEY ("asignador_id") REFERENCES "usuarios"("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_asignaciones_activa_alumno"
      ON "asignaciones" ("alumno_id")
      WHERE "estado" = 'ACTIVA';
    `);

    await queryRunner.query(`
      CREATE TABLE "sesiones_entrenamiento" (
        "id" uuid NOT NULL,
        "alumno_id" uuid NOT NULL,
        "asignacion_id" uuid NOT NULL,
        "rutina_id" uuid NOT NULL,
        "version_rutina_id" uuid NOT NULL,
        "numero_version" integer NOT NULL,
        "dia_rutina_id" uuid NOT NULL,
        "dia_nombre" character varying(120) NOT NULL,
        "fecha_inicio" TIMESTAMP WITH TIME ZONE NOT NULL,
        "fecha_fin" TIMESTAMP WITH TIME ZONE,
        "estado" character varying(20) NOT NULL,
        CONSTRAINT "PK_sesiones_entrenamiento_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sesiones_alumno" FOREIGN KEY ("alumno_id") REFERENCES "usuarios"("id"),
        CONSTRAINT "FK_sesiones_asignacion" FOREIGN KEY ("asignacion_id") REFERENCES "asignaciones"("id"),
        CONSTRAINT "FK_sesiones_rutina" FOREIGN KEY ("rutina_id") REFERENCES "rutinas"("id"),
        CONSTRAINT "FK_sesiones_version" FOREIGN KEY ("version_rutina_id") REFERENCES "versiones_rutina"("id"),
        CONSTRAINT "FK_sesiones_dia" FOREIGN KEY ("dia_rutina_id") REFERENCES "dias_rutina"("id")
      );
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_sesiones_en_curso_alumno"
      ON "sesiones_entrenamiento" ("alumno_id")
      WHERE "estado" = 'EN_CURSO';
    `);

    await queryRunner.query(`
      CREATE TABLE "ejercicios_planificados" (
        "id" uuid NOT NULL,
        "sesion_id" uuid NOT NULL,
        "ejercicio_id" uuid NOT NULL,
        "orden" integer NOT NULL,
        "series_objetivo" integer NOT NULL,
        "repeticiones_objetivo" integer NOT NULL,
        "rpe" numeric(4,1),
        "carga_sugerida" numeric(7,2),
        CONSTRAINT "PK_ejercicios_planificados_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_planificados_sesion" FOREIGN KEY ("sesion_id") REFERENCES "sesiones_entrenamiento"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_planificados_ejercicio" FOREIGN KEY ("ejercicio_id") REFERENCES "ejercicios"("id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "series_registradas" (
        "id" uuid NOT NULL,
        "sesion_id" uuid NOT NULL,
        "ejercicio_id" uuid NOT NULL,
        "numero_serie" integer NOT NULL,
        "peso_kg" numeric(7,2) NOT NULL DEFAULT 0,
        "repeticiones" integer NOT NULL,
        CONSTRAINT "PK_series_registradas_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_series_registradas_num" UNIQUE ("sesion_id", "ejercicio_id", "numero_serie"),
        CONSTRAINT "FK_series_sesion" FOREIGN KEY ("sesion_id") REFERENCES "sesiones_entrenamiento"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_series_ejercicio" FOREIGN KEY ("ejercicio_id") REFERENCES "ejercicios"("id")
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "series_registradas"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ejercicios_planificados"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "UQ_sesiones_en_curso_alumno"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "sesiones_entrenamiento"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "UQ_asignaciones_activa_alumno"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "asignaciones"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "UQ_vinculos_pendiente_o_activo"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "vinculos"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "detalles_ejercicio"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "dias_rutina"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "UQ_versiones_rutina_vigente"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "versiones_rutina"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rutinas"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "UQ_ejercicios_nombre_lower"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "ejercicios"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "tokens_revocados"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_usuarios_email_lower"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "usuarios"`);
  }
}
