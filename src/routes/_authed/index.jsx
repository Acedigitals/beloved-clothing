import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, BellRing, CalendarClock, CheckCircle2, Scissors, Wallet, Users } from "lucide-react";
import { Money, PayBadge, SectionTitle, StatusBadge, Brand, Loading, EmptyState } from "@/components/ui-bits";
import { listAll, useAsync } from "@/lib/db";
import { daysUntil, fmtDateShort, isOverdue, todayISO } from "@/lib/format";
import { loadSettings } from "@/lib/settings";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/")({
  component: Dashboard,
});

function SummaryCard({ label, value, icon: Icon, tone }) {
  const tones = {
    navy: "navy-band text-white",
    gold: "bg-brand-soft text-brand-navy",
    green: "bg-emerald-50 text-emerald-900",
    red: "bg-red-50 text-red-900",
  };
  return (
    <div className={`card-soft overflow-hidden p-4 ${tones[tone]}`}>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] opacity-70">{label}</p>
        <Icon className="h-4 w-4 opacity-60" />
      </div>
      <p className="mt-3 font-heading text-[26px] leading-none">{value}</p>
    </div>
  );
}

function Dashboard() {
  const { t } = useLang();
  const [greetingKey, setGreetingKey] = useState("greeting_morning");
  useEffect(() => {
    const h = new Date().getHours();
    setGreetingKey(h < 12 ? "greeting_morning" : h < 17 ? "greeting_afternoon" : "greeting_evening");
  }, []);

  const { data, loading } = useAsync(async () => {
    const [orders, payments, settings] = await Promise.all([
      listAll("Order", {}, { limit: 500 }),
      listAll("Payment", {}, { sort: "-paid_date", limit: 500 }),
      loadSettings(),
    ]);
    return { orders, payments, settings };
  }, []);

  const view = useMemo(() => {
    const orders = data?.orders || [];
    const payments = data?.payments || [];
    const reminderDays = Number(data?.settings?.reminder_days) || 3;
    const today = todayISO();
    const monthStart = `${today.slice(0, 7)}-01`;

    const receivedThisMonth = payments
      .filter((p) => (p.paid_date || "") >= monthStart)
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const owed = orders.reduce((s, o) => s + (Number(o.balance) || 0), 0);
    const dueWeek = orders.filter((o) => {
      const d = daysUntil(o.delivery_date);
      return o.status !== "Delivered" && d !== null && d >= 0 && d <= 7;
    });
    const ready = orders.filter((o) => o.status === "Ready");

    const attention = [];
    orders.forEach((o) => {
      if (isOverdue(o)) {
        attention.push({
          id: `late-${o.id}`,
          name: o.customer_name,
          text: `${t("late_by", { n: Math.abs(daysUntil(o.delivery_date)) })} · ${o.invoice_number}`,
          tone: "red",
          to: o.id,
        });
      } else {
        const d = daysUntil(o.delivery_date);
        if (o.status !== "Delivered" && d !== null && d >= 0 && d <= reminderDays) {
          attention.push({
            id: `due-${o.id}`,
            name: o.customer_name,
            text: `${d === 0 ? t("delivery_today") : t("delivery_in", { n: d })} · ${o.invoice_number}`,
            tone: "gold",
            to: o.id,
          });
        }
      }
      if (o.trial_date) {
        const trial = daysUntil(o.trial_date);
        if (trial !== null && trial >= 0 && trial <= 7 && o.status !== "Delivered") {
          attention.push({
            id: `trial-${o.id}`,
            name: o.customer_name,
            text: `${t("trial_on", { date: fmtDateShort(o.trial_date) })} · ${o.invoice_number}`,
            tone: "gold",
            to: o.id,
          });
        }
      }
    });
    ready.forEach((o) =>
      attention.push({
        id: `ready-${o.id}`,
        name: o.customer_name,
        text: `${t("ready_for_collection_item")} · ${o.invoice_number}`,
        tone: "green",
        to: o.id,
      }),
    );

    const todayOrders = orders.filter((o) => o.delivery_date === today || o.trial_date === today);

    return {
      receivedThisMonth,
      owed,
      dueWeek: dueWeek.length,
      ready: ready.length,
      attention: attention.slice(0, 6),
      todayOrders,
      recent: payments.slice(0, 5),
    };
  }, [data, t]);

  if (loading) return <Loading label={t("loading_shop")} />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{t(greetingKey)},</p>
          <h1 className="font-heading text-2xl text-brand-navy sm:text-3xl">Beloved Clothing</h1>
        </div>
        <div className="lg:hidden">
          <Brand size="sm" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <SummaryCard label={t("received_this_month")} value={<Money value={view.receivedThisMonth} />} icon={Wallet} tone="navy" />
        <SummaryCard label={t("money_owed")} value={<Money value={view.owed} />} icon={Users} tone="gold" />
        <SummaryCard label={t("due_this_week")} value={view.dueWeek} icon={CalendarClock} tone="green" />
        <SummaryCard label={t("ready_collection")} value={view.ready} icon={CheckCircle2} tone="red" />
      </div>

      <section>
        <SectionTitle action={<Link to="/orders" className="text-xs font-semibold text-brand-gold">{t("view_orders")}</Link>}>
          {t("needs_attention")}
        </SectionTitle>
        {view.attention.length === 0 ? (
          <div className="card-soft px-4 py-6 text-center text-sm text-muted-foreground">
            {t("nothing_attention")}
          </div>
        ) : (
          <div className="space-y-2">
            {view.attention.map((a) => (
              <Link key={a.id} to="/orders/$orderId" params={{ orderId: a.to }} className="card-soft flex items-center gap-3 p-3.5">
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    a.tone === "red" ? "bg-red-50 text-unpaid" : a.tone === "green" ? "bg-emerald-50 text-paid" : "bg-brand-soft text-brand-gold",
                  )}
                >
                  <BellRing className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-brand-navy">{a.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.text}</p>
                </div>
                <ArrowUpRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle>{t("todays_orders")}</SectionTitle>
        {view.todayOrders.length === 0 ? (
          <EmptyState
            icon={Scissors}
            title={t("no_order_today")}
            text={t("no_order_today_text")}
            actionLabel={`+ ${t("new_order")}`}
            to="/orders/new"
          />
        ) : (
          <div className="space-y-2">
            {view.todayOrders.map((o) => (
              <Link key={o.id} to="/orders/$orderId" params={{ orderId: o.id }} className="card-soft block p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-heading text-base text-brand-navy">{o.customer_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {o.invoice_number} · {(o.items || [])[0]?.name || t("orders")}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge value={o.status} />
                    <PayBadge value={o.payment_status} />
                  </div>
                </div>
                <div className={cn("mt-3 flex items-center gap-1.5 text-xs font-semibold", isOverdue(o) ? "text-unpaid" : "text-brand-navy/60")}>
                  <Scissors className="h-3.5 w-3.5" /> {t("due_today")} · {t("balance")} <Money value={o.balance} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle>{t("recent_payments")}</SectionTitle>
        {view.recent.length === 0 ? (
          <div className="card-soft px-4 py-6 text-center text-sm text-muted-foreground">{t("no_payments_yet")}</div>
        ) : (
          <div className="card-soft divide-y divide-border/70">
            {view.recent.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-brand-navy">{p.customer_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.method} · {fmtDateShort(p.paid_date)}
                  </p>
                </div>
                <Money value={p.amount} className="text-sm font-bold text-paid" />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}