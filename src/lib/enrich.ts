import type { EnrichedCdKatalog, EnrichedTitelliste } from '@/types/enriched';
import type { CdKatalog, Kuenstler, Titelliste } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface CdKatalogMaps {
  kuenstlerMap: Map<string, Kuenstler>;
}

export function enrichCdKatalog(
  cdKatalog: CdKatalog[],
  maps: CdKatalogMaps
): EnrichedCdKatalog[] {
  return cdKatalog.map(r => ({
    ...r,
    kuenstler_refName: resolveDisplay(r.fields.kuenstler_ref, maps.kuenstlerMap, 'kuenstler_name'),
  }));
}

interface TitellisteMaps {
  cdKatalogMap: Map<string, CdKatalog>;
}

export function enrichTitelliste(
  titelliste: Titelliste[],
  maps: TitellisteMaps
): EnrichedTitelliste[] {
  return titelliste.map(r => ({
    ...r,
    cd_refName: resolveDisplay(r.fields.cd_ref, maps.cdKatalogMap, 'cd_titel'),
  }));
}
