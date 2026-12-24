import { fmtDate } from "@/lib/format";

export default function MeasurementCardDoc({ measurement, settings }) {
  const sections = measurement?.sections || [];
  const values = measurement?.values || {};

  return (
    <div className="print-sheet mx-auto w-full max-w-[760px] bg-white p-6 text-[13px] text-brand-navy sm:p-9">
      <div className="flex items-center justify-between border-b-2 border-brand-navy pb-4">
        <div className="flex items-center gap-3">
          {settings?.logo_url ? (
            <img src={settings.logo_url} alt="Logo" className="h-14 w-14 rounded-full object-cover ring-1 ring-brand-gold/40" />
          ) : null}
          <div>
            <p className="font-heading text-lg font-semibold">{settings?.business_name || "BELOVED CLOTHING"}</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-brand-gold">{settings?.tagline}</p>
            <p className="text-[11px] text-muted-foreground">{settings?.phone}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-heading text-xl">MEASUREMENT CARD</p>
          <p className="text-[11px] text-muted-foreground">{fmtDate(measurement?.taken_on)}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-brand-soft px-4 py-3 sm:grid-cols-4">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-brand-navy/60">Customer</p>
          <p className="font-semibold">{measurement?.customer_name}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-brand-navy/60">Cloth number</p>
          <p className="font-semibold">{measurement?.cloth_number || "—"}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-brand-navy/60">Outfit</p>
          <p className="font-semibold">{measurement?.outfit_name || measurement?.template_name}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-brand-navy/60">Quantity</p>
          <p className="font-semibold">{measurement?.quantity || 1}</p>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {sections.map((section) => {
          const rows = (section.fields || []).filter((f) => values[f.key] !== undefined && values[f.key] !== "");
          if (!rows.length) return null;
          return (
            <div key={section.name}>
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-gold">{section.name}</p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
                {rows.map((f) => (
                  <div key={f.key} className="flex justify-between border-b border-dashed border-border/80 py-1">
                    <span className="text-muted-foreground">{f.label}</span>
                    <span className="num font-semibold">{values[f.key]}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-[10px] text-muted-foreground">All measurements are in inches.</p>
    </div>
  );
}