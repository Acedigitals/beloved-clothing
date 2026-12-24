import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loading } from "@/components/ui-bits";
import { STRINGS, useLang } from "@/lib/i18n";
import { loadSettings } from "@/lib/settings";
import { saveSettings } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/more/languages")({
  component: LanguagesPage,
});

const KEYS = Object.keys(STRINGS.en);

function LanguagesPage() {
  const { languages, lang } = useLang();
  const [settings, setSettings] = useState(null);
  const [active, setActive] = useState(lang);
  const [drafts, setDrafts] = useState({});
  const [newLang, setNewLang] = useState({ code: "", label: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings().then((s) => {
      setSettings(s);
      setDrafts(s.translations || {});
    });
  }, []);

  const valueFor = (code, key) =>
    drafts?.[code]?.[key] ?? STRINGS[code]?.[key] ?? "";

  const setValue = (code, key, value) =>
    setDrafts((d) => ({ ...d, [code]: { ...(d[code] || {}), [key]: value } }));

  const save = async () => {
    setSaving(true);
    try {
      await saveSettings({
        data: { id: settings.id, patch: { translations: drafts, extra_languages: settings.extra_languages || [] } },
      });
      toast.success("Translations saved");
    } catch (e) {
      toast.error("Could not save the translations");
    } finally {
      setSaving(false);
    }
  };

  const addLanguage = () => {
    const code = newLang.code.trim().toLowerCase().replace(/[^a-z-]/g, "");
    const label = newLang.label.trim();
    if (code.length < 2 || !label) {
      toast.error("Enter a short code and a name");
      return;
    }
    if (languages.some((l) => l.code === code)) {
      toast.error("That language already exists");
      return;
    }
    const next = [...(settings.extra_languages || []), { code, label, native: label }];
    setSettings((s) => ({ ...s, extra_languages: next }));
    setNewLang({ code: "", label: "" });
    setActive(code);
    toast.success("Language added — now type the translations");
  };

  if (!settings) return <Loading label="Loading languages…" />;

  return (
    <div className="space-y-4 pb-10">
      <Link to="/more" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-navy">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <div>
        <h1 className="font-heading text-2xl text-brand-navy">Languages</h1>
        <p className="mt-1 text-sm text-muted-foreground">Edit any label, or add a new language of your own.</p>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {languages.map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => setActive(l.code)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold",
              active === l.code ? "border-brand-navy bg-brand-navy text-white" : "border-border bg-white text-brand-navy",
            )}
          >
            {l.native}
          </button>
        ))}
      </div>

      <div className="card-soft max-h-[60vh] space-y-3 overflow-y-auto p-4">
        {KEYS.map((key) => (
          <div key={key}>
            <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {STRINGS.en[key]} <span className="font-mono text-[10px] text-brand-gold">{key}</span>
            </Label>
            <Input
              value={valueFor(active, key)}
              onChange={(e) => setValue(active, key, e.target.value)}
              className="mt-1 h-11 text-sm"
            />
          </div>
        ))}
      </div>

      <Button
        onClick={save}
        disabled={saving}
        className="min-h-12 w-full bg-brand-navy text-base font-semibold text-white hover:bg-brand-navy/90"
      >
        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {saving ? "Saving…" : "Save translations"}
      </Button>

      <div className="card-soft space-y-3 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Add a new language</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-sm font-semibold">Short code</Label>
            <Input
              value={newLang.code}
              onChange={(e) => setNewLang({ ...newLang, code: e.target.value })}
              placeholder="e.g. ef"
              className="mt-1.5 h-11 text-sm"
            />
          </div>
          <div>
            <Label className="text-sm font-semibold">Language name</Label>
            <Input
              value={newLang.label}
              onChange={(e) => setNewLang({ ...newLang, label: e.target.value })}
              placeholder="e.g. Efik"
              className="mt-1.5 h-11 text-sm"
            />
          </div>
        </div>
        <Button onClick={addLanguage} variant="outline" className="h-11 w-full text-sm">
          <Plus className="mr-2 h-4 w-4" /> Add language
        </Button>
      </div>
    </div>
  );
}