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
import type { SafetyContact, SafetyLevel, UserSession, Zone } from '../types';

interface AppContextValue {
  session: UserSession | null;
  zones: Zone[];
  minDisplayThreshold: number;
  loading: boolean;
  error: boolean;
  safetyLevel: SafetyLevel;
  setSafetyLevel: (level: SafetyLevel) => void;
  safetyContacts: SafetyContact[];
  setSafetyContacts: (contacts: SafetyContact[]) => void;
  refreshAll: () => Promise<void>;
  updateSession: (patch: Partial<UserSession>) => Promise<UserSession>;
  deleteAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function buildInitialSession(): UserSession {
  return {
    pseudonym: storage.getInstallId(),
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
  const [zones, setZones] = useState<Zone[]>([]);
  const [minDisplayThreshold, setMinDisplayThreshold] = useState<number>(5);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<boolean>(false);
  const [safetyLevel, setSafetyLevel] = useState<SafetyLevel>('green');
  const [safetyContacts, setSafetyContactsState] = useState<SafetyContact[]>(() =>
    storage.getSafetyContacts()
  );

  const setSafetyContacts = useCallback((contacts: SafetyContact[]) => {
    storage.setSafetyContacts(contacts);
    setSafetyContactsState(contacts);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      storage.cleanupLegacyData();
      const [sess, zonesData] = await Promise.all([
        api.getSession(),
        api.getZones(),
      ]);
      storage.migrateStaleZoneData(zonesData.zones.map((z) => z.id));
      setSession(sess);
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

  const updateSession = useCallback(async (patch: Partial<UserSession>) => {
    const updated = await api.updateSession(patch);
    setSession(updated);
    return updated;
  }, []);

  const deleteAllData = useCallback(async () => {
    const cleanSession = await api.deleteMyData();
    const zonesData = await api.getZones();
    setSession(cleanSession);
    setZones(zonesData.zones);
    setSafetyContactsState([]);
    setSafetyLevel('green');
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      session,
      zones,
      minDisplayThreshold,
      loading,
      error,
      safetyLevel,
      setSafetyLevel,
      safetyContacts,
      setSafetyContacts,
      refreshAll,
      updateSession,
      deleteAllData,
    }),
    [
      session,
      zones,
      minDisplayThreshold,
      loading,
      error,
      safetyLevel,
      safetyContacts,
      setSafetyContacts,
      refreshAll,
      updateSession,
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
