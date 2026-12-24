import { createFileRoute } from "@tanstack/react-router";
import { signatureMatches } from "@/lib/paystack.server";
import { recordPaymentForOrder } from "@/lib/payments.server";

export const Route = createFileRoute("/api/public-routes/paystack-webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const raw = await request.text();
        const signature = request.headers.get("x-paystack-signature");
        if (!signatureMatches(raw, signature)) {
          return Response.json({ error: "Invalid signature" }, { status: 401 });
        }

        let event;
        try {
          event = JSON.parse(raw);
        } catch {
          return Response.json({ error: "Invalid body" }, { status: 400 });
        }

        try {
          if (event?.event === "charge.success") {
            const d = event.data || {};
            const orderId = d.metadata?.order_id;
            if (orderId && d.status === "success") {
              const admin = context.getBase44().asServiceRole;
              await recordPaymentForOrder(admin, {
                orderId,
                amount: Math.round((Number(d.amount) || 0) / 100),
                method: "Paystack",
                reference: d.reference,
                paidDate: (d.paid_at || "").slice(0, 10) || new Date().toISOString().slice(0, 10),
                note: "Paid online with Paystack",
              });
            }
          }
        } catch (e) {
          return Response.json({ error: e?.message || "Failed" }, { status: 500 });
        }

        return Response.json({ received: true });
      },
    },
  },
});