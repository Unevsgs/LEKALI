import { useCallback, useEffect, useState } from 'react';
import { Loader2, Percent } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { Notice } from '@/features/auth/FormBits';
import { useAuth } from '@/features/auth/AuthProvider';
import { ADMIN_ROLES } from '@/features/auth/types';
import { templateLabel } from '@/features/catalog/ProductCard';
import type { TemplateType } from '@/features/catalog/types';

interface Rule { template: TemplateType; rate_bps: number }

export function AdminCommission() {
  const { hasRole } = useAuth();
  const canEdit = hasRole(ADMIN_ROLES);
  const [rules, setRules] = useState<Rule[] | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from('commission_rules').select('template, rate_bps').order('rate_bps', { ascending: false });
    if (err) {
      console.error('commission failed', err);
      return setError(true);
    }
    const list = (data ?? []) as Rule[];
    setError(false);
    setRules(list);
    setDraft(Object.fromEntries(list.map((r) => [r.template, (r.rate_bps / 100).toString()])));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(r: Rule) {
    const pct = Number(draft[r.template]);
    if (!Number.isFinite(pct) || pct < 0 || pct > 50) return toast.error('Enter a rate between 0 and 50%.');
    setBusy(r.template);
    const { error: err } = await supabase.rpc('admin_set_commission', { p_template: r.template, p_rate_bps: Math.round(pct * 100) });
    setBusy(null);
    if (err) {
      console.error('commission save failed', err);
      return toast.error('Could not save that rate.');
    }
    toast.success(`${templateLabel[r.template]} commission set to ${pct}%`);
    load();
  }

  if (error) return <Notice tone="error">Could not load commission rates. Please refresh.</Notice>;

  return (
    <div>
      <h2 className="text-xl font-bold text-foreground">Commission</h2>
      <p className="mt-1 text-sm text-muted-foreground">Lekali's cut, taken when a held payment is released. New rates apply to orders delivered from now on.</p>
      {!rules ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="shimmer h-20 rounded-xl border" />)}</div>
      ) : (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {rules.map((r) => {
            const dirty = draft[r.template] !== (r.rate_bps / 100).toString();
            return (
              <li key={r.template} className="flex items-center gap-3 rounded-2xl border bg-card/40 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-brand"><Percent className="h-4 w-4" /></span>
                <p className="min-w-0 flex-1 truncate text-sm font-bold text-foreground">{templateLabel[r.template]}</p>
                <div className="relative w-20">
                  <input type="number" min={0} max={50} step={0.5} disabled={!canEdit} value={draft[r.template] ?? ''} onChange={(e) => setDraft((d) => ({ ...d, [r.template]: e.target.value }))} aria-label={`${templateLabel[r.template]} rate`} className="h-9 w-full rounded-lg border bg-background/60 pl-3 pr-6 text-sm font-bold text-foreground outline-none focus:border-primary/70 disabled:opacity-60" />
                  <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                </div>
                {canEdit && (
                  <button type="button" disabled={!dirty || busy === r.template} onClick={() => save(r)} className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-40">
                    {busy === r.template && <Loader2 className="h-3 w-3 animate-spin" />} Save
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
