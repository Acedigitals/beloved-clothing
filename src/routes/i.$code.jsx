import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Loader2, MessageCircle, ShieldCheck, Wallet } from "lucide-react";
import { getPublicInvoice } from "@/lib/server-fns";
import { fmtDate } from "@/lib/format";
import { naira } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { LOGO_URL, Loading } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/i/$code")({
  ssr: false,
  validateSearch: (search) => ({
    paid: search.paid ? String(search.paid) : undefined,
    reference: search.reference ? String(search.reference) : undefined,
  }),
  component: PublicInvoice,
});

const STEPS = ["Received", "Cutting", "Sewing", "Ready", "Delivered"];

function PublicInvoice() {
  const { code } = Route.useParams();
  const search = Route.useSearch();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  const load = async () => {
    try {
      const result = await getPublicInvoice({ data: { code } });
      setData(result);
    } catch (e) {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      if (search.paid && search.reference) {
        try {
          const res = await fetch("/api/public-routes/paystack-verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reference: search.reference, code }),
          });
          const json = await res.json();
          if (json?.ok) toast.success("Payment received — thank you!");
        } catch (e) {
          /* the webhook will still record it */
        }
      }
      load();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const pay = async () => {
    setPaying(true);
    try {
      const res = await fetch("/api/public-routes/paystack-init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, origin: window.location.origin }),
      });
      const json = await res.json();
      if (!res.ok || !json?.authorization_url) throw new Error(json?.error || "Payment unavailable");
      window.location.href = json.authorization_url;
    } catch (e) {
      toast.error("Payment is not available right now. Please pay by bank transfer.");
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-cream">
        <Loading label="Opening your invoice…" />
      </div>
    );
  }

  if (!data?.order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-brand-cream px-6 text-center">
        <p className="font-heading text-xl text-brand-navy">Invoice not found</p>
        <p className="text-sm text-muted-foreground">Please check the link your tailor sent you.</p>
      </div>
    );
  }

  const { order, payments, settings } = data;
  const logo = settings.logo_url || LOGO_URL;
  const activeIndex = Math.max(0, STEPS.indexOf(order.status));
  const balance = Number(order.balance) || 0;

  return (
    <div className="min-h-screen bg-brand-cream pb-10">
      <header className="navy-band px-5 pb-8 pt-7 text-white">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <img src={logo} alt="Logo" className="h-14 w-14 rounded-full bg-white object-cover ring-1 ring-brand-gold/50" />
          <div>
            <p className="font-heading text-lg font-semibold tracking-tight">{settings.business_name}</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-brand-gold">{settings.tagline}</p>
          </div>
          <span className="ml-auto rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">{order.invoice_number}</span>
        </div>
      </header>

      <main className="mx-auto -mt-5 max-w-lg space-y-3 px-4">
        <div className="card-soft p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Invoice for</p>
          <p className="font-heading text-xl text-brand-navy">{order.customer_name}</p>
          <p className="text-xs text-muted-foreground">Delivery {fmtDate(order.delivery_date)}</p>

          <div className="mt-4 flex items-center gap-1">
            {STEPS.map((s, i) => (
              <div key={s} className="flex-1">
                <div className={cn("h-1.5 rounded-full", i <= activeIndex ? "bg-brand-gold" : "bg-border")} />
                <p className={cn("mt-1 text-center text-[9px] font-semibold", i <= activeIndex ? "text-brand-navy" : "text-muted-foreground")}>
                  {s}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="card-soft p-4">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Amount paid</p>
            <p className="font-heading text-xl text-paid">{naira(order.amount_paid)}</p>
          </div>
          <div className="card-soft p-4">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Amount due</p>
            <p className={cn("font-heading text-xl", balance > 0 ? "text-unpaid" : "text-paid")}>{naira(balance)}</p>
          </div>
        </div>

        {balance > 0 ? (
          <button
            type="button"
            onClick={pay}
            disabled={paying}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-gold py-4 text-base font-bold text-brand-navy shadow-[0_14px_30px_-12px_rgba(201,162,39,0.9)] active:scale-[0.99]"
          >
            {paying ? <Loader2 className="h-5 w-5 animate-spin" /> : <Wallet className="h-5 w-5" />}
            {paying ? "Opening checkout…" : `Pay ${naira(balance)} now`}
          </button>
        ) : (
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 py-4 text-sm font-bold text-paid">
            <ShieldCheck className="h-5 w-5" /> Fully paid — thank you!
          </div>
        )}

        <div className="card-soft p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-gold">Or transfer to</p>
          <p className="mt-1 text-sm font-semibold text-brand-navy">{settings.bank_name}</p>
          <div className="mt-1 flex items-center gap-2">
            <p className="num font-heading text-xl text-brand-navy">{settings.account_number}</p>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(settings.account_number || "");
                toast.success("Account number copied");
              }}
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-brand-soft px-3 text-xs font-bold text-brand-navy"
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </button>
          </div>
          <p className="text-xs text-muted-foreground">{settings.account_name}</p>
        </div>

        <a
          href={waLink(
            settings.phone,
            `Hello ${settings.business_name}, this is ${order.customer_name} about invoice ${order.invoice_number}.`,
          )}
          target="_blank"
          rel="noopener"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 text-sm font-bold text-white"
        >
          <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
        </a>

        <div className="card-soft p-4">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Items</p>
          <div className="space-y-2">
            {(order.items || []).map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-brand-navy">
                  {item.name} <span className="text-muted-foreground">×{item.quantity}</span>
                </span>
                <span className="num font-semibold">{naira((item.quantity || 0) * (item.unit_price || 0))}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between border-t border-border/60 pt-2 text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="num font-bold text-brand-navy">{naira(order.total)}</span>
          </div>
        </div>

        {payments.length ? (
          <div className="card-soft p-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Payments</p>
            <div className="space-y-1.5">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Check className="h-3.5 w-3.5 text-paid" />
                    {fmtDate(p.paid_date)} · {p.method}
                  </span>
                  <span className="num font-semibold text-brand-navy">{naira(p.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {settings.terms ? (
          <div className="card-soft p-4">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Terms</p>
            <div className="whitespace-pre-line text-[11.5px] leading-relaxed text-muted-foreground">{settings.terms}</div>
          </div>
        ) : null}

        <div className="pb-4 text-center text-[11px] text-muted-foreground">
          <p className="font-semibold text-brand-navy">{settings.address}</p>
          <p>
            {settings.phone} · {settings.email}
          </p>
          <p className="mt-2 font-heading text-sm text-brand-gold">YOU MAKE IT BELOVED!</p>
        </div>
      </main>
    </div>
  );
}