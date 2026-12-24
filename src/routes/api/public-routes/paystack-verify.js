import { createFileRoute } from "@tanstack/react-router";
import { paystackRequest } from "@/lib/paystack.server";
import { recordPaymentForOrder } from "@/lib/payments.server";

export const Route = createFileRoute("/api/public-routes/paystack-verify")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const body = await request.json().catch(() => ({}));
        const reference = String(body.reference || "").slice(0, 120);
        const code = String(body.code || "").slice(0, 80);
        if (!reference || code.length < 6) return Response.json({ ok: false }, { status: 400 });

        const admin = context.getBase44().asServiceRole;
        const orders = await admin.entities.Order.filter({ public_code: code }, { limit: 1 });
        const order = (Array.isArray(orders) ? orders : orders?.items || [])[0];
        if (!order) return Response.json({ ok: false }, { status: 404 });

        let result;
        try {
          result = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
        } catch (e) {
          return Response.json({ ok: false, error: e?.message }, { status: 502 });
        }
        if (result?.status !== "success") return Response.json({ ok: false });

        const meta = result.metadata || {};
        if (meta.public_code && meta.public_code !== order.public_code) {
          return Response.json({ ok: false }, { status: 400 });
        }

        await recordPaymentForOrder(admin, {
          orderId: order.id,
          amount: Math.round((Number(result.amount) || 0) / 100),
          method: "Paystack",
          reference: result.reference,
          paidDate: (result.paid_at || "").slice(0, 10) || new Date().toISOString().slice(0, 10),
          note: "Paid online with Paystack",
        });

        return Response.json({ ok: true });
      },
    },
  },
});