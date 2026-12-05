import { useEffect, useState } from 'react'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input
} from '@hermes/plugin-sdk'

import type { GanttI18n } from './TaskRelations'

/**
 * "Archive without a handoff?" — asked only when the core would refuse the call.
 *
 * Hermes core gates `archive_task`: a card with no completed event, no stored result and
 * no named pin is refused (409). The drawer knows that from the snapshot, so the click
 * opens this dialog instead of sending a call we know it will reject. A card that can
 * prove its handoff archives in one click and never sees this.
 *
 * The pin is required, and it is what core records: an empty "ok" would be the same
 * silence the gate exists to prevent.
 */
export function ArchivePinDialog({
  open,
  taskTitle,
  busy = false,
  i18n,
  onSubmit,
  onClose
}: {
  open: boolean
  taskTitle: string
  busy?: boolean
  i18n: GanttI18n
  onSubmit: (pin: string) => void
  onClose: () => void
}) {
  const [pin, setPin] = useState('')

  // A dialog reopened for another card starts empty: a pin written for the previous one
  // would archive the wrong work under the wrong words.
  useEffect(() => {
    if (open) setPin('')
  }, [open, taskTitle])

  const trimmed = pin.trim()

  return (
    <Dialog open={open} onOpenChange={next => { if (!next) onClose() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n.archivePinTitle}</DialogTitle>
          <DialogDescription>{i18n.archivePinBody}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-medium text-(--ui-text-secondary)" htmlFor="kg-archive-pin">
            {i18n.archivePinLabel}
          </label>
          <Input
            id="kg-archive-pin"
            autoFocus
            value={pin}
            maxLength={200}
            placeholder={i18n.archivePinPlaceholder}
            disabled={busy}
            onChange={event => setPin(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && trimmed && !busy) onSubmit(trimmed)
            }}
          />
          <span className="text-[10px] leading-relaxed text-(--ui-text-quaternary)">
            {taskTitle}
          </span>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>{i18n.cancel}</Button>
          <Button onClick={() => onSubmit(trimmed)} disabled={busy || !trimmed}>
            {i18n.archivePinSubmit}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
