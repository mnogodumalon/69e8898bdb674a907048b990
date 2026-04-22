import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kuenstler, CdKatalog, Titelliste } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kuenstler, setKuenstler] = useState<Kuenstler[]>([]);
  const [cdKatalog, setCdKatalog] = useState<CdKatalog[]>([]);
  const [titelliste, setTitelliste] = useState<Titelliste[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kuenstlerData, cdKatalogData, titellisteData] = await Promise.all([
        LivingAppsService.getKuenstler(),
        LivingAppsService.getCdKatalog(),
        LivingAppsService.getTitelliste(),
      ]);
      setKuenstler(kuenstlerData);
      setCdKatalog(cdKatalogData);
      setTitelliste(titellisteData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [kuenstlerData, cdKatalogData, titellisteData] = await Promise.all([
          LivingAppsService.getKuenstler(),
          LivingAppsService.getCdKatalog(),
          LivingAppsService.getTitelliste(),
        ]);
        setKuenstler(kuenstlerData);
        setCdKatalog(cdKatalogData);
        setTitelliste(titellisteData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const kuenstlerMap = useMemo(() => {
    const m = new Map<string, Kuenstler>();
    kuenstler.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kuenstler]);

  const cdKatalogMap = useMemo(() => {
    const m = new Map<string, CdKatalog>();
    cdKatalog.forEach(r => m.set(r.record_id, r));
    return m;
  }, [cdKatalog]);

  return { kuenstler, setKuenstler, cdKatalog, setCdKatalog, titelliste, setTitelliste, loading, error, fetchAll, kuenstlerMap, cdKatalogMap };
}