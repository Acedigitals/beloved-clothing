import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Scissors } from "lucide-react";
import { base44 } from "@/api/base44Client";
import OrderCard from "@/components/OrderCard";
import { EmptyState, Loading, PageHeader } from "@/components/ui-bits";
import { listAll, useAsync } from "@/lib/db";
import { isDueToday, isOverdue } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/orders/")({
  component: OrdersPage,
});

const CHIPS = [
  { value: "All", key: "all" },
  { value: "Due Today", key: "due_today" },
  { value: "Overdue", key: "overdue" },
  { value: "Ready", key: "ready" },
  { value: "Unpaid", key: "unpaid" },
];

function OrdersPage() {
  const { t } = useLang();
  const [chip, setChip] = useState("All");
  const { data: orders, loading, reload } = useAsync(
    () => listAll("Order", {}, { sort: "-created_date", limit: 300 }),
    [],
  );

  const rows = useMemo(() => {
    const all = orders || [];
    if (chip === "Due Today") return all.filter(isDueToday);
    if (chip === "Overdue") return all.filter(isOverdue);
    if (chip === "Ready") return all.filter((o) => o.status === "Ready");
    if (chip === "Unpaid") return all.filter((o) => (o.balance || 0) > 0);
    return all;
  }, [orders, chip]);

  const changeStatus = async (order, status) => {
    try {
      await base44.entities.Order.update(order.id, { status });
      toast.success(`${order.customer_name} → ${t(status.toLowerCase())}`);
      reload();
    } catch (e) {
      toast.error(t("could_not_change_status"));
    }
  };

  return (
    <div>
      <PageHeader title={t("orders")} subtitle={t("orders_total", { n: (orders || []).length })} />

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {CHIPS.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setChip(c.value)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              chip === c.value
                ? "border-brand-navy bg-brand-navy text-white"
                : "border-border bg-white text-brand-navy",
            )}
          >
            {t(c.key)}
          </button>
        ))}
      </div>

      {loading ? <Loading label={t("loading_orders")} /> : null}

      {!loading && rows.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title={t("no_orders_yet")}
          text={t("no_orders_text")}
          actionLabel={`+ ${t("new_order")}`}
          to="/orders/new"
        />
      ) : null}

      <div className="space-y-3">
        {rows.map((o) => (
          <OrderCard key={o.id} order={o} onStatusChange={changeStatus} />
        ))}
      </div>

      {!loading && rows.length ? (
        <p className="mt-6 text-center text-xs text-muted-foreground">
          {t("showing_orders", { n: rows.length })}
        </p>
      ) : null}

      <Link to="/orders/new" className="sr-only">
        {t("new_order")}
      </Link>
    </div>
  );
}