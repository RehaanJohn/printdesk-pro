"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef } from "react";

export function RecordSheet({ open, onOpenChange, title, description, placement = "side", afterClose, children }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  placement?: "side" | "bottom";
  afterClose?: () => boolean;
  children: React.ReactNode;
}) {
  const previous = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 pd-fade-in" />
        <Dialog.Content
          className="pd-sheet"
          data-placement={placement}
          {...(!description ? { "aria-describedby": undefined } : {})}
          onOpenAutoFocus={() => { previous.current = document.activeElement as HTMLElement; }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (!afterClose?.()) previous.current?.focus();
          }}
        >
          <header className="pd-section-header">
            <div className="min-w-0">
              <Dialog.Title className="pd-section-title">{title}</Dialog.Title>
              {description && <Dialog.Description className="mt-1 text-sm text-muted-foreground">{description}</Dialog.Description>}
            </div>
            <Dialog.Close className="pd-icon-button shrink-0" aria-label="Close panel"><X size={18} /></Dialog.Close>
          </header>
          <div className="pd-sheet-body">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
