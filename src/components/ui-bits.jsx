import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/i18n";
import { Loader2 } from "lucide-react";

export const LOGO_URL =
  "https://media.base44.com/images/public/user_6b2691d1eb7394e9cbed6bdc/86690b582bf6d8ec841c9e8d99afa5ac_IMG-20261219-WA0004.jpg";

export function Brand({ size = "md", light = false, logoUrl }) {
  const dims = size === "lg" ? "h-14 w-14" : size === "sm" ? "h-9 w-9" : "h-11 w-11";
  return (
    <div className="flex items-center gap-3">
      <img
        src={logoUrl || LOGO_URL}
        alt="Beloved Clothing"
        className={cn(dims, "rounded-full object-cover ring-1 ring-brand-gold/40 bg-white")}
      />
      <div className="leading-tight">
        <p className={cn("font-heading font-semibold tracking-tight", light ? "text-white" : "text-brand-navy", size === "lg" ? "text-xl" : "text-[15px]")}>
          BELOVED CLOTHING
        </p>
        <p className={cn("text-[11px] uppercase tracking-[0.18em]", light ? "text-brand-gold" : "text-brand-gold")}>
          Adequate &amp; Affirm
        </p>
      </div>
    </div>
  );
}

const ORDER_STYLES = {
  Received: "bg-sky-50 text-sky-700 border-sky-200",
  Cutting: "bg-violet-50 text-violet-700 border-violet-200",
  Sewing: "bg-amber-50 text-amber-800 border-amber-200",
  Trial: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Ready: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Delivered: "bg-slate-100 text-slate-600 border-slate-200",
};

const PAY_STYLES = {
  Paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Part-paid": "bg-orange-50 text-orange-700 border-orange-200",
  Unpaid: "bg-red-50 text-red-700 border-red-200",
};

const ORDER_KEYS = {
  Received: "received",
  Cutting: "cutting",
  Sewing: "sewing",
  Trial: "trial",
  Ready: "ready",
  Delivered: "delivered",
};

const PAY_KEYS = { Paid: "paid", "Part-paid": "part_paid", Unpaid: "unpaid" };

export function StatusBadge({ value, className }) {
  const { t } = useLang();
  if (!value) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
        ORDER_STYLES[value] || "bg-muted text-muted-foreground border-border",
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {t(ORDER_KEYS[value] || value)}
    </span>
  );
}

export function PayBadge({ value, className }) {
  const { t } = useLang();
  if (!value) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        PAY_STYLES[value] || "bg-muted text-muted-foreground border-border",
        className,
      )}
    >
      {t(PAY_KEYS[value] || value)}
    </span>
  );
}

export function Money({ value, className }) {
  const n = Number(value) || 0;
  return <span className={cn("num", className)}>₦{n.toLocaleString("en-NG", { maximumFractionDigits: 0 })}</span>;
}

export function EmptyState({ icon: Icon, title, text, actionLabel, to, onClick }) {
  return (
    <div className="card-soft flex flex-col items-center gap-3 px-6 py-12 text-center">
      {Icon ? (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-navy">
          <Icon className="h-7 w-7" strokeWidth={1.6} />
        </div>
      ) : null}
      <p className="font-heading text-lg text-brand-navy">{title}</p>
      {text ? <p className="max-w-xs text-sm text-muted-foreground">{text}</p> : null}
      {actionLabel && to ? (
        <Link
          to={to}
          className="mt-1 inline-flex min-h-11 items-center rounded-full bg-brand-navy px-5 text-sm font-semibold text-white"
        >
          {actionLabel}
        </Link>
      ) : null}
      {actionLabel && onClick ? (
        <button
          type="button"
          onClick={onClick}
          className="mt-1 inline-flex min-h-11 items-center rounded-full bg-brand-navy px-5 text-sm font-semibold text-white"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function Loading({ label }) {
  const { t } = useLang();
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      {label || t("loading")}
    </div>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="font-heading text-lg text-brand-navy">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, right }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-heading text-2xl text-brand-navy sm:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {right}
    </div>
  );
}