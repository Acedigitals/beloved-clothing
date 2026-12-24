import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Phone, Search, UserPlus, Users } from "lucide-react";
import CustomerDialog from "@/components/CustomerDialog";
import { EmptyState, Loading, Money, PageHeader } from "@/components/ui-bits";
import { listAll, useAsync } from "@/lib/db";
import { useLang } from "@/lib/i18n";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authed/customers/")({
  component: CustomersPage,
});

function CustomersPage() {
  const { t } = useLang();
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const { data, loading, reload } = useAsync(async () => {
    const [customers, orders] = await Promise.all([
      listAll("Customer", {}, { sort: "name", limit: 300 }),
      listAll("Order", {}, { limit: 500 }),
    ]);
    return { customers, orders };
  }, []);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const orders = data?.orders || [];
    return (data?.customers || [])
      .map((c) => {
        const own = orders.filter((o) => o.customer_id === c.id);
        return {
          ...c,
          orderCount: own.length,
          owed: own.reduce((s, o) => s + (Number(o.balance) || 0), 0),
        };
      })
      .filter((c) => (!q ? true : `${c.name} ${c.phone || ""}`.toLowerCase().includes(q)));
  }, [data, search]);

  return (
    <div>
      <PageHeader
        title={t("customers")}
        subtitle={t("people_on_books", { n: (data?.customers || []).length })}
        right={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-navy px-4 text-sm font-semibold text-white"
          >
            <UserPlus className="h-4 w-4" /> {t("add_customer")}
          </button>
        }
      />

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("search_name_or_phone")}
          className="h-12 pl-9 text-base"
        />
      </div>

      {loading ? <Loading label={t("loading_customers")} /> : null}

      {!loading && rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t("no_customers_yet")}
          text={t("no_customers_text")}
          actionLabel={t("add_customer")}
          onClick={() => setAddOpen(true)}
        />
      ) : null}

      <div className="space-y-3">
        {rows.map((c) => (
          <Link key={c.id} to="/customers/$customerId" params={{ customerId: c.id }} className="card-soft block p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-heading text-[17px] text-brand-navy">{c.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <Phone className="h-3 w-3" /> {c.phone || t("no_phone")} · {c.gender}
                </p>
              </div>
              {c.owed > 0 ? (
                <span className="shrink-0 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-unpaid">
                  {t("owes")} <Money value={c.owed} />
                </span>
              ) : (
                <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-paid">
                  {t("clear")}
                </span>
              )}
            </div>
            <p className="mt-3 text-xs font-semibold text-brand-navy/60">{t("order_count", { n: c.orderCount })}</p>
          </Link>
        ))}
      </div>

      <CustomerDialog open={addOpen} onOpenChange={setAddOpen} onSaved={reload} />
    </div>
  );
}