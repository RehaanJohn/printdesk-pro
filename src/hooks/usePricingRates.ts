import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { PricingRates } from "@/lib/pricing";
import { DEFAULT_RATES } from "@/lib/pricing";

export function usePricingRates() {
  const [rates, setRates] = useState<PricingRates>(DEFAULT_RATES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from("pricing_rates").select("*").limit(1).maybeSingle();
      if (error) {
        console.error("Failed to load pricing rates:", error);
        // keep DEFAULT_RATES
      } else if (data) {
        setRates({
          id: data.id,
          filament_cost_per_gram: Number(data.filament_cost_per_gram),
          machine_rate_per_hour: Number(data.machine_rate_per_hour),
          electricity_rate_per_hour: Number(data.electricity_rate_per_hour),
          maintenance_pct: Number(data.maintenance_pct),
          risk_pct: Number(data.risk_pct),
          labour_pct: Number(data.labour_pct),
          design_pct: Number(data.design_pct),
          packaging_flat: Number(data.packaging_flat),
          profit_margin_pct: Number(data.profit_margin_pct),
        });
      }
    } catch (err) {
      console.error("Unexpected error loading pricing rates:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(async (next: PricingRates) => {
    setSaving(true);
    try {
      if (next.id) {
        const { error } = await supabase
          .from("pricing_rates")
          .update({
            filament_cost_per_gram: next.filament_cost_per_gram,
            machine_rate_per_hour: next.machine_rate_per_hour,
            electricity_rate_per_hour: next.electricity_rate_per_hour,
            maintenance_pct: next.maintenance_pct,
            risk_pct: next.risk_pct,
            labour_pct: next.labour_pct,
            design_pct: next.design_pct,
            packaging_flat: next.packaging_flat,
            profit_margin_pct: next.profit_margin_pct,
          })
          .eq("id", next.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("pricing_rates").insert(next).select().single();
        if (error) throw error;
        next.id = data.id;
      }
      setRates(next);
    } finally {
      setSaving(false);
    }
  }, []);

  return { rates, setRates, loading, saving, save, reload: load };
}
