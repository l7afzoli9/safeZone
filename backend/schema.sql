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

CREATE TABLE IF NOT EXISTS reports (
  id VARCHAR(40) NOT NULL,
  zone_id VARCHAR(64) NOT NULL,
  area_type ENUM('neighborhood', 'street') NOT NULL DEFAULT 'neighborhood',
  area_id VARCHAR(96) NOT NULL,
  exact_lat DECIMAL(9, 6) NULL,
  exact_lng DECIMAL(9, 6) NULL,
  exact_location_label VARCHAR(180) NULL,
  incident_type ENUM('theft', 'harassment', 'suspicious_activity', 'other') NOT NULL,
  time_bucket ENUM('morning', 'afternoon', 'evening', 'night') NOT NULL,
  reporter_hash CHAR(64) NOT NULL,
  status ENUM('active', 'disputed', 'hidden', 'expired') NOT NULL DEFAULT 'active',
  confirm_count INT UNSIGNED NOT NULL DEFAULT 1,
  dispute_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  INDEX idx_reports_zone_created (zone_id, created_at),
  INDEX idx_reports_area_window (area_type, area_id, created_at),
  INDEX idx_reports_expires (expires_at, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS report_votes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  report_id VARCHAR(40) NOT NULL,
  voter_hash CHAR(64) NOT NULL,
  choice ENUM('confirm', 'dispute') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_report_voter (report_id, voter_hash),
  CONSTRAINT fk_report_votes_report
    FOREIGN KEY (report_id) REFERENCES reports (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
