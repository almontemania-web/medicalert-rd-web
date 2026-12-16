# MedicAlert RD Web

**Sistema de Perfil Médico de Emergencia con Código QR — versión beta 0.6**

Proyecto de la asignatura **Seminario de Proyecto II (ISW-411)**, Universidad Abierta para Adultos (UAPA), 2026.

## Descripción

En una emergencia, el personal de socorro no tiene acceso inmediato a la información médica crítica del paciente: tipo de sangre, alergias, medicamentos, condiciones crónicas y contactos de emergencia. **MedicAlert RD Web** permite que cada persona registre su perfil médico y genere una **credencial con código QR**. Al escanearla con la cámara de cualquier teléfono, el socorrista ve en segundos una **ficha de emergencia**, sin instalar ninguna aplicación ni iniciar sesión. Cada consulta queda registrada en una bitácora.

El usuario también puede activar un **botón SOS** que envía su ubicación a sus contactos de emergencia por WhatsApp o SMS desde su propio teléfono.

## Estado de la beta

| Funcionalidad | Historias | Estado |
|---|---|---|
| Registro e inicio de sesión (JWT, bcrypt) | HU-01, HU-02 | ✅ Completa |
| Perfil médico con alergias, condiciones y medicamentos | HU-03, HU-11 | ✅ Completa |
| Datos visibles en la ficha pública | HU-04 | ✅ Completa (ARS y médico; por elemento, pendiente en la interfaz) |
| Credencial QR | HU-05 | ✅ Completa |
| Ficha pública de emergencia sin sesión | HU-06 | ✅ Completa |
| Bitácora de accesos al QR | HU-07 | ✅ Completa |
| Contactos de emergencia: crear, listar, editar y eliminar (máx. 5) | HU-08, HU-11 | ✅ Completa |
| Alerta SOS por WhatsApp o SMS con ubicación | HU-09 | ✅ Completa |
| Revocar y regenerar el QR | HU-10 | ✅ Completa |
| Administración de usuarios | HU-12 | ✅ Completa |
| Bitácora para el administrador | HU-13 | ✅ Completa |

Bugs conocidos y riesgos: ver el informe de avance técnico de la Semana 6.

## Stack tecnológico

| Capa | Tecnología | Despliegue / herramienta |
|---|---|---|
| Frontend | React 18 + TypeScript (Vite), React Router, qrcode.react | Servido por el backend |
| Backend | Node.js 20 + Express + TypeScript (API REST), JWT, bcryptjs, Zod, Helmet, express-rate-limit | Render (plan gratuito) |
| Base de datos | PostgreSQL 16 con pgcrypto, acceso con node-postgres (`pg`) | Neon (plan gratuito), DBeaver |
| Gestión | Git, GitHub | Trello (tablero Scrum) |

## Integrante

| Nombre | Matrícula | Roles |
|---|---|---|
| Jeancarlos Almonte | 100022403 | Product Owner, Scrum Master y desarrollador full stack |

Proyecto individual.

## Instalación y ejecución local

Requisitos: Node.js 20 o superior y PostgreSQL 16 (local o una base gratuita en [Neon](https://neon.tech)).

```bash
# 1. Crear la base de datos con tablas y datos de prueba
createdb medicalert
psql -d medicalert -f database/medicalert_db.sql

# 2. Configurar y compilar el backend
cd backend
cp .env.example .env        # editar DATABASE_URL, JWT_SECRET y PGCRYPTO_KEY
npm install
npm run build

# 3. Compilar el frontend
cd ../frontend
npm install
npm run build

# 4. Iniciar (API + aplicación en el mismo servidor)
cd ../backend
npm start                   # abre http://localhost:4000
```

> **Importante:** `PGCRYPTO_KEY` debe ser `clave-solo-para-pruebas` para poder leer los datos cifrados del script de prueba.

Para desarrollar con recarga automática: `npm run dev` en `backend/` y en `frontend/` (el frontend en http://localhost:5173 redirige `/api` al puerto 4000).

### Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Titular | maria.rodriguez@ejemplo.com | Clave#2026 |
| Titular | jose.perez@ejemplo.com | Clave#2026 |
| Administrador | admin@medicalert.do | Admin#2026 |

También se puede crear una cuenta nueva desde «Regístrate».

### Pruebas automáticas

```bash
cd backend
npm run build
npm test        # 13 pruebas de extremo a extremo de la API contra la base de datos
```

## Despliegue

El archivo [`render.yaml`](render.yaml) configura un solo servicio en Render que compila el frontend y el backend. Solo hay que crear la base en Neon, ejecutar `database/medicalert_db.sql` y cargar `DATABASE_URL` y `PGCRYPTO_KEY` como variables de entorno. Render debe usar HTTPS: la ubicación del botón SOS solo funciona en conexiones seguras.

## Arquitectura

**Patrón:** arquitectura en capas cliente-servidor, con **MVC por capas** en el backend.

```
Navegador (React SPA) ──HTTPS / JSON──► API Express
                                          routes → controllers → services → models (SQL)
                                          middlewares: JWT, roles, Zod, límite de peticiones
                                                         │
                                                         ▼
                                     PostgreSQL 16 (pgcrypto, 8 tablas en 3FN)
```

El diagrama completo está en [`docs/Arquitectura_MedicAlert_RD.pdf`](docs/Arquitectura_MedicAlert_RD.pdf) y el diagrama entidad-relación en [`docs/DER_MedicAlert_RD.png`](docs/DER_MedicAlert_RD.png).

### API REST

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/registro` | Crear cuenta |
| POST | `/api/auth/login` | Iniciar sesión (devuelve JWT) |
| GET | `/api/auth/yo` | Usuario de la sesión |
| GET / PUT | `/api/perfil` | Consultar / guardar el perfil médico |
| GET / POST | `/api/contactos` | Listar / crear contactos |
| PUT / DELETE | `/api/contactos/:id` | Editar / eliminar un contacto |
| GET | `/api/credencial` | Token QR activo y últimos accesos |
| POST | `/api/credencial/regenerar` | Revocar el QR y generar uno nuevo |
| GET | `/api/ficha/:token` | Ficha pública de emergencia (sin sesión) |
| GET | `/api/admin/usuarios` | Listar usuarios (admin) |
| PATCH | `/api/admin/usuarios/:id` | Activar o desactivar una cuenta (admin) |
| GET | `/api/admin/accesos` | Bitácora de accesos (admin) |

## Estructura de carpetas

```
medicalert-rd-web/
├── frontend/src/
│   ├── components/   # AppBar, Card, Boton, CampoTexto, Estado, Aviso, pestañas…
│   ├── pages/        # Acceso, Panel, Perfil, Contactos, Emergencia (QR, ficha, SOS), Admin
│   ├── services/     # Cliente de la API y validaciones
│   ├── hooks/        # Estado global con sesión persistente, geolocalización
│   └── types/        # Tipos de TypeScript
├── backend/
│   ├── src/
│   │   ├── routes/       # Endpoints
│   │   ├── controllers/  # Petición y respuesta HTTP
│   │   ├── services/     # Lógica de negocio
│   │   ├── models/       # Consultas SQL parametrizadas
│   │   ├── middlewares/  # JWT, roles, validación y errores
│   │   └── utils/        # Configuración, conexión, esquemas Zod
│   ├── tests/            # Pruebas de extremo a extremo de la API
│   └── scripts/          # Prueba de conexión a la base de datos
├── database/             # Script de creación con datos de prueba
├── docs/                 # Arquitectura, DER, backlog, mapa de navegación y capturas
└── render.yaml           # Despliegue en Render
```

## Historial

- **Semana 3:** estructura configurada tras la clínica técnica. Backlog en [`docs/backlog.md`](docs/backlog.md).
- **Semana 4:** base de datos diseñada y creada; prototipo navegable de 10 pantallas.
- **Semana 6:** versión beta 0.6. API REST conectada a PostgreSQL, sesión persistente, CRUD de perfil y contactos, credencial QR real, ficha pública con bitácora y panel de administración. Capturas en [`docs/capturas/beta`](docs/capturas/beta).
