// Lockbox file format, version 1
//
//   bytes 0-7    "LOCKBOX1"
//   bytes 8-11   PBKDF2 rounds, big-endian
//   bytes 12-27  salt (random, 16 bytes)
//   bytes 28-39  nonce (random, 12 bytes)
//   bytes 40-    AES-256-GCM ciphertext, with bytes 0-39 as additional data
//
// The encrypted part holds the original file name (2-byte length, then UTF-8) followed by
// the file itself, so unlocking gives the file back with its own name.

const Lockbox = (() => {
  const MAGIC = new TextEncoder().encode("LOCKBOX1");
  const ROUNDS = 600000;
  const HEADER = 40;

  async function keyFrom(password, salt, rounds) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function lock(name, bytes, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const header = new Uint8Array(HEADER);
    header.set(MAGIC, 0);
    new DataView(header.buffer).setUint32(8, ROUNDS);
    header.set(salt, 12);
    header.set(iv, 28);

    const nameBytes = new TextEncoder().encode(name).slice(0, 1000);
    const plain = new Uint8Array(2 + nameBytes.length + bytes.length);
    new DataView(plain.buffer).setUint16(0, nameBytes.length);
    plain.set(nameBytes, 2);
    plain.set(bytes, 2 + nameBytes.length);

    const key = await keyFrom(password, salt, ROUNDS);
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: header }, key, plain));
    plain.fill(0);

    const out = new Uint8Array(HEADER + sealed.length);
    out.set(header, 0);
    out.set(sealed, HEADER);
    return out;
  }

  function isLockbox(bytes) {
    if (bytes.length < HEADER + 16) return false;
    for (let i = 0; i < MAGIC.length; i++) if (bytes[i] !== MAGIC[i]) return false;
    return true;
  }

  async function unlock(bytes, password) {
    if (!isLockbox(bytes)) throw new Error("This isn't a Lockbox file.");
    const header = bytes.slice(0, HEADER);
    const rounds = new DataView(header.buffer).getUint32(8);
    if (rounds < 100000 || rounds > 10000000) throw new Error("This Lockbox file looks damaged.");
    const key = await keyFrom(password, header.slice(12, 28), rounds);
    let plain;
    try {
      plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: header.slice(28, 40), additionalData: header }, key, bytes.slice(HEADER)));
    } catch (e) {
      throw new Error("Wrong password, or the file has been changed since it was locked.");
    }
    const n = new DataView(plain.buffer).getUint16(0);
    const name = new TextDecoder().decode(plain.slice(2, 2 + n)) || "unlocked-file";
    return { name, bytes: plain.slice(2 + n) };
  }

  return { lock, unlock, isLockbox };
})();
