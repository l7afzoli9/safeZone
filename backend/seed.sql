-- Sample seed data across Casablanca, Rabat, and Marrakech (18 records)

USE amin_safety;

INSERT INTO stations
  (osm_type, osm_id, name, name_ar, name_fr, type, operator, phone, opening_hours, city, latitude, longitude, is_active, last_verified)
VALUES
  ('way', 30100101, 'Préfecture de Police de Casablanca', 'ولاية أمن الدار البيضاء', 'Préfecture de Police de Casablanca', 'dgsn', 'DGSN', '+212522270019', '24/7', 'Casablanca', 33.584014, -7.629086, 1, '2026-11-15'),
  ('node', 30100102, 'Arrondissement de Police Maârif', 'الدائرة الأمنية المعاريف', 'Arrondissement de Police Maârif', 'dgsn', 'DGSN', '+212522254419', '24/7', 'Casablanca', 33.577800, -7.638200, 1, '2026-11-12'),
  ('node', 30100103, 'Arrondissement de Police Gauthier', 'الدائرة الأمنية غوتييه', 'Arrondissement de Police Gauthier', 'dgsn', 'DGSN', NULL, '24/7', 'Casablanca', 33.588900, -7.626100, 1, '2026-11-10'),
  ('node', 30100104, 'Arrondissement de Police Anfa', 'الدائرة الأمنية أنفا', 'Arrondissement de Police Anfa', 'dgsn', 'DGSN', '+212522361919', '24/7', 'Casablanca', 33.591200, -7.651500, 1, '2026-11-08'),
  ('node', 30100105, 'Arrondissement de Police Mers Sultan', 'الدائرة الأمنية مرس السلطان', 'Arrondissement de Police Mers Sultan', 'dgsn', 'DGSN', '+212522261919', '24/7', 'Casablanca', 33.579500, -7.611400, 1, '2026-11-05'),
  ('node', 30100106, '13ème Arrondissement de Police', 'الدائرة الأمنية 13', '13ème Arrondissement de Police', 'dgsn', 'DGSN', NULL, NULL, 'Casablanca', 33.575747, -7.651245, 1, NULL),
  ('way', 30100107, 'Commandement Régional Gendarmerie Royale Casablanca', 'القيادة الجهوية للدرك الملكي', 'Commandement Régional de la Gendarmerie Royale', 'gendarmerie', 'Gendarmerie Royale', '+212522291770', '24/7', 'Casablanca', 33.585430, -7.623845, 1, '2026-11-14'),
  ('node', 30100108, 'Brigade Gendarmerie Royale 2 Mars', 'سرية الدرك الملكي 2 مارس', 'Brigade Gendarmerie Royale 2 Mars', 'gendarmerie', 'Gendarmerie Royale', NULL, '24/7', 'Casablanca', 33.572909, -7.615520, 1, NULL),
  ('node', 30100109, 'Brigade Gendarmerie Royale Bouskoura', 'سرية الدرك الملكي بوسكورة', 'Brigade Gendarmerie Royale Bouskoura', 'gendarmerie', 'Gendarmerie Royale', '+212522334177', '24/7', 'Casablanca', 33.456782, -7.650599, 1, '2026-11-01'),
  ('node', 30100110, 'Poste de Surveillance Oasis', 'مركز مراقبة الواحة', 'Poste de Surveillance Oasis', 'unknown', NULL, NULL, '08:00-20:00', 'Casablanca', 33.555400, -7.632800, 1, NULL),

  ('way', 30200201, 'Commissariat Central de Rabat (Hassan)', 'المفوضية المركزية للشرطة الرباط', 'Commissariat Central de Rabat', 'dgsn', 'DGSN', '+212537701919', '24/7', 'Rabat', 34.018100, -6.835200, 1, '2026-11-10'),
  ('node', 30200202, 'Arrondissement de Police Agdal', 'الدائرة الأمنية أكدال', 'Arrondissement de Police Agdal', 'dgsn', 'DGSN', '+212537671919', '24/7', 'Rabat', 34.000500, -6.847100, 1, '2026-11-09'),
  ('node', 30200203, 'Arrondissement de Police Hay Riad', 'الدائرة الأمنية حي الرياض', 'Arrondissement de Police Hay Riad', 'dgsn', 'DGSN', NULL, '24/7', 'Rabat', 33.961200, -6.866800, 1, NULL),
  ('node', 30200204, 'Brigade Gendarmerie Royale Souissi', 'سرية الدرك الملكي السويسي', 'Brigade Gendarmerie Royale Souissi', 'gendarmerie', 'Gendarmerie Royale', '+212537751770', '24/7', 'Rabat', 33.972500, -6.824500, 1, '2026-11-03'),
  ('node', 30200205, 'Poste Sécurité Corniche Bouregreg', 'نقطة أمن كورنيش أبي رقراق', 'Poste Sécurité Corniche Bouregreg', 'unknown', NULL, NULL, NULL, 'Rabat', 34.027300, -6.823900, 1, NULL),

  ('way', 30300301, 'Préfecture de Police Marrakech (Guéliz)', 'ولاية أمن مراكش جيليز', 'Préfecture de Police de Marrakech (Guéliz)', 'dgsn', 'DGSN', '+212524431919', '24/7', 'Marrakech', 31.634600, -8.008300, 1, '2026-11-11'),
  ('node', 30300302, 'Arrondissement de Police Jemaa el-Fna', 'الدائرة الأمنية جامع الفنا', 'Arrondissement de Police Jemaa el-Fna', 'dgsn', 'DGSN', '+212524441919', '24/7', 'Marrakech', 31.625800, -7.989100, 1, NULL),
  ('node', 30300303, 'Brigade Gendarmerie Royale Palmeraie', 'سرية الدرك الملكي النخيل', 'Brigade Gendarmerie Royale Palmeraie', 'gendarmerie', 'Gendarmerie Royale', NULL, '24/7', 'Marrakech', 31.669100, -7.965200, 1, NULL)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  name_ar = VALUES(name_ar),
  name_fr = VALUES(name_fr),
  type = VALUES(type),
  operator = VALUES(operator),
  phone = VALUES(phone),
  opening_hours = VALUES(opening_hours),
  city = VALUES(city),
  latitude = VALUES(latitude),
  longitude = VALUES(longitude),
  is_active = VALUES(is_active);
