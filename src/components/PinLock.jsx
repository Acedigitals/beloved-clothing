import { useEffect, useState } from "react";
import { Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n";
import { clearPin, getPinStatus, setPin, verifyPin } from "@/lib/pin-fns";

const OPEN_KEY = "bc_pin_open";

export default function PinLock({ children }) {
  const { t } = useLang();
  const { logout } = useAuth();
  const [status, setStatus] = useState("checking");
  const [pin, setPinValue] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.sessionStorage.getItem(OPEN_KEY) === "1") {
      setStatus("open");
      return;
    }
    getPinStatus()
      .then((r) => setStatus(r.hasPin ? "locked" : "setup"))
      .catch(() => setStatus("setup"));
  }, []);

  const open = () => {
    window.sessionStorage.setItem(OPEN_KEY, "1");
    setStatus("open");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^\d{4,6}$/.test(pin)) {
      setError(t("pin_invalid"));
      return;
    }
    if (status === "setup" && pin !== confirmPin) {
      setError(t("pin_mismatch"));
      return;
    }
    setBusy(true);
    try {
      if (status === "setup") {
        await setPin({ data: { pin } });
        open();
        return;
      }
      const result = await verifyPin({ data: { pin } });
      if (result.ok) {
        open();
        return;
      }
      setError(t("pin_wrong"));
      setPinValue("");
    } catch (err) {
      setError(err.message || t("pin_wrong"));
    } finally {
      setBusy(false);
    }
  };

  const forgotPin = async () => {
    setBusy(true);
    try {
      await clearPin();
    } finally {
      window.sessionStorage.removeItem(OPEN_KEY);
      logout();
    }
  };

  if (status === "open") return children;

  if (status === "checking") {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  const settingUp = status === "setup";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-cream px-5">
      <div className="card-soft w-full max-w-sm space-y-5 p-6 session-record-block">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-navy">
            {settingUp ? <ShieldCheck className="h-7 w-7" strokeWidth={1.6} /> : <LockKeyhole className="h-7 w-7" strokeWidth={1.6} />}
          </span>
          <h1 className="mt-3 font-heading text-xl text-brand-navy">
            {settingUp ? t("pin_setup_title") : t("pin_title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {settingUp ? t("pin_setup_text") : t("pin_text")}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label className="text-sm font-semibold">{t("pin_label")}</Label>
            <Input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={pin}
              onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ""))}
              className="mt-1.5 h-14 text-center text-2xl tracking-[0.5em]"
              autoFocus
            />
          </div>
          {settingUp ? (
            <div>
              <Label className="text-sm font-semibold">{t("pin_confirm")}</Label>
              <Input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                className="mt-1.5 h-14 text-center text-2xl tracking-[0.5em]"
              />
            </div>
          ) : null}

          {error ? <p className="text-sm font-medium text-unpaid">{error}</p> : null}

          <Button
            type="submit"
            disabled={busy}
            className="min-h-12 w-full bg-brand-navy text-base font-semibold text-white hover:bg-brand-navy/90"
          >
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {settingUp ? t("pin_save_pin") : t("pin_unlock")}
          </Button>
        </form>

        <button
          type="button"
          onClick={forgotPin}
          disabled={busy}
          className="block w-full text-center text-sm font-medium text-brand-navy/70 hover:underline"
        >
          {t("pin_forgot")}
        </button>
      </div>
    </div>
  );
}