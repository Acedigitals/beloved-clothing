import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Upload } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loading } from "@/components/ui-bits";
import { loadSettings } from "@/lib/settings";
import { saveSettings } from "@/lib/server-fns";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/_authed/more/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { t } = useLang();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    loadSettings().then((s) => setForm(s));
  }, []);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const patch = {
        business_name: form.business_name,
        tagline: form.tagline,
        address: form.address,
        phone: form.phone,
        email: form.email,
        logo_url: form.logo_url,
        bank_name: form.bank_name,
        account_number: form.account_number,
        account_name: form.account_name,
        terms: form.terms,
        reminder_days: Number(form.reminder_days) || 3,
      };
      await saveSettings({ data: { id: form.id, patch } });
      toast.success(t("settings_saved"));
    } catch (e) {
      toast.error(t("settings_save_failed"));
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      set("logo_url", file_url);
      toast.success(t("logo_uploaded"));
    } catch (e) {
      toast.error(t("logo_failed"));
    } finally {
      setUploading(false);
    }
  };

  if (!form) return <Loading label={t("loading_settings")} />;

  return (
    <div className="space-y-4 pb-10">
      <Link to="/more" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-navy">
        <ArrowLeft className="h-4 w-4" /> {t("back")}
      </Link>
      <h1 className="font-heading text-2xl text-brand-navy">{t("business_settings")}</h1>

      <div className="card-soft space-y-4 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("business_details")}</p>
        <div>
          <Label className="text-sm font-semibold">{t("business_name")}</Label>
          <Input value={form.business_name} onChange={(e) => set("business_name", e.target.value)} className="mt-1.5 h-12 text-base" />
        </div>
        <div>
          <Label className="text-sm font-semibold">{t("tagline")}</Label>
          <Input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} className="mt-1.5 h-12 text-base" />
        </div>
        <div>
          <Label className="text-sm font-semibold">{t("address")}</Label>
          <Textarea value={form.address} onChange={(e) => set("address", e.target.value)} className="mt-1.5 min-h-16 text-base" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-sm font-semibold">{t("phone")}</Label>
            <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" className="mt-1.5 h-12 text-base" />
          </div>
          <div>
            <Label className="text-sm font-semibold">{t("email")}</Label>
            <Input value={form.email} onChange={(e) => set("email", e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
        </div>

        <div>
          <Label className="text-sm font-semibold">{t("logo")}</Label>
          <div className="mt-1.5 flex items-center gap-3">
            {form.logo_url ? (
              <img src={form.logo_url} alt={t("logo")} className="h-16 w-16 rounded-full object-cover ring-1 ring-brand-gold/40" />
            ) : null}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => uploadLogo(e.target.files?.[0])}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="h-11 text-sm"
            >
              {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              {uploading ? t("uploading") : t("upload_logo")}
            </Button>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">{t("logo_note")}</p>
        </div>
      </div>

      <div className="card-soft space-y-4 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("bank_details")}</p>
        <div>
          <Label className="text-sm font-semibold">{t("bank")}</Label>
          <Input value={form.bank_name} onChange={(e) => set("bank_name", e.target.value)} className="mt-1.5 h-12 text-base" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-sm font-semibold">{t("account_number")}</Label>
            <Input value={form.account_number} onChange={(e) => set("account_number", e.target.value)} inputMode="numeric" className="mt-1.5 h-12 text-base" />
          </div>
          <div>
            <Label className="text-sm font-semibold">{t("account_name")}</Label>
            <Input value={form.account_name} onChange={(e) => set("account_name", e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
        </div>
      </div>

      <div className="card-soft space-y-4 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("invoice_terms")}</p>
        <div>
          <Label className="text-sm font-semibold">{t("terms")}</Label>
          <Textarea value={form.terms} onChange={(e) => set("terms", e.target.value)} className="mt-1.5 min-h-32 text-sm" />
        </div>
        <div>
          <Label className="text-sm font-semibold">{t("reminder_days")}</Label>
          <Input
            value={form.reminder_days}
            onChange={(e) => set("reminder_days", e.target.value)}
            inputMode="numeric"
            className="mt-1.5 h-12 w-24 text-base"
          />
        </div>
      </div>

      <Button
        onClick={save}
        disabled={saving}
        className="min-h-12 w-full bg-brand-navy text-base font-semibold text-white hover:bg-brand-navy/90"
      >
        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {saving ? t("saving") : t("save_settings")}
      </Button>
    </div>
  );
}