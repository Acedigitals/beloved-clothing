import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loading } from "@/components/ui-bits";
import { loadSettings } from "@/lib/settings";
import { saveSettings } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/more/messages")({
  component: MessagesPage,
});

const FIELDS = [
  { key: "invoice_link", label: "Send invoice link", hint: "Use {name}, {invoice} and {link}" },
  { key: "order_ready", label: "Order ready message", hint: "Sent when the outfit is ready for collection" },
  { key: "payment_reminder", label: "Payment reminder", hint: "Use {name}, {invoice}, {balance}, {bank} and {account}" },
  { key: "payment_thanks", label: "Payment received thank you", hint: "Use {name}, {amount} and {invoice}" },
];

function MessagesPage() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings().then((s) => setSettings(s));
  }, []);

  const setTemplate = (key, value) =>
    setSettings((s) => ({ ...s, message_templates: { ...(s.message_templates || {}), [key]: value } }));

  const save = async () => {
    setSaving(true);
    try {
      await saveSettings({ data: { id: settings.id, patch: { message_templates: settings.message_templates } } });
      toast.success("Messages saved");
    } catch (e) {
      toast.error("Could not save the messages");
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return <Loading label="Loading messages…" />;

  return (
    <div className="space-y-4 pb-10">
      <Link to="/more" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-navy">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <div>
        <h1 className="font-heading text-2xl text-brand-navy">WhatsApp messages</h1>
        <p className="mt-1 text-sm text-muted-foreground">These open in WhatsApp, ready to send to the customer.</p>
      </div>

      {FIELDS.map((f) => (
        <div key={f.key} className="card-soft p-4">
          <Label className="text-sm font-semibold">{f.label}</Label>
          <p className="mb-2 text-[11px] text-muted-foreground">{f.hint}</p>
          <Textarea
            value={settings.message_templates?.[f.key] || ""}
            onChange={(e) => setTemplate(f.key, e.target.value)}
            className="min-h-28 text-sm"
          />
        </div>
      ))}

      <Button
        onClick={save}
        disabled={saving}
        className="min-h-12 w-full bg-brand-navy text-base font-semibold text-white hover:bg-brand-navy/90"
      >
        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {saving ? "Saving…" : "Save messages"}
      </Button>
    </div>
  );
}