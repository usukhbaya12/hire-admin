"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

// v1.5.0 №7: нийлүүлэгчийн тестийг батлах (орлогын хувьтай) эсвэл тайлбартай буцаах.
export default function ReviewModal({ item, approve, onClose, onSubmit }) {
  const [note, setNote] = useState("");
  const [share, setShare] = useState(item?.supplierShare ?? 50);
  const [busy, setBusy] = useState(false);
  const shareOk = Number.isInteger(+share) && +share >= 0 && +share <= 100;
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{approve ? "Тест батлах" : "Тест буцаах"}: {item?.name}</DialogTitle>
        </DialogHeader>
        {approve && (
          <label className="grid gap-1 text-sm">
            Нийлүүлэгчид ногдох хувь (0–100)
            <Input type="number" min={0} max={100} value={share} onChange={(e) => setShare(e.target.value)} aria-invalid={!shareOk} />
          </label>
        )}
        <label className="grid gap-1 text-sm">
          {approve ? "Тайлбар (заавал биш)" : "Юуг засах вэ"}
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={4} />
        </label>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Болих
          </Button>
          <Button
            disabled={busy || (approve ? !shareOk : !note.trim())}
            onClick={async () => {
              setBusy(true);
              await onSubmit({ approve, note: note.trim(), ...(approve ? { supplierShare: +share } : {}) });
              setBusy(false);
            }}
          >
            {approve ? "Батлах" : "Буцаах"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
