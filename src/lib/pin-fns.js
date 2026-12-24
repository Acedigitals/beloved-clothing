import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hashPin, makeSalt, pinsMatch } from "@/lib/pin.server";

const pinSchema = z.object({ pin: z.string().regex(/^\d{4,6}$/) });

export const getPinStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(({ context }) => ({ hasPin: Boolean(context.user.pin_hash && context.user.pin_salt) }));

export const setPin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(pinSchema)
  .handler(async ({ data, context }) => {
    const salt = makeSalt();
    await context.getBase44().auth.updateMe({ pin_salt: salt, pin_hash: hashPin(data.pin, salt) });
    return { ok: true };
  });

export const verifyPin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(pinSchema)
  .handler(({ data, context }) => {
    const { pin_hash, pin_salt } = context.user;
    if (!pin_hash || !pin_salt) return { ok: false, hasPin: false };
    return { ok: pinsMatch(data.pin, pin_salt, pin_hash), hasPin: true };
  });

export const clearPin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    await context.getBase44().auth.updateMe({ pin_salt: "", pin_hash: "" });
    return { ok: true };
  });