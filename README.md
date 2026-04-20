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

# crear mongoose desde obligatorio
git checkout feature/obligatorio
git checkout -b feature/mongoose
git push -u origin feature/mongoose
```

### 3.2 Flujo para comprobar el ejercicio (revisión)

Para revisar la práctica no es necesario crear ramas ni hacer `push`; solo hay que cambiar de rama y ejecutar comprobaciones.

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

Paso 2: situarse en `feature/opcional` (cuando esté implementada).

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

3. Validar con `curl` las funcionalidades opcionales que se implementen.

4. Ejecutar build y tests:

```bash
cd backend
npm run build
npm test
```

Paso 3: situarse en `feature/mongoose` (cuando esté implementada).

```bash
git checkout feature/mongoose
```

Comprobaciones en esta rama:

1. Cambiar de rama:

```bash
git checkout feature/mongoose
```

2. Levantar entorno:

```bash
docker compose up -d
```

3. Repetir comprobaciones funcionales con `curl` (listado, detalle, alta de review).

4. Ejecutar build y tests:

```bash
cd backend
npm run build
npm test
```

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
