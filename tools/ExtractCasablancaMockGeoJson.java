import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.onthegomap.planetiler.reader.osm.OsmElement;
import com.onthegomap.planetiler.reader.osm.OsmInputFile;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.*;
import org.locationtech.jts.geom.*;
import org.locationtech.jts.operation.linemerge.LineMerger;
import org.locationtech.jts.operation.polygonize.Polygonizer;
import org.locationtech.jts.simplify.DouglasPeuckerSimplifier;

/**
 * Reproducible OSM -> GeoJSON extractor for Amin's Casablanca mock overlays.
 *
 * Reads the local Geofabrik `morocco-latest.osm.pbf` snapshot used to build `casablanca-v1.pmtiles`:
 * - Extracts all 16 OSM `admin_level=10` Casablanca arrondissement polygons (`public/mock/neighborhoods.geojson`).
 * - Extracts and merges named central arterials clipped to central Casablanca (`public/mock/streets.geojson`).
 * - Prints coordinates/centroids and SHA-256 digests so downstream synthetic JSON tables align cleanly.
 *
 * Usage:
 *   java -Xmx2g -cp path/to/planetiler.jar tools/ExtractCasablancaMockGeoJson.java \
 *     --pbf=%TEMP%\amin-map-build\morocco-latest.osm.pbf \
 *     --out=public/mock
 */
public class ExtractCasablancaMockGeoJson {

  // Full Greater Casablanca bounds matching `casablanca-v1.pmtiles`
  private static final double FULL_MIN_LON = -7.82;
  private static final double FULL_MIN_LAT = 33.36;
  private static final double FULL_MAX_LON = -7.42;
  private static final double FULL_MAX_LAT = 33.65;

  // Central urban core for street arterial overlays
  private static final double CORE_MIN_LON = -7.658;
  private static final double CORE_MIN_LAT = 33.564;
  private static final double CORE_MAX_LON = -7.590;
  private static final double CORE_MAX_LAT = 33.602;

  private static final int STREET_CAP = 16;
  private static final double POLY_SIMPLIFY_DEG = 0.00045;
  private static final double LINE_SIMPLIFY_DEG = 0.00004;
  private static final Set<String> ARTERIAL_CLASSES =
      Set.of("trunk", "primary", "secondary", "tertiary");

  private static final Map<Long, String> REL_TO_ZONE_ID = Map.ofEntries(
      Map.entry(2801287L, "z_cas_anfa"),
      Map.entry(2801474L, "z_cas_maarif"),
      Map.entry(4743250L, "z_cas_sidi_belyout"),
      Map.entry(2801453L, "z_cas_mers_sultan"),
      Map.entry(2801452L, "z_cas_al_fida"),
      Map.entry(2801442L, "z_cas_ain_chock"),
      Map.entry(2801343L, "z_cas_hay_hassani"),
      Map.entry(2801457L, "z_cas_roches_noires"),
      Map.entry(2801460L, "z_cas_ain_sebaa"),
      Map.entry(2801458L, "z_cas_hay_mohammadi"),
      Map.entry(2801410L, "z_cas_ben_msick"),
      Map.entry(2801415L, "z_cas_sbata"),
      Map.entry(2801406L, "z_cas_sidi_othmane"),
      Map.entry(2801402L, "z_cas_moulay_rachid"),
      Map.entry(2801372L, "z_cas_sidi_moumen"),
      Map.entry(2801461L, "z_cas_sidi_bernoussi")
  );

  private static String tagStr(Map<String, Object> tags, String key) {
    Object val = tags.get(key);
    return val == null ? null : val.toString().trim();
  }

  private static String stripArrondissementFr(String raw) {
    if (raw == null) return "";
    return raw
        .replaceFirst("^Arrondissement d['’]\\s*", "")
        .replaceFirst("^Arrondissement des\\s+", "")
        .replaceFirst("^Arrondissement du\\s+", "")
        .replaceFirst("^Arrondissement de\\s+", "")
        .replace("Roches noires", "Roches Noires")
        .trim();
  }

  private static String stripArrondissementAr(String raw) {
    if (raw == null) return "";
    return raw.replaceFirst("^مقاطعة\\s+", "").trim();
  }

  private static String cleanStreetArabicName(String raw) {
    if (raw == null) return "";
    String cleaned = raw.replaceFirst("^[A-Za-z0-9\\s\\-'’.]+(?=\\p{InArabic})", "").trim();
    return cleaned.isEmpty() ? raw.trim() : cleaned;
  }

  private static double round5(double val) {
    return Math.round(val * 100_000.0) / 100_000.0;
  }

  private static String slugify(String s) {
    String normalized = java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFD)
        .replaceAll("\\p{M}+", "")
        .toLowerCase(Locale.ROOT)
        .replaceAll("[^a-z0-9]+", "_")
        .replaceAll("^_+|_+$", "");
    return "st_cas_" + normalized;
  }

  private static List<List<Double>> coordsToRing(Coordinate[] coords) {
    List<List<Double>> pts = new ArrayList<>(coords.length);
    for (Coordinate c : coords) {
      pts.add(List.of(round5(c.x), round5(c.y)));
    }
    if (!pts.isEmpty() && !pts.get(0).equals(pts.get(pts.size() - 1))) {
      pts.add(pts.get(0));
    }
    return pts;
  }

  private static List<List<Double>> coordsToLine(Coordinate[] coords) {
    List<List<Double>> pts = new ArrayList<>(coords.length);
    for (Coordinate c : coords) {
      pts.add(List.of(round5(c.x), round5(c.y)));
    }
    return pts;
  }

  private static String sha256Hex(Path p) throws Exception {
    byte[] bytes = Files.readAllBytes(p);
    byte[] digest = MessageDigest.getInstance("SHA-256").digest(bytes);
    StringBuilder sb = new StringBuilder();
    for (byte b : digest) sb.append(String.format("%02x", b));
    return sb.toString();
  }

  public static void main(String[] args) throws Exception {
    Path pbfPath = Path.of(System.getenv().getOrDefault("TEMP", "."), "amin-map-build", "morocco-latest.osm.pbf");
    Path outDir = Path.of("public", "mock");
    for (String a : args) {
      if (a.startsWith("--pbf=")) pbfPath = Path.of(a.substring("--pbf=".length()));
      if (a.startsWith("--out=")) outDir = Path.of(a.substring("--out=".length()));
    }
    Files.createDirectories(outDir);

    // 1. Collect node IDs inside Greater Casablanca bounds
    Set<Long> casaNodes = new HashSet<>(800_000);
    try (var src = OsmInputFile.readFrom(pbfPath)) {
      src.forEachBlock(block -> {
        for (OsmElement el : block.decodeElements()) {
          if (el instanceof OsmElement.Node n) {
            double lon = n.lon(), lat = n.lat();
            if (lon >= FULL_MIN_LON && lon <= FULL_MAX_LON && lat >= FULL_MIN_LAT && lat <= FULL_MAX_LAT) {
              synchronized (casaNodes) { casaNodes.add(n.id()); }
            }
          }
        }
      });
    }

    // 2. Collect the 16 admin_level=10 relation member ways + named central arterial ways
    Map<Long, OsmElement.Relation> rels = new LinkedHashMap<>();
    Set<Long> neededWays = new HashSet<>();
    List<OsmElement.Way> rawStreetWays = new ArrayList<>();
    Set<Long> neededNodes = new HashSet<>();

    try (var src = OsmInputFile.readFrom(pbfPath)) {
      src.forEachBlock(block -> {
        for (OsmElement el : block.decodeElements()) {
          if (el instanceof OsmElement.Relation r) {
            if (REL_TO_ZONE_ID.containsKey(r.id())) {
              synchronized (rels) {
                rels.put(r.id(), r);
                for (var m : r.members()) {
                  if (m.type() == OsmElement.Type.WAY) neededWays.add(m.ref());
                }
              }
            }
          } else if (el instanceof OsmElement.Way w) {
            String hw = tagStr(w.tags(), "highway");
            String nFr = tagStr(w.tags(), "name:fr");
            String nAr = tagStr(w.tags(), "name:ar");
            if (hw != null && ARTERIAL_CLASSES.contains(hw) && nFr != null && nAr != null) {
              var nds = w.nodes();
              boolean touchesCasa = false;
              for (int i = 0; i < nds.size(); i++) {
                if (casaNodes.contains(nds.get(i))) { touchesCasa = true; break; }
              }
              if (touchesCasa) {
                synchronized (rawStreetWays) {
                  rawStreetWays.add(w);
                  for (int i = 0; i < nds.size(); i++) neededNodes.add(nds.get(i));
                }
              }
            }
          }
        }
      });
    }

    Map<Long, OsmElement.Way> adminWayMap = new HashMap<>();
    try (var src = OsmInputFile.readFrom(pbfPath)) {
      src.forEachBlock(block -> {
        for (OsmElement el : block.decodeElements()) {
          if (el instanceof OsmElement.Way w && neededWays.contains(w.id())) {
            synchronized (adminWayMap) {
              adminWayMap.put(w.id(), w);
              var nds = w.nodes();
              for (int i = 0; i < nds.size(); i++) neededNodes.add(nds.get(i));
            }
          }
        }
      });
    }

    Map<Long, Coordinate> nodeCoords = new HashMap<>(neededNodes.size() * 2);
    try (var src = OsmInputFile.readFrom(pbfPath)) {
      src.forEachBlock(block -> {
        for (OsmElement el : block.decodeElements()) {
          if (el instanceof OsmElement.Node n && neededNodes.contains(n.id())) {
            synchronized (nodeCoords) { nodeCoords.put(n.id(), new Coordinate(n.lon(), n.lat())); }
          }
        }
      });
    }

    GeometryFactory gf = new GeometryFactory();
    Polygon coreClipBox = (Polygon) gf.toGeometry(
        new Envelope(CORE_MIN_LON, CORE_MAX_LON, CORE_MIN_LAT, CORE_MAX_LAT));

    // 3. Build 16 simplified neighborhood polygons + interior centers
    Map<String, Polygon> zonePolygons = new LinkedHashMap<>();
    List<Map<String, Object>> neighborhoodFeatures = new ArrayList<>();
    List<Map<String, Object>> metaSummaryZones = new ArrayList<>();

    List<OsmElement.Relation> sortedRels = rels.values().stream()
        .sorted(Comparator.comparing(r -> stripArrondissementFr(tagStr(r.tags(), "name:fr"))))
        .toList();

    for (var r : sortedRels) {
      String id = REL_TO_ZONE_ID.get(r.id());
      String nameFr = stripArrondissementFr(tagStr(r.tags(), "name:fr"));
      String nameAr = stripArrondissementAr(tagStr(r.tags(), "name:ar"));

      Polygonizer polygonizer = new Polygonizer();
      for (var m : r.members()) {
        if (m.type() != OsmElement.Type.WAY || "inner".equals(m.role())) continue;
        var w = adminWayMap.get(m.ref());
        if (w == null) continue;
        List<Coordinate> pts = new ArrayList<>(w.nodes().size());
        for (int i = 0; i < w.nodes().size(); i++) {
          Coordinate c = nodeCoords.get(w.nodes().get(i));
          if (c != null) pts.add(c);
        }
        if (pts.size() >= 2) {
          polygonizer.add(gf.createLineString(pts.toArray(Coordinate[]::new)));
        }
      }

      @SuppressWarnings("unchecked")
      Collection<Polygon> polys = polygonizer.getPolygons();
      Polygon largest = polys.stream()
          .max(Comparator.comparingDouble(Polygon::getArea))
          .orElseThrow(() -> new IllegalStateException("No closed polygon built for rel/" + r.id()));

      Geometry simplified = DouglasPeuckerSimplifier.simplify(largest, POLY_SIMPLIFY_DEG);
      Polygon poly = (simplified instanceof Polygon p && p.isValid() && !p.isEmpty())
          ? p
          : largest;

      // Ensure exterior ring only (normalized orientation) for consistent GeoJSON Polygon
      Coordinate[] extCoords = poly.getExteriorRing().getCoordinates();
      zonePolygons.put(id, poly);

      Point centerPt = poly.getInteriorPoint();
      Map<String, Object> props = new LinkedHashMap<>();
      props.put("id", id);
      props.put("name_ar", nameAr);
      props.put("name_fr", nameFr);

      Map<String, Object> geom = new LinkedHashMap<>();
      geom.put("type", "Polygon");
      geom.put("coordinates", List.of(coordsToRing(extCoords)));

      Map<String, Object> feat = new LinkedHashMap<>();
      feat.put("type", "Feature");
      feat.put("properties", props);
      feat.put("geometry", geom);
      neighborhoodFeatures.add(feat);

      Map<String, Object> meta = new LinkedHashMap<>();
      meta.put("id", id);
      meta.put("relId", r.id());
      meta.put("name_fr", nameFr);
      meta.put("name_ar", nameAr);
      meta.put("center_lat_lng", List.of(round5(centerPt.getY()), round5(centerPt.getX())));
      meta.put("vertices", extCoords.length);
      metaSummaryZones.add(meta);
    }

    // 4. Clip & merge central arterials by French road name
    record RawRoadSeg(String nameFr, String nameAr, String hwClass, LineString geom) {}
    Map<String, List<RawRoadSeg>> byRoadName = new LinkedHashMap<>();

    for (var w : rawStreetWays) {
      String nFr = tagStr(w.tags(), "name:fr");
      String nAr = tagStr(w.tags(), "name:ar");
      String hw = tagStr(w.tags(), "highway");
      List<Coordinate> pts = new ArrayList<>(w.nodes().size());
      for (int i = 0; i < w.nodes().size(); i++) {
        Coordinate c = nodeCoords.get(w.nodes().get(i));
        if (c != null) pts.add(c);
      }
      if (pts.size() < 2) continue;
      LineString line = gf.createLineString(pts.toArray(Coordinate[]::new));
      if (!coreClipBox.intersects(line)) continue;
      Geometry clipped = line.intersection(coreClipBox);
      for (int gi = 0; gi < clipped.getNumGeometries(); gi++) {
        Geometry part = clipped.getGeometryN(gi);
        if (part instanceof LineString ls && ls.getNumPoints() >= 2) {
          byRoadName.computeIfAbsent(nFr, k -> new ArrayList<>()).add(new RawRoadSeg(nFr, nAr, hw, ls));
        }
      }
    }

    record MergedArterial(String id, String nameFr, String nameAr, String neighborhoodId, double lengthDeg, LineString line) {}
    List<MergedArterial> mergedCandidates = new ArrayList<>();

    for (var entry : byRoadName.entrySet()) {
      List<RawRoadSeg> segs = entry.getValue();
      LineMerger merger = new LineMerger();
      for (var seg : segs) merger.add(seg.geom());
      @SuppressWarnings("unchecked")
      Collection<LineString> mergedLines = merger.getMergedLineStrings();
      LineString bestLine = mergedLines.stream()
          .max(Comparator.comparingDouble(LineString::getLength))
          .orElse(null);
      if (bestLine == null || bestLine.getLength() < 0.008) continue; // ~850m minimum inside core bbox

      Geometry simp = DouglasPeuckerSimplifier.simplify(bestLine, LINE_SIMPLIFY_DEG);
      LineString finalLine = (simp instanceof LineString ls && ls.getNumPoints() >= 2) ? ls : bestLine;

      // Prefer pure Arabic name:ar tag; strip accidental Latin prefixes when present
      String nameAr = segs.stream()
          .map(RawRoadSeg::nameAr)
          .filter(a -> a != null && !a.matches(".*[A-Za-z]{4,}.*"))
          .findFirst()
          .orElseGet(() -> cleanStreetArabicName(segs.get(0).nameAr()));

      // Match neighborhood containing largest overlap with this merged line
      String bestNeighId = "z_cas_maarif";
      double bestOverlap = -1;
      for (var zp : zonePolygons.entrySet()) {
        double overlap = zp.getValue().intersection(finalLine).getLength();
        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          bestNeighId = zp.getKey();
        }
      }

      mergedCandidates.add(new MergedArterial(
          slugify(entry.getKey()),
          entry.getKey(),
          nameAr,
          bestNeighId,
          finalLine.getLength(),
          finalLine
      ));
    }

    List<MergedArterial> cappedStreets = mergedCandidates.stream()
        .sorted(Comparator.comparingDouble(MergedArterial::lengthDeg).reversed())
        .limit(STREET_CAP)
        .sorted(Comparator.comparing(MergedArterial::nameFr))
        .toList();

    List<Map<String, Object>> streetFeatures = new ArrayList<>();
    for (var st : cappedStreets) {
      Map<String, Object> props = new LinkedHashMap<>();
      props.put("id", st.id());
      props.put("name_ar", st.nameAr());
      props.put("name_fr", st.nameFr());
      props.put("neighborhood_id", st.neighborhoodId());

      Map<String, Object> geom = new LinkedHashMap<>();
      geom.put("type", "LineString");
      geom.put("coordinates", coordsToLine(st.line().getCoordinates()));

      Map<String, Object> feat = new LinkedHashMap<>();
      feat.put("type", "Feature");
      feat.put("properties", props);
      feat.put("geometry", geom);
      streetFeatures.add(feat);
    }

    ObjectMapper mapper = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);

    Map<String, Object> neighFc = new LinkedHashMap<>();
    neighFc.put("type", "FeatureCollection");
    neighFc.put("features", neighborhoodFeatures);
    Path neighOut = outDir.resolve("neighborhoods.geojson");
    Files.writeString(neighOut, mapper.writeValueAsString(neighFc) + "\n", StandardCharsets.UTF_8);

    Map<String, Object> streetFc = new LinkedHashMap<>();
    streetFc.put("type", "FeatureCollection");
    streetFc.put("features", streetFeatures);
    Path streetOut = outDir.resolve("streets.geojson");
    Files.writeString(streetOut, mapper.writeValueAsString(streetFc) + "\n", StandardCharsets.UTF_8);

    Map<String, Object> summary = new LinkedHashMap<>();
    summary.put("neighborhoods_file", neighOut.toString());
    summary.put("neighborhoods_bytes", Files.size(neighOut));
    summary.put("neighborhoods_sha256", sha256Hex(neighOut));
    summary.put("neighborhood_count", neighborhoodFeatures.size());
    summary.put("streets_file", streetOut.toString());
    summary.put("streets_bytes", Files.size(streetOut));
    summary.put("streets_sha256", sha256Hex(streetOut));
    summary.put("street_count", streetFeatures.size());
    summary.put("arrondissements", metaSummaryZones);
    summary.put("streets", cappedStreets.stream().map(st -> Map.of(
        "id", st.id(),
        "name_fr", st.nameFr(),
        "name_ar", st.nameAr(),
        "neighborhood_id", st.neighborhoodId(),
        "vertices", st.line().getNumPoints(),
        "length_km_approx", round5(st.lengthDeg() * 102.0)
    )).toList());

    Path summaryOut = Path.of(System.getenv().getOrDefault("TEMP", "."), "amin-map-build", "extracted_summary.json");
    Files.writeString(summaryOut, mapper.writeValueAsString(summary) + "\n", StandardCharsets.UTF_8);
  }
}
