import { Link } from "@tanstack/react-router";
import { CalendarClock, ChevronRight, Scissors } from "lucide-react";
import { Money, PayBadge, StatusBadge } from "@/components/ui-bits";
import { fmtDateShort, isOverdue } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STATUS_KEYS = {
  Received: "received",
  Cutting: "cutting",
  Sewing: "sewing",
  Trial: "trial",
  Ready: "ready",
  Delivered: "delivered",
};

export default function OrderCard({ order, onStatusChange }) {
  const { t } = useLang();
  const late = isOverdue(order);
  const items = order.items || [];
  const first = items[0];
  const extra = items.length - 1;

  return (
    <div className="card-soft p-4">
      <div className="flex items-start justify-between gap-2">
        <Link to="/orders/$orderId" params={{ orderId: order.id }} className="min-w-0 flex-1">
          <p className="truncate font-heading text-[17px] text-brand-navy">{order.customer_name}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {order.invoice_number} · {first ? `${first.name}${first.quantity > 1 ? ` ×${first.quantity}` : ""}` : t("no_items")}
            {extra > 0 ? ` ${t("more_count", { n: extra })}` : ""}
          </p>
        </Link>
        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <StatusBadge value={order.status} />
        <PayBadge value={order.payment_status} />
        <span
          className={cn(
            "ml-auto inline-flex items-center gap-1 text-xs font-semibold",
            late ? "text-unpaid" : "text-muted-foreground",
          )}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          {late ? `${t("overdue")} · ` : `${t("due_label")} `}
          {fmtDateShort(order.delivery_date)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{t("balance")}</p>
          <Money value={order.balance} className={cn("text-sm font-bold", order.balance > 0 ? "text-unpaid" : "text-paid")} />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={order.status}
            onChange={(e) => onStatusChange?.(order, e.target.value)}
            className="h-10 rounded-xl border border-border bg-white px-2 text-xs font-semibold text-brand-navy"
          >
            {["Received", "Cutting", "Sewing", "Trial", "Ready", "Delivered"].map((s) => (
              <option key={s} value={s}>
                {t(STATUS_KEYS[s])}
              </option>
            ))}
          </select>
          <Link
            to="/orders/$orderId"
            params={{ orderId: order.id }}
            className="inline-flex h-10 items-center gap-1 rounded-xl bg-brand-soft px-3 text-xs font-bold text-brand-navy"
          >
            <Scissors className="h-3.5 w-3.5" /> {t("open")}
          </Link>
        </div>
      </div>
    </div>
  );
}