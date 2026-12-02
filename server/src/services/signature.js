import crypto from 'node:crypto';

// HMAC-SHA256 of the raw request body, as hex.
export function sign(rawBody, secret) {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

export function isValidSignature(rawBody, signature, secret) {
  if (!rawBody || !signature || !secret) return false;

  const expected = Buffer.from(sign(rawBody, secret), 'hex');
  const received = Buffer.from(signature, 'hex');

  // timingSafeEqual needs equal lengths, and does not leak how many bytes matched.
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}
