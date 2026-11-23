const encoder = new TextEncoder();

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function randomHex(byteCount) {
  return hex(crypto.getRandomValues(new Uint8Array(byteCount)));
}

export async function digest(value) {
  return hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

export async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bytes = new Uint8Array(salt.match(/../g).map(byte => Number.parseInt(byte, 16)));
  const hash = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: bytes,
    iterations: 100000,
    hash: "SHA-256",
  }, key, 256);
  return hex(hash);
}

export function equalTokens(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let mismatch = 0;
  for (let i = 0; i < left.length; i += 1) mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return mismatch === 0;
}
