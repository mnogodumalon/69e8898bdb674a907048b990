import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichCdKatalog, enrichTitelliste } from '@/lib/enrich';
import type { EnrichedCdKatalog, EnrichedTitelliste } from '@/types/enriched';
import type { Kuenstler } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { KuenstlerDialog } from '@/components/dialogs/KuenstlerDialog';
import { CdKatalogDialog } from '@/components/dialogs/CdKatalogDialog';
import { TitellisteDialog } from '@/components/dialogs/TitellisteDialog';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconSearch,
  IconMusic, IconDisc, IconUser, IconListDetails,
  IconChevronRight, IconX, IconArrowLeft, IconWorld,
} from '@tabler/icons-react';

const APPGROUP_ID = '69e8898bdb674a907048b990';
const REPAIR_ENDPOINT = '/claude/build/repair';

const GENRE_COLORS: Record<string, string> = {
  rock: 'bg-red-100 text-red-700',
  pop: 'bg-pink-100 text-pink-700',
  jazz: 'bg-amber-100 text-amber-700',
  klassik: 'bg-violet-100 text-violet-700',
  hip_hop: 'bg-orange-100 text-orange-700',
  electronic: 'bg-cyan-100 text-cyan-700',
  metal: 'bg-zinc-100 text-zinc-700',
  blues: 'bg-blue-100 text-blue-700',
  country: 'bg-lime-100 text-lime-700',
  rnb_soul: 'bg-fuchsia-100 text-fuchsia-700',
  reggae: 'bg-green-100 text-green-700',
  folk: 'bg-yellow-100 text-yellow-700',
  sonstiges: 'bg-slate-100 text-slate-700',
};

const ZUSTAND_COLORS: Record<string, string> = {
  neu: 'bg-emerald-100 text-emerald-700',
  sehr_gut: 'bg-green-100 text-green-700',
  gut: 'bg-lime-100 text-lime-700',
  akzeptabel: 'bg-yellow-100 text-yellow-700',
  beschaedigt: 'bg-red-100 text-red-700',
};

export default function DashboardOverview() {
  const {
    kuenstler, cdKatalog, titelliste,
    kuenstlerMap, cdKatalogMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedCdKatalog = enrichCdKatalog(cdKatalog, { kuenstlerMap });
  const enrichedTitelliste = enrichTitelliste(titelliste, { cdKatalogMap });

  // --- State (ALL hooks before early returns!) ---
  const [search, setSearch] = useState('');
  const [selectedKuenstler, setSelectedKuenstler] = useState<Kuenstler | null>(null);
  const [selectedAlbum, setSelectedAlbum] = useState<EnrichedCdKatalog | null>(null);

  // Dialog states
  const [kuenstlerDialogOpen, setKuenstlerDialogOpen] = useState(false);
  const [editKuenstler, setEditKuenstler] = useState<Kuenstler | null>(null);
  const [cdDialogOpen, setCdDialogOpen] = useState(false);
  const [editCd, setEditCd] = useState<EnrichedCdKatalog | null>(null);
  const [titelDialogOpen, setTitelDialogOpen] = useState(false);
  const [editTitel, setEditTitel] = useState<EnrichedTitelliste | null>(null);

  // Delete states
  const [deleteKuenstler, setDeleteKuenstler] = useState<Kuenstler | null>(null);
  const [deleteCd, setDeleteCd] = useState<EnrichedCdKatalog | null>(null);
  const [deleteTitel, setDeleteTitel] = useState<EnrichedTitelliste | null>(null);

  const filteredKuenstler = useMemo(() => {
    const q = search.toLowerCase();
    return kuenstler.filter(k =>
      !q ||
      (k.fields.kuenstler_name ?? '').toLowerCase().includes(q) ||
      (k.fields.herkunftsland ?? '').toLowerCase().includes(q) ||
      (k.fields.genre?.label ?? '').toLowerCase().includes(q)
    );
  }, [kuenstler, search]);

  const albumsForKuenstler = useMemo(() => {
    if (!selectedKuenstler) return [];
    return enrichedCdKatalog.filter(cd => {
      const url = cd.fields.kuenstler_ref;
      return url && url.includes(selectedKuenstler.record_id);
    });
  }, [selectedKuenstler, enrichedCdKatalog]);

  const tracksForAlbum = useMemo(() => {
    if (!selectedAlbum) return [];
    return enrichedTitelliste
      .filter(t => {
        const url = t.fields.cd_ref;
        return url && url.includes(selectedAlbum.record_id);
      })
      .sort((a, b) => (a.fields.tracknummer ?? 0) - (b.fields.tracknummer ?? 0));
  }, [selectedAlbum, enrichedTitelliste]);

  const totalAlben = cdKatalog.length;
  const totalTracks = titelliste.length;
  const totalKuenstler = kuenstler.length;
  const genres = useMemo(() => {
    const m = new Map<string, number>();
    cdKatalog.forEach(cd => {
      const g = cd.fields.cd_genre?.key;
      if (g) m.set(g, (m.get(g) ?? 0) + 1);
    });
    return m;
  }, [cdKatalog]);
  const topGenre = useMemo(() => {
    let max = 0; let label = '';
    genres.forEach((count, key) => {
      if (count > max) { max = count; label = cdKatalog.find(c => c.fields.cd_genre?.key === key)?.fields.cd_genre?.label ?? key; }
    });
    return label || '—';
  }, [genres, cdKatalog]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleSelectKuenstler = (k: Kuenstler) => {
    setSelectedKuenstler(k);
    setSelectedAlbum(null);
  };

  const handleSelectAlbum = (cd: EnrichedCdKatalog) => {
    setSelectedAlbum(cd);
  };

  const handleBackToKuenstler = () => {
    setSelectedKuenstler(null);
    setSelectedAlbum(null);
  };

  const handleBackToAlben = () => {
    setSelectedAlbum(null);
  };

  return (
    <div className="space-y-6">
      {/* Workflow Navigation */}
      <div>
        <a href="#/intents/cd-erfassen" className="flex items-center gap-4 bg-card border border-border border-l-4 border-l-primary rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <IconDisc size={24} className="text-primary shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-foreground">CD vollständig erfassen</div>
            <div className="text-sm text-muted-foreground truncate">Künstler wählen → CD anlegen → Tracks erfassen</div>
          </div>
          <IconChevronRight size={20} className="text-muted-foreground shrink-0" />
        </a>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Künstler"
          value={String(totalKuenstler)}
          description="in der Sammlung"
          icon={<IconUser size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Alben"
          value={String(totalAlben)}
          description="im Katalog"
          icon={<IconDisc size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Tracks"
          value={String(totalTracks)}
          description="dokumentiert"
          icon={<IconMusic size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Top-Genre"
          value={topGenre}
          description="meiste Alben"
          icon={<IconListDetails size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Master-Detail Panel */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {/* Panel Header / Breadcrumb */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/30 flex-wrap">
          {!selectedKuenstler ? (
            <span className="font-semibold text-sm text-foreground">Alle Künstler</span>
          ) : !selectedAlbum ? (
            <>
              <button
                onClick={handleBackToKuenstler}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <IconArrowLeft size={14} className="shrink-0" />
                Künstler
              </button>
              <IconChevronRight size={14} className="text-muted-foreground shrink-0" />
              <span className="font-semibold text-sm text-foreground truncate">
                {selectedKuenstler.fields.kuenstler_name ?? '—'}
              </span>
            </>
          ) : (
            <>
              <button
                onClick={handleBackToKuenstler}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <IconArrowLeft size={14} className="shrink-0" />
                Künstler
              </button>
              <IconChevronRight size={14} className="text-muted-foreground shrink-0" />
              <button
                onClick={handleBackToAlben}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors truncate max-w-[120px]"
              >
                {selectedKuenstler.fields.kuenstler_name ?? '—'}
              </button>
              <IconChevronRight size={14} className="text-muted-foreground shrink-0" />
              <span className="font-semibold text-sm text-foreground truncate">
                {selectedAlbum.fields.cd_titel ?? '—'}
              </span>
            </>
          )}
        </div>

        {/* LEVEL 1: Künstler List */}
        {!selectedKuenstler && (
          <div>
            {/* Toolbar */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border flex-wrap">
              <div className="relative flex-1 min-w-0" style={{ minWidth: '160px' }}>
                <IconSearch size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
                <Input
                  placeholder="Künstler suchen..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-8 h-8 text-sm"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <IconX size={13} />
                  </button>
                )}
              </div>
              <Button
                size="sm"
                className="shrink-0"
                onClick={() => { setEditKuenstler(null); setKuenstlerDialogOpen(true); }}
              >
                <IconPlus size={15} className="mr-1 shrink-0" />
                <span className="hidden sm:inline">Künstler</span>
              </Button>
            </div>

            {/* List */}
            {filteredKuenstler.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
                <IconUser size={40} stroke={1.5} />
                <p className="text-sm">Keine Künstler gefunden</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filteredKuenstler.map(k => {
                  const albumCount = enrichedCdKatalog.filter(cd => cd.fields.kuenstler_ref?.includes(k.record_id)).length;
                  const genreKey = k.fields.genre?.key ?? '';
                  return (
                    <div
                      key={k.record_id}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors cursor-pointer group"
                      onClick={() => handleSelectKuenstler(k)}
                    >
                      {/* Avatar */}
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                        {k.fields.bild ? (
                          <img src={k.fields.bild} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <IconUser size={18} className="text-primary" />
                        )}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium text-sm truncate">{k.fields.kuenstler_name ?? '—'}</span>
                          {k.fields.genre && (
                            <Badge className={`text-xs px-1.5 py-0 shrink-0 border-0 ${GENRE_COLORS[genreKey] ?? 'bg-slate-100 text-slate-700'}`}>
                              {k.fields.genre.label}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5">
                          {k.fields.herkunftsland && (
                            <span className="text-xs text-muted-foreground truncate">{k.fields.herkunftsland}</span>
                          )}
                          {k.fields.gruendungsjahr && (
                            <span className="text-xs text-muted-foreground">seit {k.fields.gruendungsjahr}</span>
                          )}
                          <span className="text-xs text-muted-foreground">{albumCount} {albumCount === 1 ? 'Album' : 'Alben'}</span>
                        </div>
                      </div>
                      {/* Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        {k.fields.webseite && (
                          <a
                            href={k.fields.webseite}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                          >
                            <IconWorld size={15} />
                          </a>
                        )}
                        <button
                          onClick={e => { e.stopPropagation(); setEditKuenstler(k); setKuenstlerDialogOpen(true); }}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                          <IconPencil size={15} />
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); setDeleteKuenstler(k); }}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <IconTrash size={15} />
                        </button>
                        <IconChevronRight size={16} className="text-muted-foreground ml-1" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* LEVEL 2: Alben des Künstlers */}
        {selectedKuenstler && !selectedAlbum && (
          <div>
            {/* Artist Hero */}
            <div className="px-4 py-4 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                  {selectedKuenstler.fields.bild ? (
                    <img src={selectedKuenstler.fields.bild} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <IconUser size={28} className="text-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold truncate">{selectedKuenstler.fields.kuenstler_name ?? '—'}</h2>
                  <div className="flex items-center gap-3 flex-wrap mt-1">
                    {selectedKuenstler.fields.genre && (
                      <Badge className={`text-xs border-0 ${GENRE_COLORS[selectedKuenstler.fields.genre.key] ?? 'bg-slate-100 text-slate-700'}`}>
                        {selectedKuenstler.fields.genre.label}
                      </Badge>
                    )}
                    {selectedKuenstler.fields.herkunftsland && (
                      <span className="text-xs text-muted-foreground">{selectedKuenstler.fields.herkunftsland}</span>
                    )}
                    {selectedKuenstler.fields.gruendungsjahr && (
                      <span className="text-xs text-muted-foreground">Gründung: {selectedKuenstler.fields.gruendungsjahr}</span>
                    )}
                  </div>
                  {selectedKuenstler.fields.beschreibung && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{selectedKuenstler.fields.beschreibung}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {selectedKuenstler.fields.webseite && (
                    <a
                      href={selectedKuenstler.fields.webseite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    >
                      <IconWorld size={16} />
                    </a>
                  )}
                  <Button variant="outline" size="sm" onClick={() => { setEditKuenstler(selectedKuenstler); setKuenstlerDialogOpen(true); }}>
                    <IconPencil size={14} className="mr-1 shrink-0" />Bearbeiten
                  </Button>
                </div>
              </div>
            </div>

            {/* Albums toolbar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-wrap gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                {albumsForKuenstler.length} {albumsForKuenstler.length === 1 ? 'Album' : 'Alben'}
              </span>
              <Button
                size="sm"
                onClick={() => { setEditCd(null); setCdDialogOpen(true); }}
              >
                <IconPlus size={15} className="mr-1 shrink-0" />
                <span className="hidden sm:inline">Album</span>
              </Button>
            </div>

            {/* Albums grid */}
            {albumsForKuenstler.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
                <IconDisc size={40} stroke={1.5} />
                <p className="text-sm">Noch keine Alben eingetragen</p>
                <Button size="sm" variant="outline" onClick={() => { setEditCd(null); setCdDialogOpen(true); }}>
                  <IconPlus size={14} className="mr-1" />Album hinzufügen
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0 divide-y divide-border sm:divide-y-0 sm:gap-3 sm:p-4">
                {albumsForKuenstler.map(cd => {
                  const zustandKey = cd.fields.zustand?.key ?? '';
                  const trackCount = enrichedTitelliste.filter(t => t.fields.cd_ref?.includes(cd.record_id)).length;
                  return (
                    <div
                      key={cd.record_id}
                      className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-md transition-all cursor-pointer group"
                      onClick={() => handleSelectAlbum(cd)}
                    >
                      {/* Cover */}
                      <div className="relative aspect-square bg-muted/50 flex items-center justify-center overflow-hidden">
                        {cd.fields.cover ? (
                          <img src={cd.fields.cover} alt={cd.fields.cd_titel} className="w-full h-full object-cover" />
                        ) : (
                          <IconDisc size={48} stroke={1.5} className="text-muted-foreground/40" />
                        )}
                        {cd.fields.cd_genre && (
                          <div className="absolute top-2 left-2">
                            <Badge className={`text-xs border-0 ${GENRE_COLORS[cd.fields.cd_genre.key] ?? 'bg-slate-100 text-slate-700'}`}>
                              {cd.fields.cd_genre.label}
                            </Badge>
                          </div>
                        )}
                        {/* Action overlay */}
                        <div className="absolute top-2 right-2 flex gap-1">
                          <button
                            onClick={e => { e.stopPropagation(); setEditCd(cd); setCdDialogOpen(true); }}
                            className="p-1.5 bg-white/90 rounded-lg text-muted-foreground hover:text-foreground shadow-sm transition-colors"
                          >
                            <IconPencil size={13} />
                          </button>
                          <button
                            onClick={e => { e.stopPropagation(); setDeleteCd(cd); }}
                            className="p-1.5 bg-white/90 rounded-lg text-muted-foreground hover:text-destructive shadow-sm transition-colors"
                          >
                            <IconTrash size={13} />
                          </button>
                        </div>
                      </div>
                      {/* Info */}
                      <div className="p-3">
                        <p className="font-semibold text-sm truncate">{cd.fields.cd_titel ?? '—'}</p>
                        <div className="flex items-center justify-between mt-1 flex-wrap gap-1">
                          <span className="text-xs text-muted-foreground">{cd.fields.erscheinungsjahr ?? '—'}</span>
                          {cd.fields.zustand && (
                            <Badge className={`text-xs border-0 ${ZUSTAND_COLORS[zustandKey] ?? 'bg-slate-100 text-slate-700'}`}>
                              {cd.fields.zustand.label}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center justify-between mt-1 flex-wrap gap-1">
                          {cd.fields.label && <span className="text-xs text-muted-foreground truncate">{cd.fields.label}</span>}
                          <span className="text-xs text-muted-foreground">{trackCount} Tracks</span>
                        </div>
                        {cd.fields.kaufpreis != null && (
                          <p className="text-xs text-muted-foreground mt-1">{formatCurrency(cd.fields.kaufpreis)}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* LEVEL 3: Tracks des Albums */}
        {selectedKuenstler && selectedAlbum && (
          <div>
            {/* Album Hero */}
            <div className="px-4 py-4 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
              <div className="flex items-start gap-4 flex-wrap">
                <div className="w-20 h-20 rounded-xl bg-muted/50 flex items-center justify-center shrink-0 overflow-hidden">
                  {selectedAlbum.fields.cover ? (
                    <img src={selectedAlbum.fields.cover} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <IconDisc size={32} stroke={1.5} className="text-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold truncate">{selectedAlbum.fields.cd_titel ?? '—'}</h2>
                  <p className="text-sm text-muted-foreground">{selectedAlbum.kuenstler_refName}</p>
                  <div className="flex items-center gap-3 flex-wrap mt-1">
                    {selectedAlbum.fields.cd_genre && (
                      <Badge className={`text-xs border-0 ${GENRE_COLORS[selectedAlbum.fields.cd_genre.key] ?? 'bg-slate-100 text-slate-700'}`}>
                        {selectedAlbum.fields.cd_genre.label}
                      </Badge>
                    )}
                    {selectedAlbum.fields.erscheinungsjahr && (
                      <span className="text-xs text-muted-foreground">{selectedAlbum.fields.erscheinungsjahr}</span>
                    )}
                    {selectedAlbum.fields.label && (
                      <span className="text-xs text-muted-foreground">{selectedAlbum.fields.label}</span>
                    )}
                    {selectedAlbum.fields.zustand && (
                      <Badge className={`text-xs border-0 ${ZUSTAND_COLORS[selectedAlbum.fields.zustand.key] ?? 'bg-slate-100 text-slate-700'}`}>
                        {selectedAlbum.fields.zustand.label}
                      </Badge>
                    )}
                    {selectedAlbum.fields.laufzeit && (
                      <span className="text-xs text-muted-foreground">{selectedAlbum.fields.laufzeit}</span>
                    )}
                    {selectedAlbum.fields.kaufdatum && (
                      <span className="text-xs text-muted-foreground">Gekauft: {formatDate(selectedAlbum.fields.kaufdatum)}</span>
                    )}
                    {selectedAlbum.fields.kaufpreis != null && (
                      <span className="text-xs text-muted-foreground">{formatCurrency(selectedAlbum.fields.kaufpreis)}</span>
                    )}
                  </div>
                  {selectedAlbum.fields.kommentar && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{selectedAlbum.fields.kommentar}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => { setEditCd(selectedAlbum); setCdDialogOpen(true); }}>
                    <IconPencil size={14} className="mr-1 shrink-0" />Bearbeiten
                  </Button>
                </div>
              </div>
            </div>

            {/* Tracks toolbar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-wrap gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                {tracksForAlbum.length} {tracksForAlbum.length === 1 ? 'Track' : 'Tracks'}
              </span>
              <Button
                size="sm"
                onClick={() => { setEditTitel(null); setTitelDialogOpen(true); }}
              >
                <IconPlus size={15} className="mr-1 shrink-0" />
                <span className="hidden sm:inline">Track</span>
              </Button>
            </div>

            {/* Tracklist */}
            {tracksForAlbum.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
                <IconMusic size={40} stroke={1.5} />
                <p className="text-sm">Noch keine Tracks eingetragen</p>
                <Button size="sm" variant="outline" onClick={() => { setEditTitel(null); setTitelDialogOpen(true); }}>
                  <IconPlus size={14} className="mr-1" />Track hinzufügen
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {tracksForAlbum.map((t, idx) => (
                  <div key={t.record_id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors group">
                    {/* Track number */}
                    <div className="w-8 text-center shrink-0">
                      <span className="text-sm font-mono text-muted-foreground">{t.fields.tracknummer ?? (idx + 1)}</span>
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{t.fields.track_titel ?? '—'}</p>
                      <div className="flex items-center gap-3 flex-wrap mt-0.5">
                        {t.fields.komponist && (
                          <span className="text-xs text-muted-foreground truncate">Komp.: {t.fields.komponist}</span>
                        )}
                        {t.fields.texter && (
                          <span className="text-xs text-muted-foreground truncate">Text: {t.fields.texter}</span>
                        )}
                      </div>
                    </div>
                    {/* Duration + Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      {t.fields.dauer && (
                        <span className="text-xs text-muted-foreground font-mono">{t.fields.dauer}</span>
                      )}
                      <button
                        onClick={() => { setEditTitel(t); setTitelDialogOpen(true); }}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      >
                        <IconPencil size={14} />
                      </button>
                      <button
                        onClick={() => setDeleteTitel(t)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* DIALOGS */}
      <KuenstlerDialog
        open={kuenstlerDialogOpen}
        onClose={() => { setKuenstlerDialogOpen(false); setEditKuenstler(null); }}
        onSubmit={async (fields) => {
          if (editKuenstler) {
            await LivingAppsService.updateKuenstlerEntry(editKuenstler.record_id, fields);
          } else {
            await LivingAppsService.createKuenstlerEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editKuenstler?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Kuenstler']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kuenstler']}
      />

      <CdKatalogDialog
        open={cdDialogOpen}
        onClose={() => { setCdDialogOpen(false); setEditCd(null); }}
        onSubmit={async (fields) => {
          if (editCd) {
            await LivingAppsService.updateCdKatalogEntry(editCd.record_id, fields);
          } else {
            const newFields = selectedKuenstler
              ? { ...fields, kuenstler_ref: createRecordUrl(APP_IDS.KUENSTLER, selectedKuenstler.record_id) }
              : fields;
            await LivingAppsService.createCdKatalogEntry(newFields);
          }
          fetchAll();
        }}
        defaultValues={
          editCd
            ? editCd.fields
            : selectedKuenstler
              ? { kuenstler_ref: createRecordUrl(APP_IDS.KUENSTLER, selectedKuenstler.record_id) }
              : undefined
        }
        kuenstlerList={kuenstler}
        enablePhotoScan={AI_PHOTO_SCAN['CdKatalog']}
        enablePhotoLocation={AI_PHOTO_LOCATION['CdKatalog']}
      />

      <TitellisteDialog
        open={titelDialogOpen}
        onClose={() => { setTitelDialogOpen(false); setEditTitel(null); }}
        onSubmit={async (fields) => {
          if (editTitel) {
            await LivingAppsService.updateTitellisteEntry(editTitel.record_id, fields);
          } else {
            const newFields = selectedAlbum
              ? { ...fields, cd_ref: createRecordUrl(APP_IDS.CD_KATALOG, selectedAlbum.record_id) }
              : fields;
            await LivingAppsService.createTitellisteEntry(newFields);
          }
          fetchAll();
        }}
        defaultValues={
          editTitel
            ? editTitel.fields
            : selectedAlbum
              ? { cd_ref: createRecordUrl(APP_IDS.CD_KATALOG, selectedAlbum.record_id) }
              : undefined
        }
        cd_katalogList={cdKatalog}
        enablePhotoScan={AI_PHOTO_SCAN['Titelliste']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Titelliste']}
      />

      {/* Delete Confirms */}
      <ConfirmDialog
        open={!!deleteKuenstler}
        title="Künstler löschen"
        description={`"${deleteKuenstler?.fields.kuenstler_name ?? ''}" und alle zugehörigen Daten wirklich löschen?`}
        onConfirm={async () => {
          if (!deleteKuenstler) return;
          await LivingAppsService.deleteKuenstlerEntry(deleteKuenstler.record_id);
          if (selectedKuenstler?.record_id === deleteKuenstler.record_id) {
            setSelectedKuenstler(null);
            setSelectedAlbum(null);
          }
          setDeleteKuenstler(null);
          fetchAll();
        }}
        onClose={() => setDeleteKuenstler(null)}
      />

      <ConfirmDialog
        open={!!deleteCd}
        title="Album löschen"
        description={`"${deleteCd?.fields.cd_titel ?? ''}" wirklich löschen?`}
        onConfirm={async () => {
          if (!deleteCd) return;
          await LivingAppsService.deleteCdKatalogEntry(deleteCd.record_id);
          if (selectedAlbum?.record_id === deleteCd.record_id) setSelectedAlbum(null);
          setDeleteCd(null);
          fetchAll();
        }}
        onClose={() => setDeleteCd(null)}
      />

      <ConfirmDialog
        open={!!deleteTitel}
        title="Track löschen"
        description={`"${deleteTitel?.fields.track_titel ?? ''}" wirklich löschen?`}
        onConfirm={async () => {
          if (!deleteTitel) return;
          await LivingAppsService.deleteTitellisteEntry(deleteTitel.record_id);
          setDeleteTitel(null);
          fetchAll();
        }}
        onClose={() => setDeleteTitel(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          if (content.startsWith('[DONE]')) { setRepairDone(true); setRepairing(false); }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) setRepairFailed(true);
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen.</p>}
    </div>
  );
}
