-- ============================================================================
-- MedicAlert RD Web - Script de creación de la base de datos
-- Seminario de Proyecto II (ISW-411) - Semana 4
-- Autor: Jeancarlos Almonte (100022403)
-- Motor: PostgreSQL 16 (Neon en la nube / local para pruebas)
-- Ejecución:  psql "<cadena de conexión>" -f medicalert_db.sql
-- El script se puede ejecutar varias veces: borra y vuelve a crear las tablas.
-- ============================================================================

-- Extensión para cifrado (pgp_sym_encrypt), hash de contraseñas (crypt/bcrypt)
-- y generación de UUID y tokens aleatorios.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Clave de cifrado de la sesión. En producción se toma de una variable de
-- entorno del backend (PGCRYPTO_KEY) y nunca se guarda en el repositorio.
SET app.pgcrypto_key = 'clave-solo-para-pruebas';

DROP TABLE IF EXISTS accesos_qr, tokens_qr, contactos_emergencia, medicamentos,
    condiciones_cronicas, alergias, perfiles_medicos, usuarios CASCADE;

-- ----------------------------------------------------------------------------
-- 1. USUARIOS: titulares del perfil y administradores (HU-01, HU-02, HU-12)
-- ----------------------------------------------------------------------------
CREATE TABLE usuarios (
    id_usuario       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    cedula           CHAR(11)     NOT NULL UNIQUE CHECK (cedula ~ '^[0-9]{11}$'),
    nombre           VARCHAR(60)  NOT NULL,
    apellido         VARCHAR(60)  NOT NULL,
    correo           VARCHAR(120) NOT NULL UNIQUE CHECK (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    telefono         VARCHAR(15)  NOT NULL CHECK (telefono ~ '^\+1(809|829|849)[0-9]{7}$'),
    contrasena_hash  VARCHAR(255) NOT NULL,
    rol              VARCHAR(10)  NOT NULL DEFAULT 'titular' CHECK (rol IN ('titular', 'admin')),
    activo           BOOLEAN      NOT NULL DEFAULT TRUE,
    fecha_registro   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. PERFILES_MEDICOS: datos clínicos de emergencia, 1 por usuario (HU-03, HU-04)
-- ----------------------------------------------------------------------------
CREATE TABLE perfiles_medicos (
    id_perfil            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    id_usuario           UUID        NOT NULL UNIQUE REFERENCES usuarios (id_usuario) ON DELETE CASCADE,
    tipo_sangre          VARCHAR(3)  NOT NULL CHECK (tipo_sangre IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
    fecha_nacimiento     DATE        NOT NULL CHECK (fecha_nacimiento <= CURRENT_DATE),
    sexo                 CHAR(1)     NOT NULL CHECK (sexo IN ('M', 'F', 'O')),
    sin_alergias         BOOLEAN     NOT NULL DEFAULT FALSE,
    ars                  VARCHAR(60),
    numero_afiliado      BYTEA,                        -- cifrado con pgp_sym_encrypt
    medico_tratante      VARCHAR(100),
    telefono_medico      VARCHAR(15),
    donante_organos      BOOLEAN     NOT NULL DEFAULT FALSE,
    notas_emergencia     BYTEA,                        -- cifrado con pgp_sym_encrypt
    mostrar_ars          BOOLEAN     NOT NULL DEFAULT FALSE,  -- visible en la ficha pública
    mostrar_medico       BOOLEAN     NOT NULL DEFAULT TRUE,   -- visible en la ficha pública
    fecha_actualizacion  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. ALERGIAS (HU-03): se separan del perfil para cumplir la 1FN
-- ----------------------------------------------------------------------------
CREATE TABLE alergias (
    id_alergia        SERIAL       PRIMARY KEY,
    id_perfil         UUID         NOT NULL REFERENCES perfiles_medicos (id_perfil) ON DELETE CASCADE,
    sustancia         VARCHAR(80)  NOT NULL,
    tipo              VARCHAR(12)  NOT NULL CHECK (tipo IN ('medicamento', 'alimento', 'ambiental', 'otro')),
    severidad         VARCHAR(8)   NOT NULL CHECK (severidad IN ('leve', 'moderada', 'severa')),
    reaccion          VARCHAR(150),
    visible_en_ficha  BOOLEAN      NOT NULL DEFAULT TRUE,
    UNIQUE (id_perfil, sustancia)
);

-- ----------------------------------------------------------------------------
-- 4. CONDICIONES_CRONICAS (HU-03)
-- ----------------------------------------------------------------------------
CREATE TABLE condiciones_cronicas (
    id_condicion       SERIAL       PRIMARY KEY,
    id_perfil          UUID         NOT NULL REFERENCES perfiles_medicos (id_perfil) ON DELETE CASCADE,
    nombre             VARCHAR(100) NOT NULL,
    codigo_cie10       VARCHAR(7)   CHECK (codigo_cie10 ~ '^[A-Z][0-9]{2}(\.[0-9]{1,3})?$'),
    fecha_diagnostico  DATE,
    observaciones      VARCHAR(200),
    visible_en_ficha   BOOLEAN      NOT NULL DEFAULT TRUE,
    UNIQUE (id_perfil, nombre)
);

-- ----------------------------------------------------------------------------
-- 5. MEDICAMENTOS (HU-03)
-- ----------------------------------------------------------------------------
CREATE TABLE medicamentos (
    id_medicamento    SERIAL       PRIMARY KEY,
    id_perfil         UUID         NOT NULL REFERENCES perfiles_medicos (id_perfil) ON DELETE CASCADE,
    nombre            VARCHAR(100) NOT NULL,
    dosis             VARCHAR(40)  NOT NULL,
    frecuencia        VARCHAR(40)  NOT NULL,
    via               VARCHAR(15)  NOT NULL DEFAULT 'oral' CHECK (via IN ('oral', 'inyectable', 'inhalada', 'topica', 'otra')),
    visible_en_ficha  BOOLEAN      NOT NULL DEFAULT TRUE
);

-- ----------------------------------------------------------------------------
-- 6. CONTACTOS_EMERGENCIA: hasta 5 por usuario, con prioridad única (HU-08, HU-09)
-- ----------------------------------------------------------------------------
CREATE TABLE contactos_emergencia (
    id_contacto  SERIAL       PRIMARY KEY,
    id_usuario   UUID         NOT NULL REFERENCES usuarios (id_usuario) ON DELETE CASCADE,
    nombre       VARCHAR(100) NOT NULL,
    parentesco   VARCHAR(30)  NOT NULL,
    telefono     VARCHAR(15)  NOT NULL CHECK (telefono ~ '^\+1(809|829|849)[0-9]{7}$'),
    prioridad    SMALLINT     NOT NULL CHECK (prioridad BETWEEN 1 AND 5),
    UNIQUE (id_usuario, prioridad)   -- prioridad 1..5 única => máximo 5 contactos
);

-- ----------------------------------------------------------------------------
-- 7. TOKENS_QR: credencial revocable; un solo token activo por usuario (HU-05, HU-10)
-- ----------------------------------------------------------------------------
CREATE TABLE tokens_qr (
    id_token          SERIAL      PRIMARY KEY,
    id_usuario        UUID        NOT NULL REFERENCES usuarios (id_usuario) ON DELETE CASCADE,
    token             CHAR(64)    NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
    activo            BOOLEAN     NOT NULL DEFAULT TRUE,
    fecha_creacion    TIMESTAMPTZ NOT NULL DEFAULT now(),
    fecha_revocacion  TIMESTAMPTZ,
    CHECK ((activo AND fecha_revocacion IS NULL) OR (NOT activo AND fecha_revocacion IS NOT NULL))
);
CREATE UNIQUE INDEX ux_token_activo_por_usuario ON tokens_qr (id_usuario) WHERE activo;

-- ----------------------------------------------------------------------------
-- 8. ACCESOS_QR: bitácora de cada consulta de la ficha pública (HU-06, HU-07, HU-13)
-- ----------------------------------------------------------------------------
CREATE TABLE accesos_qr (
    id_acceso       BIGSERIAL     PRIMARY KEY,
    id_token        INTEGER       NOT NULL REFERENCES tokens_qr (id_token) ON DELETE CASCADE,
    fecha_hora      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    ip_origen       INET,
    agente_usuario  VARCHAR(255),
    latitud         NUMERIC(9, 6) CHECK (latitud BETWEEN -90 AND 90),
    longitud        NUMERIC(9, 6) CHECK (longitud BETWEEN -180 AND 180)
);
CREATE INDEX ix_accesos_token_fecha ON accesos_qr (id_token, fecha_hora DESC);

-- ============================================================================
-- DATOS DE PRUEBA (ficticios): al menos 3 registros por tabla
-- ============================================================================
INSERT INTO usuarios (id_usuario, cedula, nombre, apellido, correo, telefono, contrasena_hash, rol) VALUES
 ('11111111-1111-4111-8111-111111111111', '00100000001', 'María',  'Rodríguez', 'maria.rodriguez@ejemplo.com', '+18095550101', crypt('Clave#2026', gen_salt('bf')), 'titular'),
 ('22222222-2222-4222-8222-222222222222', '00100000002', 'José',   'Pérez',     'jose.perez@ejemplo.com',      '+18295550102', crypt('Clave#2026', gen_salt('bf')), 'titular'),
 ('33333333-3333-4333-8333-333333333333', '00100000003', 'Ana',    'Martínez',  'ana.martinez@ejemplo.com',    '+18495550103', crypt('Clave#2026', gen_salt('bf')), 'titular'),
 ('44444444-4444-4444-8444-444444444444', '00100000004', 'Carlos', 'Gómez',     'admin@medicalert.do',         '+18095550104', crypt('Admin#2026', gen_salt('bf')), 'admin');

INSERT INTO perfiles_medicos (id_perfil, id_usuario, tipo_sangre, fecha_nacimiento, sexo, sin_alergias, ars, numero_afiliado, medico_tratante, telefono_medico, donante_organos, notas_emergencia, mostrar_ars) VALUES
 ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'O+', '1958-04-12', 'F', FALSE, 'SeNaSa',
  pgp_sym_encrypt('012345678', current_setting('app.pgcrypto_key')), 'Dr. Luis Fernández', '+18095550201', TRUE,
  pgp_sym_encrypt('Diabética insulinodependiente. Si está inconsciente, medir glucosa.', current_setting('app.pgcrypto_key')), TRUE),
 ('aaaaaaaa-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'A-', '1990-09-30', 'M', FALSE, 'ARS Humano',
  pgp_sym_encrypt('987654321', current_setting('app.pgcrypto_key')), 'Dra. Carmen Sosa', '+18295550202', FALSE,
  pgp_sym_encrypt('Epilepsia controlada. Portador de inhalador.', current_setting('app.pgcrypto_key')), FALSE),
 ('aaaaaaaa-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333', 'B+', '2001-01-25', 'F', TRUE, 'ARS Universal',
  pgp_sym_encrypt('555444333', current_setting('app.pgcrypto_key')), NULL, NULL, TRUE, NULL, FALSE);

INSERT INTO alergias (id_perfil, sustancia, tipo, severidad, reaccion) VALUES
 ('aaaaaaaa-0000-4000-8000-000000000001', 'Penicilina', 'medicamento', 'severa',   'Anafilaxia'),
 ('aaaaaaaa-0000-4000-8000-000000000001', 'Mariscos',   'alimento',    'moderada', 'Urticaria e hinchazón'),
 ('aaaaaaaa-0000-4000-8000-000000000002', 'Ibuprofeno', 'medicamento', 'moderada', 'Broncoespasmo'),
 ('aaaaaaaa-0000-4000-8000-000000000002', 'Polen',      'ambiental',   'leve',     'Rinitis');

INSERT INTO condiciones_cronicas (id_perfil, nombre, codigo_cie10, fecha_diagnostico, observaciones) VALUES
 ('aaaaaaaa-0000-4000-8000-000000000001', 'Diabetes mellitus tipo 2', 'E11',   '2010-06-01', 'Usa insulina'),
 ('aaaaaaaa-0000-4000-8000-000000000001', 'Hipertensión arterial',    'I10',   '2012-03-15', NULL),
 ('aaaaaaaa-0000-4000-8000-000000000002', 'Epilepsia',                'G40.9', '2005-11-20', 'Última crisis en 2024'),
 ('aaaaaaaa-0000-4000-8000-000000000002', 'Asma',                     'J45.9', '1998-02-10', NULL);

INSERT INTO medicamentos (id_perfil, nombre, dosis, frecuencia, via) VALUES
 ('aaaaaaaa-0000-4000-8000-000000000001', 'Insulina glargina', '20 UI',  'Cada noche',    'inyectable'),
 ('aaaaaaaa-0000-4000-8000-000000000001', 'Losartán',          '50 mg',  'Cada 24 horas', 'oral'),
 ('aaaaaaaa-0000-4000-8000-000000000002', 'Levetiracetam',     '500 mg', 'Cada 12 horas', 'oral'),
 ('aaaaaaaa-0000-4000-8000-000000000002', 'Salbutamol',        '2 puff', 'Si hay crisis', 'inhalada');

INSERT INTO contactos_emergencia (id_usuario, nombre, parentesco, telefono, prioridad) VALUES
 ('11111111-1111-4111-8111-111111111111', 'Pedro Rodríguez',   'Hijo',    '+18095550301', 1),
 ('11111111-1111-4111-8111-111111111111', 'Laura Rodríguez',   'Hija',    '+18295550302', 2),
 ('22222222-2222-4222-8222-222222222222', 'Rosa Pérez',        'Esposa',  '+18495550303', 1),
 ('33333333-3333-4333-8333-333333333333', 'Miguel Martínez',   'Padre',   '+18095550304', 1);

-- Tokens: uno revocado (credencial perdida) y uno activo por cada titular
INSERT INTO tokens_qr (id_usuario, token, activo, fecha_creacion, fecha_revocacion) VALUES
 ('11111111-1111-4111-8111-111111111111', repeat('a', 64), FALSE, now() - interval '60 days', now() - interval '30 days'),
 ('11111111-1111-4111-8111-111111111111', DEFAULT,         TRUE,  now() - interval '30 days', NULL),
 ('22222222-2222-4222-8222-222222222222', DEFAULT,         TRUE,  now() - interval '20 days', NULL),
 ('33333333-3333-4333-8333-333333333333', DEFAULT,         TRUE,  now() - interval '10 days', NULL);

INSERT INTO accesos_qr (id_token, fecha_hora, ip_origen, agente_usuario, latitud, longitud) VALUES
 (2, now() - interval '5 days', '190.80.12.34', 'Mozilla/5.0 (Linux; Android 14)', 18.486058, -69.931212),
 (2, now() - interval '1 day',  '190.80.55.10', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5)', 18.472310, -69.889450),
 (3, now() - interval '3 days', '152.166.4.20', 'Mozilla/5.0 (Linux; Android 13)', 19.451710, -70.697030);
