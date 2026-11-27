// @damba/libxn-chatbot-embed — intégrer le CHAT PUBLIC d'un dossier Damba dans n'importe quelle application
// (J7 de docs/PUBLIC_DOSSIER_DESIGN.md), sur le protocole du formulaire embarqué (`@damba/libxn-form`).
//
//   import { mountDambaValet } from '@damba/libxn-chatbot-embed';
//   const bot = mountDambaValet(document.getElementById('aide'), { origin: 'https://damba.io', slug: 'clinique' });
//   bot.on('message', (m) => …); bot.destroy();
//
// Le chat vit dans un CADRE (iframe) : la conversation du visiteur (nom, courriel, questions) est isolée
// du site hôte — aucun script tiers de la page ne peut la lire — et le site apprend seulement qu'un
// message est parti ou qu'un formulaire a été rempli (jamais leur contenu). Le cœur est sans framework
// (React et Angular l'appellent tel quel : `mountDambaChatbot` dans un `useEffect` / `ngAfterViewInit`).

/** Ce qu'il faut pour afficher le chat d'un dossier public dans un cadre. */
export interface ChatbotEmbedOptions {
  /** Origine de l'installation Damba qui sert le dossier (ex. `https://damba.io`). */
  origin: string;
  /** Slug du dossier public. */
  slug: string;
  /**
   * Identifiant public du compte propriétaire : l'adresse est `/d/<account>/<slug>`, un slug n'étant
   * unique que dans son compte. Absent : l'ancienne adresse `/d/<slug>`, toujours servie.
   */
  account?: string;
  theme?: 'light' | 'dark';
  /** Couleur d'accent, en hexadécimal (`#0891b2`). Toute autre forme est ignorée. */
  accent?: string;
  /** Origine de la page hôte, pour que le cadre lui adresse ses messages précisément. */
  parentOrigin?: string;
  /**
   * Le cadre a une hauteur FIXE (panneau, tiroir, bulle) : la page le remplit, fil qui défile et saisie
   * collée en bas. Sans lui, la page prend la hauteur de son contenu (cadre qui suit, mode en ligne).
   */
  fill?: boolean;
}

/** Un message envoyé par le cadre. Aucun ne transporte le contenu de la conversation. */
export type ChatbotMessage =
  | { type: 'ready'; slug: string }
  | { type: 'height'; slug: string; height: number }
  | { type: 'message'; slug: string; tier: string }
  | { type: 'form-submitted'; slug: string; form: string };

const HEX = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
// Même ensemble que le serveur (DossierSettingsDto : minuscules, chiffres, tirets, 3 à 40) — plus
// strict ici, un slug ACCEPTÉ par l'API produirait un snippet que le widget refuse en silence.
const SLUG = /^[a-z0-9-]{3,40}$/;
/** Forme d'un identifiant de compte, celle du serveur. */
const ACCOUNT = /^[a-z0-9]{4,32}$/;

/**
 * URL du cadre (`/d/<account>/<slug>?embed=1&…`, ou `/d/<slug>` sans compte). Un slug invalide, ou un
 * compte PRÉSENT mais mal formé, rend une chaîne vide plutôt qu'une page morte — jamais un repli sur
 * `/d/<slug>`, qui pourrait ouvrir le dossier homonyme d'un autre compte.
 */
export function buildChatbotEmbedUrl(opts: ChatbotEmbedOptions): string {
  const base = String(opts.origin ?? '').replace(/\/+$/, '');
  const slug = String(opts.slug ?? '').trim();
  if (!SLUG.test(slug)) { return ''; }
  const account = String(opts.account ?? '').trim();
  if (account && !ACCOUNT.test(account)) { return ''; }
  const chemin = account ? `${encodeURIComponent(account)}/${encodeURIComponent(slug)}` : encodeURIComponent(slug);
  const params: string[] = ['embed=1'];
  const ajouter = (k: string, v: string): void => { params.push(`${k}=${encodeURIComponent(v)}`); };
  if (opts.parentOrigin) { ajouter('parentOrigin', opts.parentOrigin); }
  if (opts.theme === 'dark') { ajouter('theme', 'dark'); }
  if (opts.accent && HEX.test(opts.accent)) { ajouter('accent', opts.accent); }
  if (opts.fill === true) { params.push('fill=1'); }
  return `${base}/d/${chemin}?${params.join('&')}`;
}

/**
 * Lit un message du cadre, ou `null` si ce n'en est pas un (ou pas celui de ce dossier).
 * ⚠️ Ne vérifie PAS l'expéditeur : l'appelant contrôle `event.origin` ET `event.source` avant.
 */
export function readChatbotMessage(data: unknown, slug: string): ChatbotMessage | null {
  if (!data || typeof data !== 'object') { return null; }
  const m = data as Record<string, unknown>;
  if (m['source'] !== 'damba-dossier' || m['slug'] !== slug) { return null; }
  switch (m['type']) {
    case 'damba:ready': return { type: 'ready', slug };
    case 'damba:height':
      return typeof m['height'] === 'number' && Number.isFinite(m['height'])
        ? { type: 'height', slug, height: Math.max(0, Math.ceil(m['height'] as number)) } : null;
    case 'damba:message': return { type: 'message', slug, tier: typeof m['tier'] === 'string' ? m['tier'] : 'unknown' };
    case 'damba:form-submitted': return { type: 'form-submitted', slug, form: typeof m['form'] === 'string' ? m['form'] : '' };
    default: return null;
  }
}

/** Hauteur de départ : assez pour l'en-tête et l'identification, la vraie hauteur suit en quelques dizaines de ms. */
export const CHATBOT_DEFAULT_HEIGHT = 480;

// ── Montage sans framework (utilisable tel quel depuis React, Angular, Vue ou du HTML) ───────────

export interface MountOptions extends ChatbotEmbedOptions {
  /** Hauteur avant le premier message du cadre. */
  initialHeight?: number;
  /** Titre du cadre (lecteurs d'écran). */
  title?: string;
  /** Hauteur MAXIMALE (le cadre suit le contenu jusqu'à cette borne, puis défile à l'intérieur). 0 = sans borne. */
  maxHeight?: number;
}
export type ChatbotEventName = ChatbotMessage['type'];
export interface MountedChatbot {
  frame: HTMLIFrameElement;
  on(event: ChatbotEventName, handler: (m: ChatbotMessage) => void): () => void;
  destroy(): void;
}

/** Interface minimale du document hôte : ce que `mountDambaChatbot` utilise, injectable en test (jsdom). */
export interface HostWindowLike {
  document: { createElement(tag: string): unknown };
  location: { origin: string };
  addEventListener(type: string, fn: (ev: { origin: string; source: unknown; data: unknown }) => void): void;
  removeEventListener(type: string, fn: (ev: { origin: string; source: unknown; data: unknown }) => void): void;
}

/**
 * Crée le cadre dans `container`, écoute ses messages (origine + source + slug vérifiés) et rend un
 * contrôleur (`on`, `destroy`). Ne dépend d'aucun framework ; `win` = `window` par défaut.
 */
export function mountDambaChatbot(container: { appendChild(el: unknown): unknown; removeChild?(el: unknown): unknown }, opts: MountOptions, win?: HostWindowLike): MountedChatbot {
  const w: HostWindowLike = win ?? (globalThis as unknown as HostWindowLike);
  const url = buildChatbotEmbedUrl({ ...opts, parentOrigin: opts.parentOrigin ?? w.location.origin });
  if (!url) { throw new Error('[Damba] slug de dossier invalide'); }
  const origin = String(opts.origin).replace(/\/+$/, '');
  const frame = w.document.createElement('iframe') as HTMLIFrameElement;
  frame.src = url;
  frame.title = opts.title ?? 'Damba Valet';
  frame.setAttribute('frameborder', '0');
  frame.setAttribute('allow', 'clipboard-write');
  const start = opts.initialHeight ?? CHATBOT_DEFAULT_HEIGHT;
  frame.style.cssText = `width:100%;border:0;display:block;height:${start}px`;
  const handlers = new Map<ChatbotEventName, Set<(m: ChatbotMessage) => void>>();
  const listener = (ev: { origin: string; source: unknown; data: unknown }): void => {
    if (ev.origin !== origin) { return; }
    if (ev.source !== (frame as unknown as { contentWindow?: unknown }).contentWindow) { return; }
    const m = readChatbotMessage(ev.data, opts.slug);
    if (!m) { return; }
    if (m.type === 'height') {
      const h = opts.maxHeight && opts.maxHeight > 0 ? Math.min(m.height, opts.maxHeight) : m.height;
      frame.style.height = `${h}px`;
    }
    for (const fn of handlers.get(m.type) ?? []) { fn(m); }
  };
  w.addEventListener('message', listener);
  container.appendChild(frame);
  return {
    frame,
    on(event, handler) {
      if (!handlers.has(event)) { handlers.set(event, new Set()); }
      handlers.get(event)!.add(handler);
      return () => { handlers.get(event)?.delete(handler); };
    },
    destroy() {
      w.removeEventListener('message', listener);
      handlers.clear();
      try { container.removeChild?.(frame); } catch { /* déjà retiré */ }
    },
  };
}

/** Nom produit de `mountDambaChatbot` (Damba Valet) ; l'ancien nom reste exporté pour les intégrations existantes. */
export const mountDambaValet = mountDambaChatbot;
