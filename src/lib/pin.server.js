import { pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";

export const makeSalt = () => randomBytes(16).toString("hex");

// Cloudflare Workers refuses more than 100000 PBKDF2 iterations.
export const hashPin = (pin, salt) => pbkdf2Sync(pin, salt, 100000, 32, "sha256").toString("hex");

export const pinsMatch = (pin, salt, storedHash) => {
  const given = Buffer.from(hashPin(pin, salt), "hex");
  const stored = Buffer.from(storedHash, "hex");
  return given.length === stored.length && timingSafeEqual(given, stored);
};