# Bache Report Angostura

Aplicación React para registrar y consultar reportes comunitarios de baches en Angostura, Sinaloa, conectada al backend Express/MySQL incluido en `backend/`.

## Requisitos

- Node.js 18 o posterior
- npm
- MySQL 8 o posterior (para ejecutar el backend)

## Iniciar en desarrollo

Primero configura y arranca el backend siguiendo [backend/README.md](./backend/README.md). Después, desde la raíz:

```bash
npm install
npm run dev
```

## Compilar

```bash
npm run build
npm run preview
```

El frontend envía reportes, fotos y comentarios a la API; las coordenadas pueden obtenerse por GPS o escribirse manualmente. El mapa usa Leaflet y OpenStreetMap y requiere conexión a internet para mostrar el mapa base. El frontend actual no incluye pantallas de registro/login, pero la API proporciona autenticación para futuras interfaces y operaciones protegidas. Esta iniciativa no representa un canal oficial del Ayuntamiento.
