import type { Titelliste, CdKatalog } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IconPencil } from '@tabler/icons-react';

interface TitellisteViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Titelliste | null;
  onEdit: (record: Titelliste) => void;
  cd_katalogList: CdKatalog[];
}

export function TitellisteViewDialog({ open, onClose, record, onEdit, cd_katalogList }: TitellisteViewDialogProps) {
  function getCdKatalogDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return cd_katalogList.find(r => r.record_id === id)?.fields.cd_titel ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Titelliste anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">CD / Album</Label>
            <p className="text-sm">{getCdKatalogDisplayName(record.fields.cd_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Tracknummer</Label>
            <p className="text-sm">{record.fields.tracknummer ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Titel des Tracks</Label>
            <p className="text-sm">{record.fields.track_titel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Dauer</Label>
            <p className="text-sm">{record.fields.dauer ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Komponist</Label>
            <p className="text-sm">{record.fields.komponist ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Texter / Songwriter</Label>
            <p className="text-sm">{record.fields.texter ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kommentar</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.track_kommentar ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}