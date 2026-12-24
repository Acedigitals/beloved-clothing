import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronRight,
  LogOut,
  MessageSquare,
  Ruler,
  Settings as SettingsIcon,
  Shirt,
  Languages,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n";
import { Brand } from "@/components/ui-bits";

export const Route = createFileRoute("/_authed/more")({
  component: MorePage,
});

const ITEMS = [
  { to: "/more/settings", icon: SettingsIcon, labelKey: "business_settings", hintKey: "hint_settings" },
  { to: "/more/outfits", icon: Shirt, labelKey: "outfits_prices", hintKey: "hint_outfits" },
  { to: "/more/templates", icon: Ruler, labelKey: "measurement_templates", hintKey: "hint_templates" },
  { to: "/more/messages", icon: MessageSquare, labelKey: "whatsapp_messages", hintKey: "hint_messages" },
  { to: "/more/languages", icon: Languages, labelKey: "languages", hintKey: "hint_languages" },
  { to: "/mfa", icon: ShieldCheck, labelKey: "authenticator_app", hintKey: "hint_authenticator" },
];

function MorePage() {
  const { logout } = useAuth();
  const { t } = useLang();

  return (
    <div className="space-y-4">
      <div className="navy-band rounded-2xl p-5 text-white">
        <Brand light />
        <p className="mt-3 text-sm text-white/70">
          9 flat Igbo-agboin, Ogbomosho, Oyo State
          <br />
          07066223883 · infobelovedclothing645@gmail.com
        </p>
      </div>

      <div className="space-y-2">
        {ITEMS.map((item) => (
          <Link key={item.to} to={item.to} className="card-soft flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-navy">
              <item.icon className="h-5 w-5" strokeWidth={1.7} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-brand-navy">{t(item.labelKey)}</p>
              <p className="truncate text-xs text-muted-foreground">{t(item.hintKey)}</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        ))}
      </div>

      <button
        type="button"
        onClick={() => logout()}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-white py-3.5 text-sm font-semibold text-unpaid"
      >
        <LogOut className="h-4 w-4" /> {t("sign_out")}
      </button>

      <p className="pb-4 text-center text-[11px] text-muted-foreground">Beloved Clothing · Adequate &amp; Affirm</p>
    </div>
  );
}