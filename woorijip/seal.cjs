'use strict';

// Run in the directory that holds public.json. No private key is stored here.
const fs = require('node:fs');
const { webcrypto } = require('node:crypto');
const { subtle } = webcrypto;
const curve = { name: 'ECDH', namedCurve: 'P-256' };
const context = Buffer.from('home-snapshot/v1', 'utf8');
const encode = bytes => Buffer.from(bytes).toString('base64url');

function publicJwk(jwk) {
  const coordinate = value => typeof value === 'string' && value.length === 43 &&
    encode(Buffer.from(value, 'base64url')) === value;
  if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || 'd' in jwk ||
      !coordinate(jwk.x) || !coordinate(jwk.y)) throw Error('Invalid public key');
  return { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y };
}

async function init() {
  const pair = await subtle.generateKey(curve, true, ['deriveBits']);
  const recipient = publicJwk(await subtle.exportKey('jwk', pair.publicKey));
  const { d } = await subtle.exportKey('jwk', pair.privateKey);
  // Refuse to replace the key for an existing installation.
  fs.writeFileSync('public.json', JSON.stringify(recipient), { flag: 'wx', mode: 0o600 });
  process.stdout.write(d);
}

async function pack() {
  const recipient = publicJwk(JSON.parse(fs.readFileSync('public.json', 'utf8')));
  const target = await subtle.importKey('jwk', recipient, curve, false, []);
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > 16 * 1024 * 1024) throw Error('Input too large');
    chunks.push(chunk);
  }
  const data = Buffer.concat(chunks);
  JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data));

  const pair = await subtle.generateKey(curve, false, ['deriveBits']);
  const ephemeral = publicJwk(await subtle.exportKey('jwk', pair.publicKey));
  const salt = webcrypto.getRandomValues(new Uint8Array(32));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const shared = await subtle.deriveBits({ name: 'ECDH', public: target }, pair.privateKey, 256);
  const source = await subtle.importKey('raw', shared, 'HKDF', false, ['deriveKey']);
  const key = await subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: context },
    source, { name: 'AES-GCM', length: 256 }, false, ['encrypt']
  );
  const header = { v: 1, recipient, ephemeral, salt: encode(salt), iv: encode(iv) };
  const additionalData = Buffer.from(JSON.stringify(header), 'utf8');
  const ciphertext = await subtle.encrypt({ name: 'AES-GCM', iv, additionalData, tagLength: 128 }, key, data);
  process.stdout.write(JSON.stringify({ ...header, ciphertext: encode(ciphertext) }));
}

const command = process.argv[2];
if (process.argv.length !== 3 || !['init', 'pack'].includes(command)) {
  console.error('Usage: node seal.cjs init | node seal.cjs pack < snapshot.json');
  process.exitCode = 2;
} else {
  (command === 'init' ? init() : pack()).catch(error => {
    // Avoid leaking JSON fragments or keys in error messages.
    console.error(error.code === 'EEXIST' ? 'public.json already exists.' :
      command === 'init' ? 'Could not initialize public.json.' :
      'Packing failed. Check public.json and supply valid UTF-8 JSON up to 16 MiB.');
    process.exitCode = 1;
  });
}
