# BacheReport API

API REST de BacheReport, compatible con el frontend React/Vite de este repositorio. La API no genera ni cambia interfaces. Los reportes y comentarios siguen admitiendo participación sin cuenta, como en la interfaz actual; registro/login habilitan perfiles, propiedad de reportes y endpoints privados.

## Requisitos

- Node.js 18 o posterior y npm
- MySQL 8.0 o posterior

## Instalación

Desde la carpeta del proyecto:

1. Crear las tablas importando `backend/database.sql` en MySQL (por ejemplo, `mysql -u root -p < backend/database.sql`).
2. Copiar `backend/.env.example` como `backend/.env`, configurar usuario y contraseña de MySQL y reemplazar `JWT_SECRET` por una cadena aleatoria de al menos 32 caracteres.
3. Ejecutar `npm install` desde `backend/`.
4. Iniciar el servicio con `npm run dev` (desarrollo) o `npm start` (producción).
5. Iniciar el frontend desde la raíz con `npm run dev`. Vite reenvía `/api` y `/uploads` al backend en `localhost:3001`.

Si frontend y API se alojan en distintos dominios, definir `FRONTEND_ORIGINS` con los orígenes permitidos, separados por comas, y `PUBLIC_BASE_URL` con la URL pública de la API. Configurar `VITE_API_URL` en el frontend para apuntar a esa URL más `/api`.

La API verifica su conexión MySQL en `GET /api/health`. Para crear el primer administrador, registrar una cuenta normalmente y promoverla directamente en MySQL usando el correo verificado:

```sql
UPDATE usuarios SET rol = 'administrador' WHERE correo_electronico = 'admin@ejemplo.mx';
```

El registro público solo crea cuentas `ciudadano`; nunca acepta el rol del cliente.

## Endpoints

Los cuerpos JSON usan `application/json`, salvo crear/editar reportes con fotos, que usan `multipart/form-data` y un campo opcional `fotografia` (JPG, PNG o WebP; máximo 2 MB). Para rutas privadas, enviar `Authorization: Bearer <token>`.

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/registro` | Público |
| POST | `/api/auth/login` | Público |
| POST | `/api/auth/logout` | Sesión requerida; el cliente elimina su token |
| GET, PUT | `/api/auth/perfil` | Sesión requerida |
| GET, POST | `/api/reportes` | Lectura pública; creación pública o con sesión |
| GET | `/api/reportes/usuario/mis-reportes` | Sesión requerida |
| GET, PUT, DELETE | `/api/reportes/:id` | Lectura pública; cambios por propietario/admin |
| GET, POST | `/api/reportes/:id/comentarios` | Público |
| GET | `/api/reportes/:id/historial` | Público |
| GET | `/api/admin/reportes` | Administrador |
| PUT | `/api/admin/reportes/:id/estado` | Administrador |
| GET | `/api/admin/estadisticas` | Administrador |
| GET | `/api/admin/usuarios` | Administrador |
| GET | `/api/health` | Público |

### Formatos

Registro: `{"nombre":"Ana","apellido":"López","correo_electronico":"ana@example.mx","telefono":"6970000000","contraseña":"UnaClaveSegura123"}`.

Login responde `{ "user": {...}, "token": "..." }`. El frontend guarda el token de forma segura conforme a su aplicación y lo envía como Bearer; logout es stateless y requiere que el cliente lo elimine.

Crear reporte usa `titulo`, `descripcion`, `nivel_gravedad` (`bajo`, `medio`, `alto`), `latitud`, `longitud`, `direccion`, `comunidad` y opcionalmente `fotografia`. La respuesta devuelve `report` con campos normalizados y alias `street`, `community`, `description`, `status`, `location`, `image`, `createdAt` y `comments` para el frontend vigente. El `id` numérico también admite el formato visual `BA-000123` en parámetros.

Ejemplo de creación:

```bash
curl -X POST http://localhost:3001/api/reportes \
  -F "titulo=Blvd. 16 de Septiembre" \
  -F "descripcion=Bache profundo frente a la plaza; dificulta el paso." \
  -F "nivel_gravedad=alto" \
  -F "latitud=25.365" -F "longitud=-108.155" \
  -F "direccion=Blvd. 16 de Septiembre" -F "comunidad=Angostura Centro" \
  -F "fotografia=@./bache.jpg"
```

Respuesta (abreviada):

```json
{
  "report": {
    "id": 123,
    "code": "BA-000123",
    "street": "Blvd. 16 de Septiembre",
    "community": "Angostura Centro",
    "status": "Pendiente",
    "image": "http://localhost:3001/uploads/archivo-aleatorio.jpg",
    "comments": []
  }
}
```

Cambio de estado:

```json
PUT /api/admin/reportes/123/estado
{"estado":"En proceso","comentario":"Cuadrilla asignada"}
```

Estadísticas: `{ "total_reportes": 12, "por_estado": [{"estado":"Pendiente","cantidad":4}], "por_gravedad": [{"nivel_gravedad":"alto","cantidad":3}] }`.

Agregar comentario: `POST /api/reportes/123/comentarios` con `{"nombre_autor":"Vecino/a","comentario":"Se encuentra frente a la escuela."}`.

## Operación

- Proteger `.env` y `uploads/` contra publicación del repositorio; respaldar MySQL y las fotografías.
- La cuenta de administrador se asigna fuera del registro público.
- La API limita archivos fotográficos a 2 MB y formatos JPG, PNG y WebP. CORS solo acepta los orígenes configurados.
- Los reportes/comentarios anónimos tienen `id_usuario` nulo para conservar el comportamiento actual del frontend.
