import type { CdKatalog, Kuenstler } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil, IconFileText } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

interface CdKatalogViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: CdKatalog | null;
  onEdit: (record: CdKatalog) => void;
  kuenstlerList: Kuenstler[];
}

export function CdKatalogViewDialog({ open, onClose, record, onEdit, kuenstlerList }: CdKatalogViewDialogProps) {
  function getKuenstlerDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return kuenstlerList.find(r => r.record_id === id)?.fields.kuenstler_name ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>CD-Katalog anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">CD-Titel / Albumtitel</Label>
            <p className="text-sm">{record.fields.cd_titel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Künstler / Band</Label>
            <p className="text-sm">{getKuenstlerDisplayName(record.fields.kuenstler_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Erscheinungsjahr</Label>
            <p className="text-sm">{record.fields.erscheinungsjahr ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Label / Plattenfirma</Label>
            <p className="text-sm">{record.fields.label ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Genre</Label>
            <Badge variant="secondary">{record.fields.cd_genre?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Anzahl Tracks</Label>
            <p className="text-sm">{record.fields.anzahl_tracks ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gesamtlaufzeit</Label>
            <p className="text-sm">{record.fields.laufzeit ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zustand</Label>
            <Badge variant="secondary">{record.fields.zustand?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kaufdatum</Label>
            <p className="text-sm">{formatDate(record.fields.kaufdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kaufpreis (€)</Label>
            <p className="text-sm">{record.fields.kaufpreis ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Barcode / EAN</Label>
            <p className="text-sm">{record.fields.barcode ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Cover-Bild</Label>
            {record.fields.cover ? (
              <div className="relative w-full rounded-lg bg-muted overflow-hidden border">
                <img src={record.fields.cover} alt="" className="w-full h-auto object-contain" />
              </div>
            ) : <p className="text-sm text-muted-foreground">—</p>}
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kommentar</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.kommentar ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}