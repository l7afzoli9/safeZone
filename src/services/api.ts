import type { FeatureCollection, LineString, Polygon } from 'geojson';
import type {
  ActiveTrip,
  AreaAggregate,
  AreaByType,
  AreaStatsPayload,
  AreaType,
  CityStationCount,
  CreateReportInput,
  CreateTripInput,
  ExportedUserData,
  IncidentReport,
  NeighborhoodProperties,
  RecencyWindow,
  ReportsPayload,
  RouteHintPreset,
  RoutesPayload,
  StationFlagInput,
  StationFlagResponse,
  StationRecord,
  StationsResult,
  StreetProperties,
  TimeBucket,
  TimeBucketFilter,
  UserSession,
  VoteChoice,
  Zone,
  ZonesPayload,
} from '../types';
import { MIN_REPORTS } from '../constants/safety';
import {
  deriveCitiesFromCache,
  readAllCachedStations,
  readCachedCityStations,
  saveMockStationFlag,
  writeCachedCityStations,
  writeStationsGroupedByCity,
} from './stationsCache';
import { storage } from './storage';

/**
 * Single data-access service layer for Amin.
 * Currently backed by /mock/*.json + localStorage persistence.
 *
 * Future PHP + MySQL swap points:
 * - getZones()                -> GET    /api/zones.php
 * - getNeighborhoodsGeoJson() -> GET    /api/areas.php?format=geojson&type=neighborhood
 * - getStreetsGeoJson()       -> GET    /api/areas.php?format=geojson&type=street
 * - getAreaStats()            -> GET    /api/areas?type=street|neighborhood&time_bucket=...&window=...
 * - getReports()              -> GET    /api/reports.php?zone_id=...
 * - submitReport()            -> POST   /api/reports.php
 * - voteReport()              -> POST   /api/reports.php?action=vote
 * - getRoutePresets()         -> GET    /api/route-hints.php
 * - getSession()              -> GET    /api/me.php
 * - exportMyData()            -> GET    /api/export.php
 * - deleteMyData()            -> DELETE /api/me.php
 */

async function fetchMockJson<T>(path: string): Promise<T> {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}`;
}

export class RateLimitError extends Error {
  constructor(public maxPerHour: number) {
    super('RATE_LIMIT_EXCEEDED');
  }
}

export const api = {
  async getSession(): Promise<UserSession> {
    const existing = storage.getSession();
    if (existing) {
      return {
        ...existing,
        language: storage.getLanguage(),
        theme: storage.getTheme(),
      };
    }
    const seed = await fetchMockJson<UserSession>('/mock/session.json');
    const hydrated: UserSession = {
      ...seed,
      language: storage.getLanguage(),
      theme: storage.getTheme(),
    };
    storage.setSession(hydrated);
    return hydrated;
  },

  async updateSession(patch: Partial<UserSession>): Promise<UserSession> {
    const current = await this.getSession();
    const next: UserSession = {
      ...current,
      ...patch,
      notifications: {
        ...current.notifications,
        ...(patch.notifications ?? {}),
      },
      rate_limit: {
        ...current.rate_limit,
        ...(patch.rate_limit ?? {}),
      },
    };
    storage.setSession(next);
    return next;
  },

  async getZones(): Promise<ZonesPayload> {
    const payload = await fetchMockJson<ZonesPayload>('/mock/zones.json');
    const localReports = storage.getUserReports().filter((r) => r.status !== 'hidden');
    if (localReports.length === 0) {
      return {
        ...payload,
        min_display_threshold: MIN_REPORTS,
      };
    }

    const mergedZones: Zone[] = payload.zones.map((zone) => {
      const additions = localReports.filter((r) => r.zone_id === zone.id);
      if (additions.length === 0) return zone;

      const nextCategories = { ...zone.category_counts };
      let latest = zone.latest_report_at;
      for (const rep of additions) {
        nextCategories[rep.incident_type] = (nextCategories[rep.incident_type] ?? 0) + 1;
        if (!latest || new Date(rep.created_at) > new Date(latest)) {
          latest = rep.created_at;
        }
      }

      return {
        ...zone,
        report_count: zone.report_count + additions.length,
        latest_report_at: latest,
        category_counts: nextCategories,
      };
    });

    return {
      ...payload,
      min_display_threshold: MIN_REPORTS,
      zones: mergedZones,
    };
  },

  async getNeighborhoodsGeoJson(): Promise<FeatureCollection<Polygon, NeighborhoodProperties>> {
    return fetchMockJson<FeatureCollection<Polygon, NeighborhoodProperties>>(
      '/mock/neighborhoods.geojson'
    );
  },

  async getStreetsGeoJson(): Promise<FeatureCollection<LineString, StreetProperties>> {
    return fetchMockJson<FeatureCollection<LineString, StreetProperties>>(
      '/mock/streets.geojson'
    );
  },

  async getAreaStats(params: {
    type: AreaType;
    timeBucket: TimeBucketFilter;
    window: RecencyWindow;
  }): Promise<AreaAggregate[]> {
    const payload = await fetchMockJson<AreaStatsPayload>('/mock/area-stats.json');
    const localReports = storage.getUserReports().filter((r) => r.status !== 'hidden');

    const matching = payload.areas.filter(
      (entry) => entry.area_type === params.type && entry.window === params.window
    );

    const grouped = new Map<string, typeof matching>();
    for (const item of matching) {
      const list = grouped.get(item.area_id) ?? [];
      list.push(item);
      grouped.set(item.area_id, list);
    }

    const result: AreaAggregate[] = [];
    for (const [areaId, rows] of grouped.entries()) {
      const matchingLocal = localReports.filter((rep) => {
        if (params.type === 'street') {
          return rep.area_type === 'street' && rep.area_id === areaId;
        }
        return rep.zone_id === areaId || (rep.area_type === 'neighborhood' && rep.area_id === areaId);
      });

      const byTime: Record<TimeBucket, number> = {
        morning: 0,
        afternoon: 0,
        evening: 0,
        night: 0,
      };
      const byType: AreaByType = { theft: 0, harassment: 0, suspicious: 0, other: 0 };
      let totalCount = 0;
      let sumDistinct = 0;
      let maxDistinct = 0;
      let latestAt: string | null = null;

      const filteredRows =
        params.timeBucket === 'all'
          ? rows
          : rows.filter((r) => r.time_bucket === params.timeBucket);

      for (const r of rows) {
        byTime[r.time_bucket] += r.report_count;
      }

      for (const r of filteredRows) {
        totalCount += r.report_count;
        sumDistinct += r.distinct_reporters;
        if (r.distinct_reporters > maxDistinct) maxDistinct = r.distinct_reporters;
        byType.theft += r.by_type.theft;
        byType.harassment += r.by_type.harassment;
        byType.suspicious += r.by_type.suspicious;
        byType.other += r.by_type.other;
        if (
          r.report_count > 0 &&
          (!latestAt || new Date(r.last_report_at) > new Date(latestAt))
        ) {
          latestAt = r.last_report_at;
        }
      }

      for (const rep of matchingLocal) {
        byTime[rep.time_bucket] += 1;
        if (params.timeBucket === 'all' || rep.time_bucket === params.timeBucket) {
          totalCount += 1;
          sumDistinct += 1;
          maxDistinct = Math.max(maxDistinct, 1);
          const mappedType =
            rep.incident_type === 'suspicious_activity' ? 'suspicious' : rep.incident_type;
          byType[mappedType] += 1;
          if (!latestAt || new Date(rep.created_at) > new Date(latestAt)) {
            latestAt = rep.created_at;
          }
        }
      }

      // If only 1 distinct reporter repeated across buckets, keep distinct below threshold
      const distinctReporters =
        params.timeBucket === 'all'
          ? maxDistinct <= 1
            ? Math.min(sumDistinct, 2)
            : sumDistinct
          : sumDistinct;

      const belowThreshold = totalCount < MIN_REPORTS || distinctReporters < MIN_REPORTS;

      if (belowThreshold) {
        result.push({
          area_type: params.type,
          area_id: areaId,
          window: params.window,
          time_bucket: params.timeBucket,
          below_threshold: true,
          report_count: null,
          distinct_reporters: null,
          last_report_at: null,
          by_type: null,
          by_time: null,
        });
      } else {
        result.push({
          area_type: params.type,
          area_id: areaId,
          window: params.window,
          time_bucket: params.timeBucket,
          below_threshold: false,
          report_count: totalCount,
          distinct_reporters: distinctReporters,
          last_report_at: latestAt,
          by_type: byType,
          by_time: byTime,
        });
      }
    }

    return result;
  },

  async getReports(zoneId?: string): Promise<IncidentReport[]> {
    const mock = await fetchMockJson<ReportsPayload>('/mock/reports.json');
    const localReports = storage.getUserReports();
    const votes = storage.getReportVotes();
    const now = Date.now();

    const combined = [...localReports, ...mock.reports]
      .filter((r) => r.status !== 'hidden' && new Date(r.expires_at).getTime() > now)
      .filter((r) => (zoneId ? r.zone_id === zoneId : true))
      .map((r) => {
        const vote = votes[r.id] ?? null;
        return {
          ...r,
          confirm_count: r.confirm_count + (vote === 'confirm' ? 1 : 0),
          dispute_count: r.dispute_count + (vote === 'dispute' ? 1 : 0),
          user_vote: vote,
        };
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return combined;
  },

  async submitReport(input: CreateReportInput): Promise<IncidentReport> {
    const session = await this.getSession();
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    const recent = session.rate_limit.recent_report_timestamps.filter(
      (ts) => new Date(ts).getTime() > oneHourAgo
    );

    if (recent.length >= session.rate_limit.max_reports_per_hour) {
      throw new RateLimitError(session.rate_limit.max_reports_per_hour);
    }

    const now = new Date();
    const expires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const created: IncidentReport = {
      id: createId('rep'),
      zone_id: input.zone_id,
      area_type: input.area_type,
      area_id: input.area_id,
      incident_type: input.incident_type,
      time_bucket: input.time_bucket,
      note: input.note.trim() ? input.note.trim() : null,
      is_anonymous: input.is_anonymous,
      created_at: now.toISOString(),
      expires_at: expires.toISOString(),
      status: 'active',
      confirm_count: 1,
      dispute_count: 0,
      user_vote: null,
    };

    const existing = storage.getUserReports();
    storage.setUserReports([created, ...existing]);
    await this.updateSession({
      rate_limit: {
        ...session.rate_limit,
        recent_report_timestamps: [...recent, now.toISOString()],
      },
    });

    return created;
  },

  async voteReport(reportId: string, choice: VoteChoice): Promise<void> {
    const votes = storage.getReportVotes();
    if (votes[reportId] === choice) {
      delete votes[reportId];
    } else {
      votes[reportId] = choice;
    }
    storage.setReportVotes(votes);
  },

  async getRoutePresets(): Promise<RouteHintPreset[]> {
    const payload = await fetchMockJson<RoutesPayload>('/mock/routes.json');
    return payload.preset_routes;
  },

  /**
   * Fetch active police & gendarmerie stations by city or bbox.
   * Uses 7-day per-city cache in localStorage for offline support.
   * Swap target for production PHP backend: GET /api/stations?city=... | ?bbox=...
   */
  async getStations(params?: {
    city?: string;
    bbox?: [number, number, number, number];
  }): Promise<StationsResult> {
    const city = params?.city?.trim();
    const bbox = params?.bbox;

    if (city) {
      const cached = readCachedCityStations(city);
      if (cached && (!navigator.onLine || cached.isFresh)) {
        return {
          stations: cached.stations,
          fromCache: !navigator.onLine,
          cachedAt: cached.fetchedAt,
        };
      }
    }

    try {
      const payload = await fetchMockJson<{ stations: StationRecord[]; count?: number }>(
        '/mock/stations.json'
      );
      let list = payload.stations ?? [];
      writeStationsGroupedByCity(list);

      if (city) {
        const cityNorm = city.toLowerCase();
        list = list.filter((s) => s.city.toLowerCase() === cityNorm);
        const ts = writeCachedCityStations(city, list);
        return { stations: list, fromCache: false, cachedAt: ts };
      }

      if (bbox) {
        const [minLng, minLat, maxLng, maxLat] = bbox;
        list = list.filter(
          (s) =>
            s.latitude >= minLat &&
            s.latitude <= maxLat &&
            s.longitude >= minLng &&
            s.longitude <= maxLng
        );
      }

      return { stations: list, fromCache: false, cachedAt: new Date().toISOString() };
    } catch {
      if (city) {
        const fallbackCity = readCachedCityStations(city);
        if (fallbackCity) {
          return {
            stations: fallbackCity.stations,
            fromCache: true,
            cachedAt: fallbackCity.fetchedAt,
          };
        }
      }

      const fallbackAll = readAllCachedStations();
      if (fallbackAll.stations.length > 0) {
        let filtered = fallbackAll.stations;
        if (bbox) {
          const [minLng, minLat, maxLng, maxLat] = bbox;
          filtered = filtered.filter(
            (s) =>
              s.latitude >= minLat &&
              s.latitude <= maxLat &&
              s.longitude >= minLng &&
              s.longitude <= maxLng
          );
        }
        return {
          stations: filtered,
          fromCache: true,
          cachedAt: fallbackAll.fetchedAt,
        };
      }

      throw new Error('Unable to load stations');
    }
  },

  /**
   * Fetch cities with active station counts.
   * Swap target for production PHP backend: GET /api/cities
   */
  async getCities(): Promise<CityStationCount[]> {
    try {
      const payload = await fetchMockJson<{ cities: CityStationCount[] }>('/mock/cities.json');
      return payload.cities ?? [];
    } catch {
      const derived = deriveCitiesFromCache();
      if (derived.length > 0) return derived;
      throw new Error('Unable to load station cities');
    }
  },

  /**
   * Submit an anonymous station data correction or closure/missing report.
   * Swap target for production PHP backend: POST /api/station-flags
   */
  async submitStationFlag(input: StationFlagInput): Promise<StationFlagResponse> {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const cleanedNote = input.note ? input.note.trim().slice(0, 280) : null;
    const isMissing = input.flag_type === 'missing';
    const response: StationFlagResponse = {
      id: Math.floor(1000 + Math.random() * 9000),
      status: 'new',
      created_at: new Date().toISOString(),
    };

    saveMockStationFlag({
      ...response,
      station_id: isMissing ? null : input.station_id,
      flag_type: input.flag_type,
      city: input.city ? input.city.trim().slice(0, 120) : null,
      note: cleanedNote,
      approx_lat:
        isMissing && typeof input.approx_lat === 'number'
          ? Number(input.approx_lat.toFixed(2))
          : null,
      approx_lng:
        isMissing && typeof input.approx_lng === 'number'
          ? Number(input.approx_lng.toFixed(2))
          : null,
    });

    return response;
  },

  async getActiveTrip(): Promise<ActiveTrip | null> {
    const trip = storage.getActiveTrip();
    if (!trip) return null;
    if (Date.now() >= new Date(trip.expires_at).getTime() || trip.status === 'ended') {
      storage.setActiveTrip(null);
      return null;
    }
    return trip;
  },

  async getTripByToken(token: string): Promise<ActiveTrip | null> {
    const trip = await this.getActiveTrip();
    if (!trip || trip.share_token !== token) return null;
    return trip;
  },

  async startTrip(input: CreateTripInput): Promise<ActiveTrip> {
    const now = new Date();
    const expires = new Date(now.getTime() + input.duration_minutes * 60 * 1000);
    const randomToken =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
        : Math.random().toString(36).slice(2) + Date.now().toString(36);

    // Placeholder coordinates removed: trips carry no location coordinates by default
    const created: ActiveTrip = {
      id: createId('trip'),
      share_token: randomToken,
      duration_minutes: input.duration_minutes,
      note: input.note.trim() ? input.note.trim().slice(0, 140) : null,
      status: 'active',
      started_at: now.toISOString(),
      expires_at: expires.toISOString(),
      last_update_at: now.toISOString(),
      approx_lat: null,
      approx_lng: null,
    };
    storage.setActiveTrip(created);
    return created;
  },

  async pauseTrip(): Promise<ActiveTrip | null> {
    const trip = await this.getActiveTrip();
    if (!trip) return null;
    const updated: ActiveTrip = {
      ...trip,
      status: 'paused',
      last_update_at: new Date().toISOString(),
    };
    storage.setActiveTrip(updated);
    return updated;
  },

  async resumeTrip(): Promise<ActiveTrip | null> {
    const trip = await this.getActiveTrip();
    if (!trip) return null;
    const updated: ActiveTrip = {
      ...trip,
      status: 'active',
      last_update_at: new Date().toISOString(),
    };
    storage.setActiveTrip(updated);
    return updated;
  },

  async triggerTripAlert(): Promise<ActiveTrip | null> {
    const trip = await this.getActiveTrip();
    if (!trip) return null;
    const updated: ActiveTrip = {
      ...trip,
      status: 'alerted',
      last_update_at: new Date().toISOString(),
    };
    storage.setActiveTrip(updated);
    return updated;
  },

  async endTrip(): Promise<void> {
    // Strictly delete live trip state so zero movement history persists
    storage.setActiveTrip(null);
    storage.markInstallHintEligible();
  },

  async exportMyData(): Promise<ExportedUserData> {
    const [session, active_trip] = await Promise.all([
      this.getSession(),
      this.getActiveTrip(),
    ]);
    return {
      exported_at: new Date().toISOString(),
      schema_version: '1.3.0',
      session,
      active_trip,
      submitted_reports: storage.getUserReports(),
    };
  },

  async deleteMyData(): Promise<UserSession> {
    storage.clearAllUserData();
    const seed = await fetchMockJson<UserSession>('/mock/session.json');
    const clean: UserSession = {
      ...seed,
      onboarding_completed: true,
      location_consent: false,
      consent_updated_at: null,
      language: storage.getLanguage(),
      theme: storage.getTheme(),
    };
    storage.setSession(clean);
    return clean;
  },
};
