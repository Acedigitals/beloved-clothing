import { Link, useLocation } from "@tanstack/react-router";
import { Home, Scissors, Users, ChartPie, Menu, Plus, Languages, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/ui-bits";
import { LanguageProvider, useLang } from "@/lib/i18n";
import { listAll, useAsync } from "@/lib/db";
import { isOverdue } from "@/lib/format";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function LanguagePill({ light = false }) {
  const { lang, setLang, languages } = useLang();
  const current = languages.find((l) => l.code === lang) || languages[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold",
          light
            ? "border-white/25 text-white/90 hover:bg-white/10"
            : "border-border text-brand-navy hover:bg-brand-cream",
        )}
      >
        <Languages className="h-3.5 w-3.5" />
        {current.native}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[170px]">
        {languages.map((l) => (
          <DropdownMenuItem key={l.code} onClick={() => setLang(l.code)} className="gap-2 py-2.5">
            <Check className={cn("h-4 w-4", l.code === lang ? "text-brand-gold" : "opacity-0")} />
            {l.native}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NavItem({ to, icon: Icon, label, exact }) {
  const location = useLocation();
  const active = exact ? location.pathname === to : location.pathname.startsWith(to);
  return (
    <Link
      to={to}
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors",
        active ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
      )}
    >
      <Icon className={cn("h-5 w-5", active ? "text-brand-gold" : "text-white/60")} strokeWidth={1.8} />
      {label}
      {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-gold" /> : null}
    </Link>
  );
}

function BottomTab({ to, icon: Icon, label, exact, badge }) {
  const location = useLocation();
  const active = exact ? location.pathname === to : location.pathname.startsWith(to);
  return (
    <Link
      to={to}
      className={cn(
        "relative flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-semibold transition-colors",
        active ? "text-brand-navy" : "text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "flex h-9 w-11 items-center justify-center rounded-xl transition-all",
          active ? "bg-brand-soft text-brand-navy" : "text-muted-foreground",
        )}
      >
        <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.2 : 1.7} />
      </span>
      {label}
      {badge > 0 ? (
        <span className="absolute right-[22%] top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-unpaid px-1 text-[10px] font-bold text-white">
          {badge > 9 ? "9+" : badge}
        </span>
      ) : null}
    </Link>
  );
}

function Shell({ children }) {
  const { t } = useLang();
  const { data: openOrders } = useAsync(() => listAll("Order", {}, { limit: 300 }), []);
  const overdueCount = (openOrders || []).filter(isOverdue).length;
  const items = [
    { to: "/", icon: Home, label: t("home"), exact: true },
    { to: "/orders", icon: Scissors, label: t("orders"), badge: overdueCount },
    { to: "/customers", icon: Users, label: t("customers") },
    { to: "/analysis", icon: ChartPie, label: t("analysis") },
    { to: "/more", icon: Menu, label: t("more") },
  ];

  return (
    <div className="min-h-screen bg-brand-cream/60">
      {/* desktop sidebar */}
      <aside className="navy-band no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col px-4 py-6 lg:flex">
        <div className="px-1 pb-7">
          <Brand light size="sm" />
        </div>
        <nav className="flex flex-col gap-1">
          {items.map((i) => (
            <NavItem key={i.to} {...i} />
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-3">
          <p className="text-[11px] uppercase tracking-[0.16em] text-white/50">Ogbomosho</p>
          <p className="mt-1 text-sm font-semibold text-white">07066223883</p>
          <div className="mt-3">
            <LanguagePill light />
          </div>
        </div>
      </aside>

      {/* mobile header */}
      <header className="no-print sticky top-0 z-30 border-b border-border/70 bg-white/90 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Brand size="sm" />
          <LanguagePill />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-32 pt-4 sm:px-6 lg:pb-16 lg:pl-72 lg:pr-8 lg:pt-8">
        {children}
      </main>

      {/* floating new order */}
      <Link
        to="/orders/new"
        className="no-print fixed bottom-24 right-4 z-30 inline-flex min-h-14 items-center gap-2 rounded-full bg-brand-gold px-5 text-[15px] font-bold text-brand-navy shadow-[0_14px_30px_-10px_rgba(201,162,39,0.85)] transition-transform active:scale-95 lg:bottom-8 lg:left-[15.5rem] lg:right-auto"
      >
        <Plus className="h-5 w-5" strokeWidth={2.6} />
        {t("new_order")}
      </Link>

      {/* mobile bottom nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-stretch px-2">
          {items.map((i) => (
            <BottomTab key={i.to} {...i} />
          ))}
        </div>
      </nav>
    </div>
  );
}

export default function Layout({ children }) {
  return (
    <LanguageProvider>
      <Shell>{children}</Shell>
    </LanguageProvider>
  );
}