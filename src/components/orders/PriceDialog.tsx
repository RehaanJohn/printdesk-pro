import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatINR } from "@/lib/pricing";

// Typing the price by hand: for a website request that needs a quote, or a price agreed with the customer.
// Saves the order's quoted_price; the customer's order page and the margin use it straight away.

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: string;
  current: number;
  suggestions: { label: string; value: number }[];
  priceDescription?: string;
  onSave: (price: number) => Promise<boolean>;
}

export function PriceDialog({ open, onOpenChange, customer, current, suggestions, onSave, priceDescription }: Props) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValue(current ? String(current) : suggestions[0] ? String(Math.round(suggestions[0].value)) : "");
    setError("");
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps -- fill once each time it opens

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(value);
    if (!value.trim() || !Number.isFinite(price) || price < 0 || price > 10_000_000) {
      setError("Enter the price in rupees, like 450.");
      return;
    }
    setSaving(true);
    try {
      if (await onSave(Math.round(price * 100) / 100)) onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Set the price</DialogTitle>
            <DialogDescription className="text-xs">
              {priceDescription ?? `What ${customer} pays, shipping included.`} {current ? `Now ${formatINR(current)}.` : "No price yet."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 py-4">
            <Label htmlFor="pd-price" className="pd-label">Price (₹)</Label>
            <Input id="pd-price" type="number" inputMode="decimal" min="0" step="1" value={value} autoFocus
              onChange={(e) => { setValue(e.target.value); setError(""); }}
              aria-invalid={!!error || undefined} aria-describedby={error ? "pd-price-error" : undefined}
              className="font-mono text-base font-semibold" placeholder="450" />
            {error && <p id="pd-price-error" className="text-xs text-rose-300">{error}</p>}
            {suggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {suggestions.map((s) => (
                  <button key={s.label} type="button" onClick={() => { setValue(String(Math.round(s.value))); setError(""); }}
                    className="rounded-xs border border-border bg-card px-2 py-1 text-[11px] text-muted-foreground hover:border-primary/50 hover:text-foreground">
                    Use {s.label} · <span className="font-mono">{formatINR(s.value)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save price"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
