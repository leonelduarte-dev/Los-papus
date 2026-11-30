CREATE DATABASE IF NOT EXISTS bachereport
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bachereport;

CREATE TABLE IF NOT EXISTS usuarios (
  id_usuario BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  correo_electronico VARCHAR(190) NOT NULL,
  telefono VARCHAR(30) NULL,
  contraseña_hash VARCHAR(255) NOT NULL,
  rol ENUM('ciudadano', 'administrador') NOT NULL DEFAULT 'ciudadano',
  fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario),
  UNIQUE KEY uq_usuarios_correo (correo_electronico)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS estados_reportes (
  id_estado SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_estado VARCHAR(30) NOT NULL,
  descripcion VARCHAR(255) NULL,
  PRIMARY KEY (id_estado),
  UNIQUE KEY uq_estados_nombre (nombre_estado)
) ENGINE=InnoDB;

INSERT INTO estados_reportes (nombre_estado, descripcion) VALUES
  ('Pendiente', 'Reporte recibido y pendiente de revisión.'),
  ('En revisión', 'El reporte está siendo evaluado.'),
  ('En proceso', 'La reparación está en proceso.'),
  ('Reparado', 'La reparación fue completada.')
ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion);

CREATE TABLE IF NOT EXISTS reportes (
  id_reporte BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_usuario BIGINT UNSIGNED NULL,
  titulo VARCHAR(160) NOT NULL,
  descripcion TEXT NOT NULL,
  nivel_gravedad ENUM('bajo', 'medio', 'alto') NOT NULL DEFAULT 'medio',
  latitud DECIMAL(10,7) NOT NULL,
  longitud DECIMAL(10,7) NOT NULL,
  direccion VARCHAR(255) NULL,
  comunidad VARCHAR(100) NULL,
  fotografia VARCHAR(255) NULL,
  estado VARCHAR(30) NOT NULL DEFAULT 'Pendiente',
  fecha_reporte DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_reporte),
  KEY idx_reportes_usuario (id_usuario),
  KEY idx_reportes_estado_fecha (estado, fecha_reporte),
  KEY idx_reportes_gravedad (nivel_gravedad),
  CONSTRAINT fk_reportes_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuarios (id_usuario) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_reportes_estado FOREIGN KEY (estado)
    REFERENCES estados_reportes (nombre_estado) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_reportes_latitud CHECK (latitud >= -90 AND latitud <= 90),
  CONSTRAINT chk_reportes_longitud CHECK (longitud >= -180 AND longitud <= 180)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS historial_reportes (
  id_historial BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_reporte BIGINT UNSIGNED NOT NULL,
  id_administrador BIGINT UNSIGNED NOT NULL,
  estado_anterior VARCHAR(30) NOT NULL,
  estado_nuevo VARCHAR(30) NOT NULL,
  comentario VARCHAR(1000) NULL,
  fecha_cambio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_historial),
  KEY idx_historial_reporte_fecha (id_reporte, fecha_cambio),
  CONSTRAINT fk_historial_reporte FOREIGN KEY (id_reporte)
    REFERENCES reportes (id_reporte) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_historial_administrador FOREIGN KEY (id_administrador)
    REFERENCES usuarios (id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_historial_estado_anterior FOREIGN KEY (estado_anterior)
    REFERENCES estados_reportes (nombre_estado) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_historial_estado_nuevo FOREIGN KEY (estado_nuevo)
    REFERENCES estados_reportes (nombre_estado) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS comentarios (
  id_comentario BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_reporte BIGINT UNSIGNED NOT NULL,
  id_usuario BIGINT UNSIGNED NULL,
  nombre_autor VARCHAR(60) NULL,
  comentario VARCHAR(500) NOT NULL,
  fecha_comentario DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_comentario),
  KEY idx_comentarios_reporte_fecha (id_reporte, fecha_comentario),
  CONSTRAINT fk_comentarios_reporte FOREIGN KEY (id_reporte)
    REFERENCES reportes (id_reporte) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_comentarios_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuarios (id_usuario) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;
