import crypto from "node:crypto";
import { secrets } from "base44:runtime";

export function paystackKey() {
  const key = secrets.get("PAYSTACK_SECRET_KEY");
  if (!key) throw new Error("PAYSTACK_NOT_CONFIGURED");
  return key;
}

export async function paystackRequest(path, { method = "GET", body } = {}) {
  const res = await fetch(`https://api.paystack.co${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${paystackKey()}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.status === false) {
    const err = new Error(json.message || `Paystack error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return json.data;
}

export function paystackSignature(rawBody) {
  return crypto.createHmac("sha512", paystackKey()).update(rawBody, "utf8").digest("hex");
}

export function signatureMatches(rawBody, signature) {
  if (!signature) return false;
  const expected = paystackSignature(rawBody);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(signature), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}