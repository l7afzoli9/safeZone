-- Amin Community Safety — Police & Gendarmerie Stations Schema (MySQL 8+)

CREATE DATABASE IF NOT EXISTS amin_safety
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE amin_safety;

CREATE TABLE IF NOT EXISTS stations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  osm_type ENUM('node', 'way', 'relation') NOT NULL,
  osm_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(255) NOT NULL,
  name_ar VARCHAR(255) NULL,
  name_fr VARCHAR(255) NULL,
  type ENUM('dgsn', 'gendarmerie', 'unknown') NOT NULL DEFAULT 'unknown',
  operator VARCHAR(255) NULL,
  phone VARCHAR(64) NULL,
  opening_hours VARCHAR(255) NULL,
  city VARCHAR(120) NOT NULL DEFAULT '',
  latitude DECIMAL(9, 6) NOT NULL,
  longitude DECIMAL(9, 6) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_verified DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_stations_osm (osm_type, osm_id),
  INDEX idx_stations_city (city),
  INDEX idx_stations_lat_lng (latitude, longitude),
  INDEX idx_stations_active_city (is_active, city)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS station_flags (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  station_id BIGINT UNSIGNED NULL,
  flag_type ENUM('wrong_info', 'closed', 'missing') NOT NULL,
  city VARCHAR(120) NULL,
  note VARCHAR(280) NULL,
  approx_lat DECIMAL(6, 2) NULL,
  approx_lng DECIMAL(6, 2) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('new', 'reviewed', 'resolved') NOT NULL DEFAULT 'new',
  PRIMARY KEY (id),
  INDEX idx_flags_status_created (status, created_at),
  CONSTRAINT fk_station_flags_station
    FOREIGN KEY (station_id) REFERENCES stations (id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
