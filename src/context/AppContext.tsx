import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api } from '../services/api';
import { storage } from '../services/storage';
import type { ActiveTrip, CreateTripInput, UserSession, Zone } from '../types';

interface AppContextValue {
  session: UserSession | null;
  activeTrip: ActiveTrip | null;
  zones: Zone[];
  minDisplayThreshold: number;
  loading: boolean;
  error: boolean;
  refreshAll: () => Promise<void>;
  updateSession: (patch: Partial<UserSession>) => Promise<UserSession>;
  startTrip: (input: CreateTripInput) => Promise<ActiveTrip>;
  pauseTrip: () => Promise<void>;
  resumeTrip: () => Promise<void>;
  triggerTripAlert: () => Promise<ActiveTrip | null>;
  endTrip: () => Promise<void>;
  deleteAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function buildInitialSession(): UserSession {
  return {
    pseudonym: 'amin_7f4a',
    onboarding_completed: false,
    location_consent: false,
    consent_updated_at: null,
    language: storage.getLanguage(),
    theme: storage.getTheme(),
    notifications: { zone_updates: false },
    rate_limit: { recent_report_timestamps: [], max_reports_per_hour: 3 },
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<UserSession | null>(() => {
    storage.cleanupLegacyData();
    return storage.getSession() ?? buildInitialSession();
  });
  const [activeTrip, setActiveTrip] = useState<ActiveTrip | null>(() => storage.getActiveTrip());
  const [zones, setZones] = useState<Zone[]>([]);
  const [minDisplayThreshold, setMinDisplayThreshold] = useState<number>(5);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<boolean>(false);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      storage.cleanupLegacyData();
      const [sess, zonesData] = await Promise.all([
        api.getSession(),
        api.getZones(),
      ]);
      const cleared = storage.migrateStaleZoneData(zonesData.zones.map((z) => z.id));
      const trip = cleared.includes('amin_active_trip') ? null : await api.getActiveTrip();
      setSession(sess);
      setActiveTrip(trip);
      setZones(zonesData.zones);
      setMinDisplayThreshold(zonesData.min_display_threshold);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (!activeTrip) return;
    const id = window.setInterval(() => {
      if (Date.now() >= new Date(activeTrip.expires_at).getTime()) {
        void api.endTrip().then(() => setActiveTrip(null));
      }
    }, 10000);
    return () => window.clearInterval(id);
  }, [activeTrip]);

  const updateSession = useCallback(async (patch: Partial<UserSession>) => {
    const updated = await api.updateSession(patch);
    setSession(updated);
    return updated;
  }, []);

  const startTrip = useCallback(async (input: CreateTripInput) => {
    const created = await api.startTrip(input);
    setActiveTrip(created);
    return created;
  }, []);

  const pauseTrip = useCallback(async () => {
    const updated = await api.pauseTrip();
    setActiveTrip(updated);
  }, []);

  const resumeTrip = useCallback(async () => {
    const updated = await api.resumeTrip();
    setActiveTrip(updated);
  }, []);

  const triggerTripAlert = useCallback(async () => {
    const updated = await api.triggerTripAlert();
    setActiveTrip(updated);
    return updated;
  }, []);

  const endTrip = useCallback(async () => {
    await api.endTrip();
    setActiveTrip(null);
  }, []);

  const deleteAllData = useCallback(async () => {
    const cleanSession = await api.deleteMyData();
    const zonesData = await api.getZones();
    setSession(cleanSession);
    setActiveTrip(null);
    setZones(zonesData.zones);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      session,
      activeTrip,
      zones,
      minDisplayThreshold,
      loading,
      error,
      refreshAll,
      updateSession,
      startTrip,
      pauseTrip,
      resumeTrip,
      triggerTripAlert,
      endTrip,
      deleteAllData,
    }),
    [
      session,
      activeTrip,
      zones,
      minDisplayThreshold,
      loading,
      error,
      refreshAll,
      updateSession,
      startTrip,
      pauseTrip,
      resumeTrip,
      triggerTripAlert,
      endTrip,
      deleteAllData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
