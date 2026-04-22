import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { EntitySelectStep } from '@/components/EntitySelectStep';
import { KuenstlerDialog } from '@/components/dialogs/KuenstlerDialog';
import { CdKatalogDialog } from '@/components/dialogs/CdKatalogDialog';
import { TitellisteDialog } from '@/components/dialogs/TitellisteDialog';
import { Button } from '@/components/ui/button';
import { useDashboardData } from '@/hooks/useDashboardData';
import { LivingAppsService, createRecordUrl, extractRecordId } from '@/services/livingAppsService';
import { APP_IDS } from '@/types/app';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import type { Kuenstler, CdKatalog, Titelliste } from '@/types/app';
import {
  IconMusicCheck,
  IconPlus,
  IconArrowRight,
  IconArrowLeft,
  IconCircleCheck,
  IconDisc,
  IconUser,
  IconList,
  IconClock,
  IconCalendar,
  IconCurrencyEuro,
  IconTag,
} from '@tabler/icons-react';

const WIZARD_STEPS = [
  { label: 'Künstler wählen' },
  { label: 'CD anlegen' },
  { label: 'Tracks erfassen' },
];

export default function CdErfassenPage() {
  const [searchParams] = useSearchParams();
  const { kuenstler, cdKatalog, titelliste, loading, error, fetchAll } = useDashboardData();

  // Step state — initialize from URL param
  const urlStep = parseInt(searchParams.get('step') ?? '1', 10);
  const initialStep = urlStep >= 1 && urlStep <= 3 ? urlStep : 1;
  const [currentStep, setCurrentStep] = useState(initialStep);

  // Selection state
  const [selectedKuenstlerId, setSelectedKuenstlerId] = useState<string | null>(
    searchParams.get('kuenstlerId') ?? null
  );
  const [selectedCdId, setSelectedCdId] = useState<string | null>(
    searchParams.get('cdId') ?? null
  );

  // Track list for step 3 (filtered locally)
  const [tracks, setTracks] = useState<Titelliste[]>([]);

  // Dialog open states
  const [kuenstlerDialogOpen, setKuenstlerDialogOpen] = useState(false);
  const [cdDialogOpen, setCdDialogOpen] = useState(false);
  const [trackDialogOpen, setTrackDialogOpen] = useState(false);

  // Success state
  const [finished, setFinished] = useState(false);

  // Derived: selected entities
  const selectedKuenstler: Kuenstler | undefined = kuenstler.find(
    k => k.record_id === selectedKuenstlerId
  );
  const selectedCd: CdKatalog | undefined = cdKatalog.find(
    cd => cd.record_id === selectedCdId
  );

  // Filter tracks for selected CD
  useEffect(() => {
    if (!selectedCdId) {
      setTracks([]);
      return;
    }
    const filtered = titelliste.filter(t => {
      const refId = extractRecordId(t.fields.cd_ref ?? '');
      return refId === selectedCdId;
    });
    const sorted = [...filtered].sort((a, b) =>
      (a.fields.tracknummer ?? 0) - (b.fields.tracknummer ?? 0)
    );
    setTracks(sorted);
  }, [titelliste, selectedCdId]);

  // Auto-select newly created Kuenstler (last created by name match)
  const handleKuenstlerCreated = useCallback(
    async (fields: Kuenstler['fields']) => {
      await LivingAppsService.createKuenstlerEntry(fields);
      await fetchAll();
      // After fetchAll, find the newly added artist by name
      const refreshed = await LivingAppsService.getKuenstler();
      const match = refreshed
        .filter(k => k.fields.kuenstler_name === fields.kuenstler_name)
        .sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? ''))
        [0];
      if (match) setSelectedKuenstlerId(match.record_id);
    },
    [fetchAll]
  );

  // Handle CD creation
  const handleCdCreated = useCallback(
    async (fields: CdKatalog['fields']) => {
      await LivingAppsService.createCdKatalogEntry(fields);
      await fetchAll();
      // Find the newly created CD
      const refreshed = await LivingAppsService.getCdKatalog();
      const kuenstlerUrl = selectedKuenstlerId
        ? createRecordUrl(APP_IDS.KUENSTLER, selectedKuenstlerId)
        : null;
      const match = refreshed
        .filter(
          cd =>
            cd.fields.cd_titel === fields.cd_titel &&
            (kuenstlerUrl == null || cd.fields.kuenstler_ref === kuenstlerUrl)
        )
        .sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? ''))
        [0];
      if (match) setSelectedCdId(match.record_id);
    },
    [fetchAll, selectedKuenstlerId]
  );

  // Handle track creation
  const handleTrackCreated = useCallback(
    async (fields: Titelliste['fields']) => {
      await LivingAppsService.createTitellisteEntry(fields);
      await fetchAll();
    },
    [fetchAll]
  );

  // Reset wizard
  const handleReset = () => {
    setCurrentStep(1);
    setSelectedKuenstlerId(null);
    setSelectedCdId(null);
    setTracks([]);
    setFinished(false);
  };

  // All hooks are above — safe to render after this
  if (finished) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <a
            href="#/"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2"
          >
            <IconArrowLeft size={14} className="shrink-0" />
            Zurück zum Dashboard
          </a>
          <h1 className="text-2xl font-bold tracking-tight">CD vollständig erfassen</h1>
        </div>
        <div className="rounded-2xl border bg-card p-8 flex flex-col items-center gap-6 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
            <IconCircleCheck size={36} className="text-green-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold mb-1">CD erfolgreich erfasst!</h2>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              Deine CD wurde vollständig in den Katalog aufgenommen.
            </p>
          </div>
          <div className="w-full max-w-sm rounded-xl border bg-muted/40 p-4 text-left space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <IconUser size={15} className="text-muted-foreground shrink-0" />
              <span className="font-medium text-muted-foreground">Künstler:</span>
              <span className="truncate">{selectedKuenstler?.fields.kuenstler_name ?? '—'}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <IconDisc size={15} className="text-muted-foreground shrink-0" />
              <span className="font-medium text-muted-foreground">CD:</span>
              <span className="truncate">{selectedCd?.fields.cd_titel ?? '—'}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <IconList size={15} className="text-muted-foreground shrink-0" />
              <span className="font-medium text-muted-foreground">Tracks:</span>
              <span>{tracks.length}</span>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
            <Button variant="outline" className="flex-1" onClick={handleReset}>
              <IconPlus size={16} className="mr-2" />
              Weitere CD erfassen
            </Button>
            <Button className="flex-1" asChild>
              <a href="#/cd-katalog">
                <IconDisc size={16} className="mr-2" />
                Zum Katalog
              </a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <IntentWizardShell
      title="CD vollständig erfassen"
      subtitle="Füge eine neue CD mit Künstler und allen Tracks zu deiner Sammlung hinzu."
      steps={WIZARD_STEPS}
      currentStep={currentStep}
      onStepChange={setCurrentStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {/* ── STEP 1: Künstler wählen ── */}
      {currentStep === 1 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Schritt 1: Künstler wählen</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Wähle den Künstler für diese CD aus oder lege einen neuen Künstler an.
            </p>
          </div>

          <EntitySelectStep
            items={kuenstler.map(k => ({
              id: k.record_id,
              title: k.fields.kuenstler_name ?? '(Kein Name)',
              subtitle: [k.fields.genre?.label, k.fields.herkunftsland]
                .filter(Boolean)
                .join(' — '),
              status: k.fields.genre
                ? { key: k.fields.genre.key, label: k.fields.genre.label }
                : undefined,
              icon: <IconUser size={18} className="text-primary" />,
            }))}
            onSelect={id => {
              setSelectedKuenstlerId(id);
            }}
            searchPlaceholder="Künstler suchen..."
            emptyIcon={<IconUser size={32} />}
            emptyText="Noch keine Künstler vorhanden. Lege jetzt deinen ersten an."
            createLabel="Neuer Künstler"
            onCreateNew={() => setKuenstlerDialogOpen(true)}
            createDialog={
              <KuenstlerDialog
                open={kuenstlerDialogOpen}
                onClose={() => setKuenstlerDialogOpen(false)}
                onSubmit={handleKuenstlerCreated}
                enablePhotoScan={AI_PHOTO_SCAN['Kuenstler']}
                enablePhotoLocation={AI_PHOTO_LOCATION['Kuenstler']}
              />
            }
          />

          {/* Selected artist summary */}
          {selectedKuenstler && (
            <div className="rounded-xl border bg-primary/5 border-primary/20 p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <IconUser size={20} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">
                  {selectedKuenstler.fields.kuenstler_name}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {[selectedKuenstler.fields.genre?.label, selectedKuenstler.fields.herkunftsland]
                    .filter(Boolean)
                    .join(' — ')}
                </p>
              </div>
              <IconCircleCheck size={18} className="text-primary shrink-0" />
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button
              disabled={!selectedKuenstlerId}
              onClick={() => setCurrentStep(2)}
            >
              Weiter
              <IconArrowRight size={16} className="ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* ── STEP 2: CD anlegen ── */}
      {currentStep === 2 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Schritt 2: CD anlegen</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Lege die CD für{' '}
              <span className="font-medium text-foreground">
                {selectedKuenstler?.fields.kuenstler_name ?? 'den gewählten Künstler'}
              </span>{' '}
              an.
            </p>
          </div>

          {selectedCd ? (
            <div className="rounded-xl border bg-primary/5 border-primary/20 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <IconDisc size={20} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">
                    {selectedCd.fields.cd_titel}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedKuenstler?.fields.kuenstler_name}
                  </p>
                </div>
                <IconCircleCheck size={18} className="text-primary shrink-0" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {selectedCd.fields.erscheinungsjahr && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <IconCalendar size={13} />
                    <span>{selectedCd.fields.erscheinungsjahr}</span>
                  </div>
                )}
                {selectedCd.fields.label && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <IconTag size={13} />
                    <span className="truncate">{selectedCd.fields.label}</span>
                  </div>
                )}
                {selectedCd.fields.kaufpreis != null && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <IconCurrencyEuro size={13} />
                    <span>{selectedCd.fields.kaufpreis.toFixed(2)}</span>
                  </div>
                )}
                {selectedCd.fields.cd_genre && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <IconMusicCheck size={13} />
                    <span className="truncate">{selectedCd.fields.cd_genre.label}</span>
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCdDialogOpen(true)}
                className="w-full"
              >
                Andere CD anlegen
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed bg-muted/30 p-8 flex flex-col items-center gap-3 text-center">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
                <IconDisc size={24} className="text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium text-sm">Noch keine CD erfasst</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Klicke auf "CD anlegen", um fortzufahren.
                </p>
              </div>
              <Button onClick={() => setCdDialogOpen(true)}>
                <IconPlus size={16} className="mr-2" />
                CD anlegen
              </Button>
            </div>
          )}

          <CdKatalogDialog
            open={cdDialogOpen}
            onClose={() => setCdDialogOpen(false)}
            onSubmit={handleCdCreated}
            defaultValues={
              selectedKuenstlerId
                ? { kuenstler_ref: createRecordUrl(APP_IDS.KUENSTLER, selectedKuenstlerId) }
                : undefined
            }
            kuenstlerList={kuenstler}
            enablePhotoScan={AI_PHOTO_SCAN['CdKatalog']}
            enablePhotoLocation={AI_PHOTO_LOCATION['CdKatalog']}
          />

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setCurrentStep(1)}>
              <IconArrowLeft size={16} className="mr-2" />
              Zurück
            </Button>
            <Button disabled={!selectedCdId} onClick={() => setCurrentStep(3)}>
              Weiter
              <IconArrowRight size={16} className="ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* ── STEP 3: Tracks erfassen ── */}
      {currentStep === 3 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Schritt 3: Tracks erfassen</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Füge alle Tracks für{' '}
              <span className="font-medium text-foreground">
                {selectedCd?.fields.cd_titel ?? 'deine CD'}
              </span>{' '}
              hinzu.
            </p>
          </div>

          {/* Live stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border bg-card p-3 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <IconList size={16} className="text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Tracks</p>
                <p className="font-bold text-lg leading-none">{tracks.length}</p>
              </div>
            </div>
            <div className="rounded-xl border bg-card p-3 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <IconClock size={16} className="text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Gesamtdauer</p>
                <p className="font-bold text-base leading-none truncate">
                  {tracks.some(t => t.fields.dauer)
                    ? tracks.map(t => t.fields.dauer ?? '').filter(Boolean).join(', ').slice(0, 20) + (tracks.length > 3 ? '…' : '')
                    : '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Track list */}
          {tracks.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/30 p-8 flex flex-col items-center gap-3 text-center">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
                <IconList size={24} className="text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium text-sm">Noch keine Tracks vorhanden</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Füge den ersten Track hinzu.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {tracks.map(track => (
                <div
                  key={track.record_id}
                  className="flex items-center gap-3 p-3 rounded-xl border bg-card overflow-hidden"
                >
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0 text-xs font-bold text-muted-foreground">
                    {track.fields.tracknummer ?? '—'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {track.fields.track_titel ?? '(Kein Titel)'}
                    </p>
                    {(track.fields.komponist || track.fields.dauer) && (
                      <p className="text-xs text-muted-foreground truncate">
                        {[track.fields.komponist, track.fields.dauer]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                  {track.fields.dauer && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                      <IconClock size={12} />
                      <span>{track.fields.dauer}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Add track button */}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setTrackDialogOpen(true)}
          >
            <IconPlus size={16} className="mr-2" />
            Track hinzufügen
          </Button>

          <TitellisteDialog
            open={trackDialogOpen}
            onClose={() => setTrackDialogOpen(false)}
            onSubmit={handleTrackCreated}
            defaultValues={
              selectedCdId
                ? {
                    cd_ref: createRecordUrl(APP_IDS.CD_KATALOG, selectedCdId),
                    tracknummer: tracks.length + 1,
                  }
                : undefined
            }
            cd_katalogList={cdKatalog}
            enablePhotoScan={AI_PHOTO_SCAN['Titelliste']}
            enablePhotoLocation={AI_PHOTO_LOCATION['Titelliste']}
          />

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setCurrentStep(2)}>
              <IconArrowLeft size={16} className="mr-2" />
              Zurück
            </Button>
            <Button onClick={() => setFinished(true)}>
              <IconCircleCheck size={16} className="mr-2" />
              Fertigstellen
            </Button>
          </div>
        </div>
      )}
    </IntentWizardShell>
  );
}
