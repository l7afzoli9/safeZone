import fs from 'node:fs';
import path from 'node:path';

const INPUT_PATH = path.resolve(process.cwd(), 'data', 'raw', 'casablanca_poi.geojson');
const OUTPUT_PATH = path.resolve(process.cwd(), 'public', 'data', 'pois.json');

function round5(n) {
  return Math.round(n * 1e5) / 1e5;
}

function averageCoords(coords) {
  let sumLng = 0;
  let sumLat = 0;
  let count = 0;
  for (const pt of coords) {
    if (Array.isArray(pt) && pt.length >= 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1])) {
      sumLng += pt[0];
      sumLat += pt[1];
      count += 1;
    }
  }
  return count > 0 ? [sumLng / count, sumLat / count] : null;
}

function getCentroid(geometry) {
  if (!geometry || !geometry.type || !geometry.coordinates) return null;
  const { type, coordinates } = geometry;
  if (type === 'Point') {
    if (Array.isArray(coordinates) && coordinates.length >= 2) {
      return [coordinates[0], coordinates[1]];
    }
    return null;
  }
  if (type === 'LineString') {
    return averageCoords(coordinates);
  }
  if (type === 'Polygon') {
    return Array.isArray(coordinates[0]) ? averageCoords(coordinates[0]) : null;
  }
  if (type === 'MultiPolygon') {
    const allPts = [];
    for (const poly of coordinates) {
      if (Array.isArray(poly) && Array.isArray(poly[0])) {
        allPts.push(...poly[0]);
      }
    }
    return averageCoords(allPts);
  }
  return null;
}

function buildOsmId(feature, fallbackIndex) {
  const rawId = feature.id ?? feature.properties?.['@id'] ?? feature.properties?.id;
  if (typeof rawId === 'string' && rawId.includes('/')) {
    const [osmType, osmNum] = rawId.split('/');
    const prefix = osmType.trim().charAt(0).toLowerCase() || 'n';
    return `osm-${prefix}${osmNum.trim()}`;
  }
  if (typeof rawId === 'number' || typeof rawId === 'string') {
    return `osm-n${String(rawId).trim()}`;
  }
  return `osm-n${fallbackIndex}`;
}

function buildSamplePois() {
  return [
    // Hospitals (5)
    { id: 'osm-w100001', category: 'hospital', subtype: 'public', name: 'CHU Ibn Rochd', name_ar: 'المركز الاستشفائي الجامعي ابن رشد', lat: 33.58361, lng: -7.62139, address: '1 Rue des Hôpitaux, Casablanca' },
    { id: 'osm-w100002', category: 'hospital', subtype: 'public', name: 'Hôpital Mohammed V', name_ar: 'مستشفى محمد الخامس', lat: 33.59194, lng: -7.57583, address: 'Hay Mohammadi, Casablanca' },
    { id: 'osm-w100003', category: 'hospital', subtype: 'public', name: 'Hôpital Al Hassani', name_ar: 'مستشفى الحسني', lat: 33.55389, lng: -7.66944, address: 'Hay Hassani, Casablanca' },
    { id: 'osm-w100004', category: 'hospital', name: 'Hôpital Cheikh Khalifa', name_ar: 'مستشفى الشيخ خليفة', lat: 33.54194, lng: -7.66806, address: 'Boul. Mohammed Taïeb Naciri, Casablanca' },
    { id: 'osm-w100005', category: 'hospital', subtype: 'public', name: 'Hôpital Moulay Youssef', name_ar: 'مستشفى مولاي يوسف', lat: 33.59722, lng: -7.63889, address: 'Boulevard Moulay Youssef, Casablanca' },
    // Mosques (5)
    { id: 'osm-w200001', category: 'mosque', name: 'Mosquée Hassan II', name_ar: 'مسجد الحسن الثاني', lat: 33.60861, lng: -7.63278, address: 'Boulevard de la Corniche, Casablanca' },
    { id: 'osm-w200002', category: 'mosque', name: 'Mosquée Al Mohammadi', name_ar: 'المسجد المحمدي', lat: 33.57583, lng: -7.60333, address: 'Quartier Habous, Casablanca' },
    { id: 'osm-w200003', category: 'mosque', name: 'Mosquée Chleuh', name_ar: 'مسجد الشلوح', lat: 33.60083, lng: -7.61972, address: 'Ancienne Médina, Casablanca' },
    { id: 'osm-w200004', category: 'mosque', name: 'Mosquée Ould El Hamra', name_ar: 'مسجد ولد الحمراء', lat: 33.59889, lng: -7.61694, address: 'Rue de la Mosquée, Ancienne Médina' },
    { id: 'osm-w200005', category: 'mosque', name: 'Mosquée Al Qods', name_ar: 'مسجد القدس', lat: 33.58806, lng: -7.58917, address: 'Roches Noires, Casablanca' },
    // Churches (5)
    { id: 'osm-w300001', category: 'church', name: 'Église Notre-Dame de Lourdes', name_ar: 'كنيسة سيدة لورد', lat: 33.58556, lng: -7.61528, address: 'Rond-Point d’Europe, Casablanca' },
    { id: 'osm-w300002', category: 'church', name: 'Cathédrale du Sacré-Cœur', name_ar: 'كاتدرائية القلب المقدس', lat: 33.59083, lng: -7.62444, address: 'Boulevard Rachidi, Casablanca' },
    { id: 'osm-w300003', category: 'church', name: 'Église Saint-Jean l’Évangéliste', name_ar: 'كنيسة القديس يوحنا', lat: 33.58861, lng: -7.62639, address: 'Rue de l’Église, Casablanca' },
    { id: 'osm-w300004', category: 'church', name: 'Église Saint-François d’Assise', name_ar: 'كنيسة القديس فرنسيس', lat: 33.59361, lng: -7.60417, address: 'Belvédère, Casablanca' },
    { id: 'osm-w300005', category: 'church', name: 'Église orthodoxe russe de Casablanca', name_ar: 'الكنيسة الأرثوذكسية الروسية', lat: 33.58389, lng: -7.62917, address: 'Quartier Gauthier, Casablanca' },
  ];
}

function main() {
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });

  let raw = null;
  if (fs.existsSync(INPUT_PATH)) {
    const content = fs.readFileSync(INPUT_PATH, 'utf8').trim();
    if (content) {
      try {
        raw = JSON.parse(content);
      } catch {
        raw = null;
      }
    }
  }

  if (!raw) {
    const samplePois = buildSamplePois();
    const payload = {
      _sample: true,
      generated_at: new Date().toISOString(),
      pois: samplePois,
    };
    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2), 'utf8');
    console.warn(`[convert-pois] WARNING: Input file missing or empty/invalid at ${INPUT_PATH}`);
    console.warn('[convert-pois] Generated SAMPLE data (_sample: true).');
    console.log('[convert-pois] Counts: hospital=5, mosque=5, church=5, skipped=0');
    return;
  }

  const features = Array.isArray(raw?.features) ? raw.features : [];
  const pois = [];
  const counts = { hospital: 0, mosque: 0, church: 0 };
  let skipped = 0;

  for (let i = 0; i < features.length; i += 1) {
    const feature = features[i];
    const tags = feature?.properties ?? {};
    let category = null;
    let subtype;

    if (tags.amenity === 'hospital') {
      category = 'hospital';
      if (tags['operator:type'] === 'public') {
        subtype = 'public';
      }
    } else if (tags.amenity === 'place_of_worship') {
      if (tags.religion === 'muslim') {
        category = 'mosque';
      } else if (tags.religion === 'christian') {
        category = 'church';
      }
    }

    if (!category) {
      skipped += 1;
      continue;
    }

    const name = (tags['name:fr'] ?? tags.name ?? '').trim();
    if (!name) {
      skipped += 1;
      continue;
    }

    const pt = getCentroid(feature.geometry);
    if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) {
      skipped += 1;
      continue;
    }

    const record = {
      id: buildOsmId(feature, i + 1),
      category,
      ...(subtype ? { subtype } : {}),
      name,
      ...(tags['name:ar'] && String(tags['name:ar']).trim()
        ? { name_ar: String(tags['name:ar']).trim() }
        : {}),
      lat: round5(pt[1]),
      lng: round5(pt[0]),
      ...(tags['addr:full'] || tags['addr:street']
        ? { address: String(tags['addr:full'] ?? tags['addr:street']).trim() }
        : {}),
    };

    pois.push(record);
    counts[category] += 1;
  }

  const payload = {
    _sample: false,
    generated_at: new Date().toISOString(),
    pois,
  };
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2), 'utf8');
  console.log(
    `[convert-pois] Counts: hospital=${counts.hospital}, mosque=${counts.mosque}, church=${counts.church}, skipped=${skipped}`
  );
}

main();
