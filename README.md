# Laboratorio 4 · API REST

Este documento describe cómo preparar el laboratorio, por qué se toma cada decisión técnica y qué comandos ejecutar para comprobar cada parte.

La idea es que se pueda reproducir el proceso completo paso a paso desde cero.

## 1) Objetivo y enfoque

El objetivo del laboratorio es construir una API REST para un portal de reservas de casas con base de datos `airbnb`, siguiendo el enunciado.

Para trabajar de forma ordenada:

- se usa un repositorio independiente para este laboratorio,
- se prepara una rama para cada bloque de trabajo,
- se levanta MongoDB con Docker,
- se restaura automáticamente el backup,
- se implementan y validan endpoints con `curl`, ya que se prefiere evitar dependencias de aplicaciones de terceros como Postman.

## 2) Estructura de archivos usada

Archivos principales de esta carpeta:

- `compose.yaml`: levanta MongoDB (`my-mongo-db`).
- `airbnb/`: backup de datos usado para restaurar la base.
- `mongo-init/init-db.sh`: script de inicialización de Mongo.
- `restore-airbnb-backup.sh`: restauración manual opcional; `compose.yaml` ya realiza la restauración automática en el primer arranque (con volumen vacío).
- `backend/`: código del backend (Node.js + TypeScript + Express + MongoDB driver).
- `frontend/`: frontend minimalista opcional para validar endpoints en navegador.
- `README.md`: esta guía paso a paso.

## 3) Flujo de ramas (qué se hizo y cómo revisar)

## 3.0 CAMBIO DE PARADIGMA POR FASES

Este laboratorio se ejecuta en 3 fases consecutivas, cada una con un objetivo distinto:

- **Fase 1 - `feature/obligatorio`**: API base obligatoria (listado, detalle, alta de review, paginación, tests).
- **Fase 2 - `feature/opcional`**: ampliación funcional (login, actualización de listing y control de rol admin).
- **Fase 3 - `feature/mongoose`**: misma API, pero con implementación interna usando Mongoose.

La idea clave es que cada fase parte de la anterior y añade un nuevo bloque de requisitos sin mezclar conceptos.

Para evitar confusión, se distinguen dos contextos:

1. **Flujo de desarrollo realizado durante la práctica** (incluye creación/publicación de ramas).
2. **Flujo de revisión/comprobación** (solo cambio de rama con `git checkout`, sin `push`).

### 3.1 Flujo de desarrollo realizado

Durante la realización del laboratorio se siguió esta estrategia:

```bash
# partir de main
git checkout main
git pull

# crear rama de obligatorio
git checkout -b feature/obligatorio
git push -u origin feature/obligatorio

# crear opcional desde obligatorio
git checkout feature/obligatorio
git checkout -b feature/opcional
git push -u origin feature/opcional

# crear mongoose desde opcional
git checkout feature/opcional
git checkout -b feature/mongoose
git push -u origin feature/mongoose
```

### 3.2 Flujo para comprobar el ejercicio (revisión)

Para revisar la práctica no es necesario crear ramas ni hacer `push`; solo hay que cambiar de rama y ejecutar comprobaciones.

## ===== FASE 1: COMPROBACIÓN DE `feature/obligatorio` =====

Paso 1: situarse en `feature/obligatorio`.

```bash
git checkout feature/obligatorio
```

Una vez en `feature/obligatorio`, ejecutar la comprobación completa del obligatorio en este orden:

1. Levantar entorno (Mongo + backend):

```bash
docker compose up -d
```

2. Comprobar que la API responde:

```bash
curl -s "http://localhost:3000/api/health"
```

3. Obtener listado de casas (requisito: listado + paginación):

```bash
curl -s "http://localhost:3000/api/listings?country=Spain&page=1&pageSize=2"
```

4. Copiar un `id` del listado y obtener detalle de casa (requisito: detalle):

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

5. Añadir review (requisito: alta review con fecha en backend):

```bash
curl -s -X POST "http://localhost:3000/api/listings/65097600a74000a4a4a22696/reviews" \
  -H "Content-Type: application/json" \
  -d '{"name":"usuario","comments":"Review de prueba"}'
```

6. Volver a pedir detalle para verificar que aparece la nueva review:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

7. Ejecutar compilación y tests:

```bash
cd backend
npm run build
npm test
```

8. (Opcional) Validación visual en navegador:

- abrir `http://localhost:3000`
- comprobar listado, detalle y alta de reseña desde la interfaz.

Resultado esperado en esta rama:

- endpoints del obligatorio operativos,
- paginación activa en listado,
- review insertada y visible en detalle,
- build y tests en verde.

## ===== FASE 2: COMPROBACIÓN DE `feature/opcional` =====

Paso 2: situarse en `feature/opcional`.

```bash
git checkout feature/opcional
```

Comprobaciones en esta rama:

1. Cambiar de rama:

```bash
git checkout feature/opcional
```

2. Levantar entorno:

```bash
docker compose up -d
```

3. Validar endpoints opcionales con `curl`:

Login como usuario estándar:

```bash
curl -s -X POST "http://localhost:3000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"usuario","password":"123"}'
```

También disponible como endpoint corto:

```bash
curl -s -X POST "http://localhost:3000/api/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"usuario","password":"123"}'
```

Consultar primero el detalle actual del `listingId` de ejemplo:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

Intentar cambiar el detalle de esa casa con usuario estándar (debe fallar):

```bash
curl -s -o /tmp/l4_user_forbidden.json -w "%{http_code}" \
  -X PUT "http://localhost:3000/api/listings/65097600a74000a4a4a22696" \
  -H "Authorization: Bearer lab4-token:usuario:user" \
  -H "Content-Type: application/json" \
  -d '{"description":"Intento de cambio desde usuario estándar"}'
```

Comprobación esperada: `403` (usuario sin privilegios de admin).

Volver a consultar el detalle para verificar que no se ha aplicado el cambio:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

Login como administrador:

```bash
curl -s -X POST "http://localhost:3000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

Consultar el detalle del mismo `listingId` antes de actualizar con admin:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

Actualizar detalle de esa casa (solo admin):

```bash
curl -s -X PUT "http://localhost:3000/api/listings/65097600a74000a4a4a22696" \
  -H "Authorization: Bearer lab4-token:admin:admin" \
  -H "Content-Type: application/json" \
  -d '{"description":"Descripción opcional actualizada","address":{"street":"Calle de prueba 123"}}'
```

Comprobación esperada: actualización correcta (`200`).

Volver a consultar el detalle para verificar que el cambio sí se ha aplicado:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

Comprobar protección de rol sin token (debe fallar):

```bash
curl -s -o /tmp/l4_put_unauth.json -w "%{http_code}" \
  -X PUT "http://localhost:3000/api/listings/65097600a74000a4a4a22696" \
  -H "Content-Type: application/json" \
  -d '{"name":"Cambio sin autorizacion"}'
```

4. Ejecutar build y tests:

```bash
cd backend
npm run build
npm test
```

## ===== FASE 3: COMPROBACIÓN DE `feature/mongoose` =====

Paso 3: situarse en `feature/mongoose`.

```bash
git checkout feature/mongoose
```

Comprobaciones en esta rama:

Implementación realizada paso a paso en esta fase:

1. Se añade la dependencia `mongoose` en `backend/package.json`.
2. Se crea la conexión centralizada en `backend/src/dals/mongo/mongoose.connection.ts`.
3. Se define el modelo de datos de `listingsAndReviews` en `backend/src/dals/listing/listing.mongoose-model.ts`.
4. Se reescribe `backend/src/pods/listing/listing.repository.ts` para usar consultas Mongoose en:
   - listado con paginación y filtro por país,
   - detalle por id,
   - inserción de review,
   - actualización de listing.
5. Se actualiza `backend/src/index.ts` para conectar con Mongo usando Mongoose antes de arrancar el servidor.

1. Cambiar de rama:

```bash
git checkout feature/mongoose
```

2. Levantar entorno:

```bash
docker compose up -d
```

3. Validar que la API sigue siendo la misma por fuera (cambia solo la implementación interna con Mongoose):

3.1 Comprobar listado paginado:

```bash
curl -s "http://localhost:3000/api/listings?page=1&pageSize=3"
```

3.2 (Opcional) Comprobar listado filtrando por país:

```bash
curl -s "http://localhost:3000/api/listings?country=Portugal&page=1&pageSize=3"
```

3.3 Comprobar detalle por id:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

3.4 Insertar una review en ese mismo id:

```bash
curl -s -X POST "http://localhost:3000/api/listings/65097600a74000a4a4a22696/reviews" \
  -H "Content-Type: application/json" \
  -d '{"name":"usuario","comments":"Review desde rama mongoose"}'
```

3.5 Volver a consultar el detalle para verificar que la review se ha insertado:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

4. Validar también endpoints opcionales (login y actualización protegida):

4.1 Login como usuario estándar:

```bash
curl -s -X POST "http://localhost:3000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"usuario","password":"123"}'
```

4.2 Intentar actualizar `description` con token de usuario estándar (debe fallar con `403`):

```bash
curl -s -o /tmp/l4_mongoose_user_forbidden.json -w "%{http_code}" \
  -X PUT "http://localhost:3000/api/listings/65097600a74000a4a4a22696" \
  -H "Authorization: Bearer lab4-token:usuario:user" \
  -H "Content-Type: application/json" \
  -d '{"description":"Intento de cambio desde usuario estandar en fase mongoose"}'
```

4.3 Verificar que `description` no ha cambiado:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

4.4 Login admin:

```bash
curl -s -X POST "http://localhost:3000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

4.5 Actualizar `description` con token de admin (debe funcionar con `200`):

```bash
curl -s -X PUT "http://localhost:3000/api/listings/65097600a74000a4a4a22696" \
  -H "Authorization: Bearer lab4-token:admin:admin" \
  -H "Content-Type: application/json" \
  -d '{"description":"Descripcion actualizada en fase mongoose"}'
```

4.6 Verificar que ahora sí ha cambiado `description`:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

5. Ejecutar build y tests:

```bash
cd backend
npm run build
npm test
```

Resultado esperado en esta rama:

- misma API REST y mismos endpoints que en fases anteriores,
- acceso a datos implementado con Mongoose en lugar del driver nativo,
- build y tests en verde.

## 4) Preparación de MongoDB con Docker

Desde la raíz del laboratorio:

```bash
docker compose up -d
```

Este comando levanta MongoDB y también el servicio backend en `http://localhost:3000`.

### ¿Qué hace el arranque automático?

En el primer arranque (cuando `/data/db` está vacío):

1. se monta `./airbnb` dentro del contenedor en `/opt/app/airbnb`,
2. Mongo ejecuta `mongo-init/init-db.sh` desde `/docker-entrypoint-initdb.d`,
3. el script lanza `mongorestore --drop --db airbnb /opt/app/airbnb`.

La opción `--drop` se usa para evitar inconsistencias si ya hubiera colecciones previas.

## 5) Comprobación de restauración de datos

### 5.1 Comprobar número de documentos

```bash
docker exec my-mongo-db mongosh --quiet --eval 'db.getSiblingDB("airbnb").listingsAndReviews.countDocuments()'
```

Resultado esperado: `5555`.

### 5.2 Inspección manual

```bash
docker exec -it my-mongo-db mongosh
```

Dentro de `mongosh`:

```javascript
use airbnb
show collections
db.listingsAndReviews.find().limit(3)
```

## 6) Restauración manual (si hace falta)

Solo si se necesita forzar restauración sin recrear volumen:

```bash
./restore-airbnb-backup.sh
```

## 7) Arranque del backend

Cuando ya está preparada la base:

```bash
docker compose up -d
```

La API queda en:

- `http://localhost:3000`

Variables opcionales:

- `PORT` (por defecto `3000`)
- `MONGO_URI` (por defecto `mongodb://localhost:27017`)
- `MONGO_DB_NAME` (por defecto `airbnb`)

## 8) Comprobaciones de endpoints con curl

Para este laboratorio no hace falta Postman; la comprobación oficial de endpoints se realiza con `curl`, cumpliendo así el requisito del enunciado sin depender de aplicaciones de terceros.

Además de poder realizar las comprobaciones con `curl`, de forma opcional se puede incluir un frontend minimalista para comprobar los endpoints desde el navegador en `http://localhost:3000`, de una manera más visual y atractiva. Esta opción no sustituye la validación oficial con terminal.

### 8.1 Listado (con filtro y paginación)

```bash
curl -s "http://localhost:3000/api/listings?country=Spain&page=1&pageSize=2"
```

Comprobaciones:

- devuelve un array de elementos,
- incluye `pagination` con `page`, `pageSize`, `total`, `totalPages`,
- respeta el filtro por país.

### 8.2 Detalle de una casa

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

Comprobaciones:

- devuelve campos de detalle (nombre, imagen, descripción, dirección, camas/baños),
- devuelve las últimas reseñas (si existen).

### 8.3 Alta de review

```bash
curl -s -X POST "http://localhost:3000/api/listings/65097600a74000a4a4a22696/reviews" \
  -H "Content-Type: application/json" \
  -d '{"name":"usuario","comments":"Review de prueba"}'
```

Comprobaciones:

- que crea la review,
- que la fecha la genera backend,
- que aparece en el detalle posterior de ese alojamiento.

### 8.4 Endpoints opcionales (feature/opcional)

Caso 1: usuario estándar (sin permisos de actualización)

1. Login como usuario estándar:

```bash
curl -s -X POST "http://localhost:3000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"usuario","password":"123"}'
```

Resultado esperado: respuesta `200` con `token` y `role: "user"`.

2. Intentar actualizar el detalle del mismo listing de ejemplo usando token de usuario:

```bash
curl -s -o /tmp/l4_user_forbidden.json -w "%{http_code}" \
  -X PUT "http://localhost:3000/api/listings/65097600a74000a4a4a22696" \
  -H "Authorization: Bearer lab4-token:usuario:user" \
  -H "Content-Type: application/json" \
  -d '{"description":"Intento de cambio desde usuario estándar"}'
```

Resultado esperado: `403` (el usuario estándar no tiene rol admin).

3. Recuperar el detalle para comprobar que no se ha aplicado el cambio:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

4. Desloguearse del frontend (si la comprobación se está haciendo en navegador) pulsando `Logout`.

Nota: en pruebas con `curl` no existe sesión persistida en servidor; basta con dejar de enviar el token de usuario y usar después el token de admin.

Caso 2: administrador (con permisos de actualización)

1. Login como administrador:

```bash
curl -s -X POST "http://localhost:3000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

Resultado esperado: respuesta `200` con `token` y `role: "admin"`.

2. Actualizar detalle del mismo listing con token admin:

```bash
curl -s -X PUT "http://localhost:3000/api/listings/65097600a74000a4a4a22696" \
  -H "Authorization: Bearer lab4-token:admin:admin" \
  -H "Content-Type: application/json" \
  -d '{"description":"Descripción opcional actualizada","address":{"street":"Calle de prueba 123"}}'
```

Resultado esperado: respuesta `200` con detalle actualizado.

3. Recuperar detalle para verificar que sí se aplicó el cambio:

```bash
curl -s "http://localhost:3000/api/listings/65097600a74000a4a4a22696"
```

Validación de seguridad adicional (sin token):

```bash
curl -s -o /tmp/l4_put_unauth.json -w "%{http_code}" \
  -X PUT "http://localhost:3000/api/listings/65097600a74000a4a4a22696" \
  -H "Content-Type: application/json" \
  -d '{"name":"Cambio sin autorizacion"}'
```

Resultado esperado: `401`.

## 9) Comprobación opcional en navegador (frontend minimalista)

Además de las comprobaciones oficiales con `curl`, se incluye un frontend opcional en `frontend/` para validar visualmente el flujo completo.

Pasos:

1. Levantar MongoDB:

```bash
docker compose up -d
```

2. Arrancar backend:

```bash
docker compose up -d
```

3. Abrir en navegador:

`http://localhost:3000`

Comprobaciones visuales recomendadas:

- buscar alojamientos por país y paginación,
- abrir detalle desde un elemento del listado,
- enviar una review y comprobar que se refleja en detalle.

### 9.1 Login / logout en frontend

El frontend muestra un bloque de credenciales de clase:

- usuario estándar: `usuario / 123`
- administrador: `admin / admin123`

Pasos de comprobación:

1. Abrir `http://localhost:3000`.
2. Verificar que inicialmente solo se muestra el bloque de login (sin acceso al resto de secciones).
3. Hacer login con `usuario / 123`.
4. Verificar que se habilitan las secciones de la aplicación.
5. Intentar actualizar un listing desde el bloque "Actualizar detalle".
6. Verificar que la API rechaza la operación (no rol admin).
7. Pulsar logout y verificar que se vuelve al modo login (secciones ocultas).
8. Hacer login con `admin / admin123`.
9. Repetir actualización de listing y verificar que se aplica correctamente.
10. Pulsar logout para cerrar sesión.

### 9.2 Actualizar y recuperar detalle desde frontend

Pasos:

1. En listado, pulsar "Ver detalle" sobre una casa.
2. Comprobar que se rellenan automáticamente `Listing ID` en:
   - bloque de reseñas,
   - bloque de actualización.
3. En "Actualizar detalle", introducir al menos un campo (por ejemplo `Resumen` o `Calle`).
4. Pulsar "Actualizar listing" (con sesión de admin activa).
5. Verificar:
   - respuesta JSON de actualización en pantalla,
   - detalle actualizado en el panel de detalle.

## 10) Comprobaciones de calidad técnica

### 10.1 Compilación TypeScript

```bash
cd backend
npm run build
```

### 10.2 Tests unitarios

```bash
cd backend
npm test
```

En esta fase se validan al menos helpers y mappers.

## 11) Limpieza del entorno

Parar servicios:

```bash
docker compose down
```

Reinicio limpio (elimina volumen y vuelve a restaurar en siguiente arranque):

```bash
docker compose down -v
docker compose up -d
```

---

Este README se puede actualizar al cierre de la parte obligatoria para dejar trazabilidad final de lo implementado punto por punto frente al enunciado.
