import { createFileRoute } from "@tanstack/react-router";
import { paystackRequest } from "@/lib/paystack.server";

export const Route = createFileRoute("/api/public-routes/paystack-init")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const body = await request.json().catch(() => ({}));
        const code = String(body.code || "").slice(0, 80);
        if (code.length < 6) return Response.json({ error: "Invalid invoice" }, { status: 400 });

        const admin = context.getBase44().asServiceRole;
        const orders = await admin.entities.Order.filter({ public_code: code }, { limit: 1 });
        const order = (Array.isArray(orders) ? orders : orders?.items || [])[0];
        if (!order) return Response.json({ error: "Invoice not found" }, { status: 404 });

        const balance = Math.max(0, Number(order.balance) || 0);
        if (balance <= 0) return Response.json({ error: "This invoice is fully paid" }, { status: 400 });

        const settingsRows = await admin.entities.AppSettings.list("-created_date", 1);
        const settings = (Array.isArray(settingsRows) ? settingsRows : settingsRows?.items || [])[0] || {};

        let origin = "";
        try {
          origin = new URL(String(body.origin || "")).origin;
        } catch {
          origin = "";
        }

        const payload = {
          email: settings.email || "infobelovedclothing645@gmail.com",
          amount: Math.round(balance * 100),
          currency: "NGN",
          reference: `BC-${String(order.invoice_number || "").replace("#", "")}-${Date.now()}`,
          metadata: {
            order_id: order.id,
            public_code: order.public_code,
            invoice_number: order.invoice_number,
          },
        };
        if (origin) payload.callback_url = `${origin}/i/${code}?paid=1`;

        try {
          const result = await paystackRequest("/transaction/initialize", { method: "POST", body: payload });
          return Response.json({ authorization_url: result.authorization_url });
        } catch (e) {
          return Response.json({ error: e?.message || "Paystack unavailable" }, { status: 502 });
        }
      },
    },
  },
});