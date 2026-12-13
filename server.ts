/* Serveur Star Code Studio — cf. cahier des charges §7.
   - GET  /api/health          : état du serveur
   - POST /api/preview         : aperçu temporaire (pages + assets)
   - GET  /api/preview/:id/:f  : service de l'aperçu
   - POST /api/assistant       : assistant IA (modèle réglable par GEMINI_MODEL)
   - POST /api/forms/:siteId   : réception des formulaires des sites générés
                                 (validation, anti-spam, enregistrement, e-mail optionnel)
   - POST /api/publish         : publication GitHub côté serveur (le token ne quitte
                                 jamais le navigateur de l'utilisateur pour le site généré) */

import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY n'est pas configurée dans les variables d'environnement");
    }
    aiClient = new GoogleGenAI({ apiKey: key });
  }
  return aiClient;
}

/* ---------- Stockage local des soumissions ---------- */

const DATA_DIR = path.join(process.cwd(), "data");
const SUBMISSIONS_FILE = path.join(DATA_DIR, "submissions.jsonl");

function storeSubmission(entry: Record<string, unknown>): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFileSync(SUBMISSIONS_FILE, JSON.stringify(entry) + "\n", "utf8");
  } catch (err) {
    console.error("Impossible d'enregistrer la soumission:", err);
  }
}

/* ---------- Anti-spam : limite simple par adresse IP ---------- */

const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const bucket = (rateBuckets.get(ip) || []).filter(ts => now - ts < RATE_LIMIT_WINDOW_MS);
  if (bucket.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ip, bucket);
    return true;
  }
  bucket.push(now);
  rateBuckets.set(ip, bucket);
  return false;
}

/* ---------- E-mail (optionnel, via SMTP) ---------- */

function getMailer() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, NOTIFY_EMAIL } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !NOTIFY_EMAIL) return null;
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT || 587) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return { transport, from: SMTP_FROM || SMTP_USER, to: NOTIFY_EMAIL };
}

async function notifyOwner(entry: Record<string, unknown>): Promise<boolean> {
  const mailer = getMailer();
  if (!mailer) return false;
  const subject =
    entry.type === "signup"
      ? `Nouvelle inscription — ${entry.siteId}`
      : `Nouveau message — ${entry.siteId}`;
  const lines = Object.entries(entry.data || {}).map(([k, v]) => `${k}: ${v}`);
  const text = [
    `Site : ${entry.siteId}`,
    `Type : ${entry.type}`,
    `Reçu le : ${new Date(Number(entry.ts)).toLocaleString("fr-FR")}`,
    "",
    ...lines,
  ].join("\n");
  try {
    await mailer.transport.sendMail({
      from: mailer.from,
      to: mailer.to,
      replyTo: String((entry.data as Record<string, unknown>)?.email || mailer.from),
      subject,
      text,
    });
    return true;
  } catch (err) {
    console.error("Envoi de l'e-mail de notification échoué:", err);
    return false;
  }
}

/* ---------- Publication GitHub côté serveur ---------- */

const GH_API = "https://api.github.com";

function ghHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "User-Agent": "StarCodeStudio",
  };
}

async function getAuthUser(token: string): Promise<{ login: string }> {
  const res = await fetch(`${GH_API}/user`, { headers: ghHeaders(token) });
  if (!res.ok) throw new Error(`Token GitHub invalide (${res.status})`);
  return (await res.json()) as { login: string };
}

async function putFile(
  token: string,
  owner: string,
  repo: string,
  filePath: string,
  base64: string,
  message: string,
  branch = "main",
): Promise<void> {
  // Récupère le sha existant pour mettre à jour un site déjà publié.
  let sha: string | undefined;
  const getUrl = `${GH_API}/repos/${owner}/${repo}/contents/${encodeURIComponent(filePath)}?ref=${branch}`;
  const getRes = await fetch(getUrl, { headers: ghHeaders(token) });
  if (getRes.ok) {
    const data = (await getRes.json()) as { sha?: string };
    sha = data.sha;
  }
  const res = await fetch(`${GH_API}/repos/${owner}/${repo}/contents/${encodeURIComponent(filePath)}`, {
    method: "PUT",
    headers: ghHeaders(token),
    body: JSON.stringify({ message, content: base64, branch, ...(sha ? { sha } : {}) }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Échec de l'envoi de ${filePath} : ${(body as { message?: string }).message || res.status}`);
  }
}

async function enablePages(token: string, owner: string, repo: string): Promise<string> {
  const url = `https://${owner}.github.io/${repo}/`;
  const create = await fetch(`${GH_API}/repos/${owner}/${repo}/pages`, {
    method: "POST",
    headers: ghHeaders(token),
    body: JSON.stringify({ source: { branch: "main", path: "/" } }),
  });
  if (create.ok) return url;
  if (create.status === 409) {
    // Déjà activé : renvoyer l'URL existante.
    const existing = await fetch(`${GH_API}/repos/${owner}/${repo}/pages`, { headers: ghHeaders(token) });
    if (existing.ok) {
      const data = (await existing.json()) as { html_url?: string };
      return data.html_url || url;
    }
    return url;
  }
  const body = (await create.json().catch(() => ({}))) as { message?: string };
  console.warn("Activation GitHub Pages:", body.message || create.status);
  return url;
}

/* ---------- Serveur ---------- */

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  // Aperçu : pages + assets (style.css, site.js, images) servis depuis une URL
  // HTTP same-origin (nécessaire aux embeds YouTube : Referer valide).
  const previewStore = new Map<
    string,
    { pages: Record<string, string>; assets: Record<string, string>; createdAt: number }
  >();
  const PREVIEW_TTL_MS = 30 * 60 * 1000;
  const PREVIEW_MAX_ENTRIES = 40;

  function evictPreviews() {
    const now = Date.now();
    for (const [id, entry] of previewStore) {
      if (now - entry.createdAt > PREVIEW_TTL_MS) previewStore.delete(id);
    }
    while (previewStore.size > PREVIEW_MAX_ENTRIES) {
      const oldest = previewStore.keys().next().value;
      if (oldest === undefined) break;
      previewStore.delete(oldest);
    }
  }

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", app: "Star Code Studio" });
  });

  app.post("/api/preview", (req, res) => {
    const { files, assets } = req.body ?? {};
    if (!files || typeof files !== "object" || Array.isArray(files)) {
      return res.status(400).json({ error: "Pages HTML requises" });
    }
    evictPreviews();
    const id = crypto.randomUUID();
    previewStore.set(id, {
      pages: files as Record<string, string>,
      assets: assets && typeof assets === "object" ? (assets as Record<string, string>) : {},
      createdAt: Date.now(),
    });
    return res.json({ url: `/api/preview/${id}/` });
  });

  const ASSET_MIME: Record<string, string> = {
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8",
  };

  // `*` capture aussi les chemins d'assets (assets/style.css, assets/site.js, images…).
  app.get("/api/preview/:id/*", (req, res) => {
    const entry = previewStore.get(req.params.id);
    if (!entry) {
      return res.status(404).send("Previsualisation introuvable ou expiree.");
    }
    const fileName = (req.params as Record<string, string>)[0] || "index.html";
    const html = entry.pages[fileName];
    if (html !== undefined) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
      return res.send(html);
    }
    const asset = entry.assets[fileName];
    if (asset !== undefined) {
      const ext = path.extname(fileName).toLowerCase();
      res.setHeader("Content-Type", ASSET_MIME[ext] || "application/octet-stream");
      res.setHeader("Cache-Control", "no-store");
      return res.send(asset);
    }
    return res.status(404).send("Page introuvable.");
  });

  // Assistant IA : le nom du modèle est réglable par la variable GEMINI_MODEL.
  app.post("/api/assistant", async (req, res) => {
    try {
      const { message } = req.body;
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message requis" });
      }

      const client = getGeminiClient();
      const response = await client.models.generateContent({
        model: GEMINI_MODEL,
        contents: message,
        config: {
          systemInstruction:
            "Tu es Star Code Brain, l'intelligence de STAR CODE STUDIO. Ton but est d'aider les créateurs à rédiger leurs contenus (slogans, descriptions, questions fréquentes) et à configurer leurs sites. Ton style est poli, concis et efficace. Réponds toujours en français.",
          temperature: 0.8,
        },
      });

      const reply = response.text || "Erreur de transmission Star Code.";
      return res.json({ reply });
    } catch (error: any) {
      console.error("Assistant error:", error);
      return res.status(500).json({
        error: error?.message || "Erreur de connexion avec Star Code Brain.",
      });
    }
  });

  // Réception des formulaires des sites générés (contact et inscription).
  // Aucune clé d'API ne circule dans les sites : ils POSTent simplement ici.
  app.post("/api/forms/:siteId", (req, res) => {
    const siteId = String(req.params.siteId || "").slice(0, 64);
    const data = req.body ?? {};
    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "?";
    const type = data.type === "signup" ? "signup" : "contact";

    // Piège à robots : champ caché rempli -> succès factice, rien n'est stocké.
    if (typeof data.website === "string" && data.website.trim() !== "") {
      return res.json({ ok: true });
    }

    if (!siteId || /[^a-z0-9_-]/i.test(siteId)) {
      return res.status(400).json({ error: "Identifiant de site invalide" });
    }
    const email = String(data.email || "").trim();
    const name = String(data.name || data.lastname || "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Adresse e-mail invalide" });
    }
    if (!name) {
      return res.status(400).json({ error: "Le nom est requis" });
    }
    if (isRateLimited(ip)) {
      return res.status(429).json({ error: "Trop d'envois. Réessayez dans quelques minutes." });
    }

    const entry: Record<string, unknown> = {
      ts: Date.now(),
      siteId,
      type,
      ip,
      data: {
        name: type === "signup" ? `${data.lastname || ""} ${data.firstname || ""}`.trim() || name : name,
        email,
        phone: String(data.phone || "").slice(0, 40),
        subject: String(data.subject || "").slice(0, 200),
        message: String(data.message || "").slice(0, 5000),
        consent: data.consent === "on" || data.consent === true,
      },
    };
    storeSubmission(entry);

    notifyOwner(entry)
      .then(mailed => res.json({ ok: true, mailed }))
      .catch(() => res.json({ ok: true, mailed: false }));
  });

  // Publication GitHub côté serveur : le token est utilisé ici, jamais
  // intégré au site généré ni stocké.
  app.post("/api/publish", async (req, res) => {
    try {
      const { token, repoName, title, files } = req.body ?? {};
      if (!token || typeof token !== "string") {
        return res.status(400).json({ error: "Token GitHub requis" });
      }
      if (!Array.isArray(files) || files.length === 0) {
        return res.status(400).json({ error: "Fichiers du site requis" });
      }
      const repo = String(repoName || "").toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 90);
      if (!repo || /^-+$/.test(repo)) {
        return res.status(400).json({ error: "Nom de dépôt invalide" });
      }

      const user = await getAuthUser(token);
      const owner = user.login;

      // Crée le dépôt s'il n'existe pas (422 = déjà présent : on le réutilise
      // pour mettre le site existant à jour).
      const createRes = await fetch(`${GH_API}/user/repos`, {
        method: "POST",
        headers: ghHeaders(token),
        body: JSON.stringify({
          name: repo,
          description: `Site créé avec Star Code Studio${title ? ` - ${title}` : ""}`,
          private: false,
          auto_init: false,
        }),
      });
      if (!createRes.ok && createRes.status !== 422) {
        const body = (await createRes.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message || `Impossible de créer le dépôt (${createRes.status})`);
      }

      for (const file of files as { path: string; base64: string }[]) {
        const safePath = String(file.path || "").replace(/^\/+/, "").replace(/\.\./g, "");
        if (!safePath || typeof file.base64 !== "string") continue;
        await putFile(token, owner, repo, safePath, file.base64, `Mise à jour du site ${title || repo}`);
      }

      const url = await enablePages(token, owner, repo);
      return res.json({ ok: true, url, repoUrl: `https://github.com/${owner}/${repo}` });
    } catch (error: any) {
      console.error("Publish error:", error);
      return res.status(500).json({ error: error?.message || "Erreur lors de la publication" });
    }
  });

  // Vite middleware pour le développement
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: [".monkeycode-ai.live"],
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Star Code Studio server running on http://0.0.0.0:${PORT} (modèle IA : ${GEMINI_MODEL})`);
  });
}

startServer();
