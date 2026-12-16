# MedicAlert RD Web

**Sistema de Perfil Médico de Emergencia con Código QR**

Proyecto de la asignatura **Seminario de Proyecto II (ISW-411)**, Universidad Abierta para Adultos (UAPA), 2026.

## Descripción

En una emergencia, el personal de socorro no tiene acceso inmediato a la información médica crítica del paciente: tipo de sangre, alergias, medicamentos, condiciones crónicas y contactos de emergencia. **MedicAlert RD Web** permite que cada persona registre su perfil médico y genere una **credencial con código QR**. Al escanearla con la cámara de cualquier teléfono, el socorrista ve en segundos una **ficha de emergencia**, sin instalar ninguna aplicación ni iniciar sesión. Cada consulta queda registrada en una bitácora.

El usuario también puede activar un **botón SOS** que envía su ubicación a sus contactos de emergencia por WhatsApp o SMS desde su propio teléfono.

### Funcionalidades de esta versión

- Registro e inicio de sesión con JWT y contraseñas cifradas con bcrypt.
- Perfil médico: tipo de sangre, alergias, condiciones crónicas, medicamentos y ARS.
- Selección de los datos visibles en la ficha pública.
- Hasta cinco contactos de emergencia con prioridad.
- Credencial con código QR, revocable y regenerable.
- Ficha pública de emergencia con bitácora de cada acceso.
- Botón SOS con geolocalización del navegador, enviado por WhatsApp o SMS.
- Panel administrativo básico: gestión de usuarios y consulta de la bitácora.

### Fuera del alcance de esta versión

App nativa (Android/iOS), notificaciones push, pasarela de SMS pagada, recordatorios de medicamentos, integración con el Sistema 9-1-1, validación de personal de salud y pagos.

## Stack tecnológico

| Capa | Tecnología | Despliegue / herramienta |
|---|---|---|
| Frontend | React 18 + TypeScript (Vite), qrcode.react | Vercel (plan gratuito) |
| Backend | Node.js 20 + Express + TypeScript (API REST), JWT, bcrypt, Zod, Helmet, express-rate-limit | Render (plan gratuito) |
| Base de datos | PostgreSQL 16 con pgcrypto, Prisma (ORM y migraciones) | Neon (plan gratuito), DBeaver |
| Gestión | Git, GitHub y GitHub Actions | Trello (tablero Scrum) |

Todas las herramientas son de código abierto o se usan en su plan gratuito: **costo en licencias RD$0**.

## Integrante

| Nombre | Matrícula | Roles |
|---|---|---|
| Jeancarlos Almonte | 100022403 | Product Owner, Scrum Master y desarrollador full stack |

Proyecto individual.

## Arquitectura

**Patrón:** arquitectura en capas cliente-servidor.

- **Presentación (frontend):** aplicación React de una sola página (SPA), organizada en componentes, páginas, servicios y hooks.
- **Lógica (backend):** API REST en Express con patrón **MVC por capas**: rutas → controladores → servicios → acceso a datos (Prisma). Los middlewares centralizan la autenticación, la validación y el límite de peticiones.
- **Datos:** PostgreSQL en Neon, con los campos sensibles cifrados (pgcrypto), en cumplimiento de la Ley núm. 172-13 de protección de datos personales.

```
Usuario (navegador) ──HTTPS──► Frontend React (Vercel)
                                     │  REST / JSON
                                     ▼
                              API Express (Render)
                     rutas → controladores → servicios → Prisma
                                     │  SQL
                                     ▼
                           PostgreSQL 16 (Neon)
```

**Justificación:** separar la presentación, la lógica y los datos permite cambiar o probar una capa sin afectar a las demás. Usar TypeScript en todas las capas facilita que una sola persona avance rápido, y el patrón MVC por capas en el backend aísla la lógica de negocio de las rutas, lo que simplifica las pruebas. El diagrama completo está en [`docs/Arquitectura_MedicAlert_RD.pdf`](docs/Arquitectura_MedicAlert_RD.pdf).

## Estructura de carpetas

```
medicalert-rd-web/
├── frontend/
│   └── src/
│       ├── components/   # Componentes reutilizables (formularios, tarjetas, QR)
│       ├── pages/        # Pantallas: login, perfil, contactos, credencial, ficha, SOS, admin
│       ├── services/     # Llamadas a la API REST
│       ├── hooks/        # Hooks personalizados (sesión, geolocalización)
│       └── types/        # Tipos e interfaces de TypeScript
├── backend/
│   ├── src/
│   │   ├── routes/       # Definición de endpoints
│   │   ├── controllers/  # Reciben la petición y devuelven la respuesta
│   │   ├── services/     # Lógica de negocio
│   │   ├── models/       # Acceso a datos con Prisma
│   │   ├── middlewares/  # Autenticación JWT, validación con Zod, límite de peticiones
│   │   └── utils/        # Funciones auxiliares (tokens, cifrado)
│   └── prisma/           # Esquema y migraciones de la base de datos
├── docs/                 # Arquitectura, backlog y documentación del curso
└── README.md
```

## Base de datos

PostgreSQL 16 con 8 tablas normalizadas hasta la 3FN: `usuarios`, `perfiles_medicos`, `alergias`, `condiciones_cronicas`, `medicamentos`, `contactos_emergencia`, `tokens_qr` y `accesos_qr`.

- Script de creación con datos de prueba: [`database/medicalert_db.sql`](database/medicalert_db.sql)
- Diagrama entidad-relación: [`docs/DER_MedicAlert_RD.png`](docs/DER_MedicAlert_RD.png) ([PDF](docs/DER_MedicAlert_RD.pdf))

```bash
# Crear la base de datos (local o Neon)
psql "postgresql://usuario:clave@host/medicalert" -f database/medicalert_db.sql

# Probar la conexión desde el backend
cd backend && npm install
echo 'DATABASE_URL=postgresql://usuario:clave@host/medicalert' > .env
npm run db:probar
```

## Prototipo navegable

Aplicación React con 10 pantallas conectadas por navegación real (React Router, patrón Stack + Tabs): inicio de sesión, registro, panel, perfil médico, edición del perfil, contactos, nuevo contacto, credencial QR, ficha pública de emergencia y alerta SOS. Mapa de navegación: [`docs/mapa_navegacion.png`](docs/mapa_navegacion.png). Capturas: [`docs/capturas/`](docs/capturas).

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # genera frontend/dist
```

Para entrar, use cualquier contraseña con el correo de prueba `maria.rodriguez@ejemplo.com`. En esta etapa los datos provienen de `src/services/datosPrueba.ts`, que replica los registros de prueba de la base de datos; la conexión con la API REST se implementa en la siguiente fase.

## Estado del proyecto

- **Semana 3:** estructura configurada tras la clínica técnica. Backlog ajustado en [`docs/backlog.md`](docs/backlog.md).
- **Semana 4:** base de datos diseñada, creada y probada; prototipo navegable con 10 pantallas.
