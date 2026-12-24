import { Copy, Link2, MessageCircle, BadgeCheck, Wallet, Send } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { buildMessage, publicInvoiceLink, waLink } from "@/lib/whatsapp";

export default function WhatsAppMenu({ order, settings, variant = "solid", label = "WhatsApp" }) {
  const link = publicInvoiceLink(order?.public_code);
  const send = (kind) => {
    const msg = buildMessage(kind, order, settings, link);
    window.open(waLink(order?.customer_phone, msg), "_blank", "noopener");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={
          variant === "solid"
            ? "inline-flex min-h-11 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-bold text-white"
            : "inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold text-brand-navy"
        }
      >
        <MessageCircle className="h-4 w-4" />
        {label}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-xs uppercase tracking-wide text-muted-foreground">
          Send on WhatsApp
        </DropdownMenuLabel>
        <DropdownMenuItem className="gap-2 py-2.5" onClick={() => send("invoice_link")}>
          <Link2 className="h-4 w-4 text-brand-navy" /> Send invoice link
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2 py-2.5" onClick={() => send("order_ready")}>
          <BadgeCheck className="h-4 w-4 text-paid" /> Order is ready
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2 py-2.5" onClick={() => send("payment_reminder")}>
          <Wallet className="h-4 w-4 text-part" /> Payment reminder
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2 py-2.5" onClick={() => send("payment_thanks")}>
          <Send className="h-4 w-4 text-brand-gold" /> Payment received
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="gap-2 py-2.5"
          onClick={() => {
            navigator.clipboard?.writeText(link);
            toast.success("Invoice link copied");
          }}
        >
          <Copy className="h-4 w-4" /> Copy invoice link
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}