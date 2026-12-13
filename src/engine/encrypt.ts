/* Chiffrement du contenu du modèle « Protégé » — cf. cahier des charges §7.
   AES-GCM 256 avec clé dérivée du mot de passe (PBKDF2, 150 000 itérations, SHA-256).
   Le contenu chiffré est déchiffré localement dans le navigateur du visiteur :
   le code source du site publié ne révèle rien, même sur un hébergement gratuit. */

export interface EncryptedPayload {
  salt: string;
  iv: string;
  data: string;
}

const PBKDF2_ITERATIONS = 150_000;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Chiffre un fragment HTML pour le modèle Protégé. */
export async function encryptForSite(html: string, password: string): Promise<EncryptedPayload> {
  if (!password || password.length < 4) {
    throw new Error('Le mot de passe de protection doit contenir au moins 4 caractères.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    new TextEncoder().encode(html),
  );
  return { salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(encrypted)) };
}

/** Déchiffre un payload (utilisé par les tests et le navigateur du visiteur). */
export async function decryptPayload(payload: EncryptedPayload, password: string): Promise<string> {
  const key = await deriveKey(password, fromBase64(payload.salt));
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(payload.iv) as unknown as BufferSource },
    key,
    fromBase64(payload.data) as unknown as BufferSource,
  );
  return new TextDecoder().decode(plain);
}

/** Script autonome embarqué dans la page : écran de mot de passe + déchiffrement local. */
export function gatewayScript(payload: EncryptedPayload, siteKey: string): string {
  const payloadJson = JSON.stringify(payload);
  return `<script>
(function () {
  'use strict';
  var PAYLOAD = ${payloadJson};
  var STORAGE_KEY = 'starcode_protected_${siteKey.replace(/[^a-z0-9_-]/gi, '')}';
  var ITERATIONS = ${PBKDF2_ITERATIONS};

  function fromBase64(b64) {
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function deriveKey(password, salt) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
      .then(function (material) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: salt, iterations: ITERATIONS, hash: 'SHA-256' },
          material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
        );
      });
  }

  function decryptHtml(password) {
    var salt = fromBase64(PAYLOAD.salt);
    return deriveKey(password, salt).then(function (key) {
      return crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromBase64(PAYLOAD.iv) },
        key,
        fromBase64(PAYLOAD.data)
      );
    }).then(function (plain) {
      return new TextDecoder().decode(plain);
    });
  }

  function showError(message) {
    var el = document.getElementById('gate-error');
    if (el) { el.textContent = message; el.classList.add('visible'); }
  }

  function openSite() {
    var gate = document.getElementById('gateway');
    if (gate) gate.classList.add('hidden');
  }

  function tryStoredPassword() {
    try {
      var saved = sessionStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      decryptHtml(saved).then(function (html) {
        var slot = document.getElementById('protected-content');
        if (slot) slot.innerHTML = html;
        openSite();
      }).catch(function () { sessionStorage.removeItem(STORAGE_KEY); });
    } catch (e) { /* sessionStorage indisponible : on ignore */ }
  }

  var form = document.getElementById('gate-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('gate-password');
      var password = input ? input.value : '';
      if (!password) return;
      var errorEl = document.getElementById('gate-error');
      if (errorEl) errorEl.classList.remove('visible');
      decryptHtml(password).then(function (html) {
        try { sessionStorage.setItem(STORAGE_KEY, password); } catch (err) { /* ignoré */ }
        var slot = document.getElementById('protected-content');
        if (slot) slot.innerHTML = html;
        openSite();
      }).catch(function () {
        showError('Mot de passe incorrect ou contenu illisible.');
      });
    });
  }

  tryStoredPassword();
})();
</script>`;
}
