// BANC DE RÉGRESSION GÉNÉRÉ — INTÉGRATION DU CHAT PUBLIC (@damba/libxn-chatbot-embed, 2026-08-18).
//
// Le protocole du cadre, exhaustivement : URL construite (slugs valides / invalides × options), lecture des
// messages (source, slug, type, formes dégradées), et montage sans framework (origine ET source vérifiées,
// hauteur suivie puis bornée, abonnements, destruction). L'oracle de l'URL est écrit à la main, sans regex
// partagée avec le code testé.
import { describe, expect, it } from 'vitest';
import {
  CHATBOT_DEFAULT_HEIGHT, buildChatbotEmbedUrl, mountDambaChatbot, readChatbotMessage,
  type ChatbotEmbedOptions, type HostWindowLike,
} from './index';

const rng = (seed: number) => () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];

// ── 1) URL du cadre ───────────────────────────────────────────────────────────────────────────────

const RESERVES = ['admin', 'api', 'login', 'docs', 'dossiers', 'd', 'form-view', 'damba', 'damba-chat', 'damba-code', 'pricing', 'contact', 'demo'];
/** Oracle du slug ACCEPTÉ par l'intégration : 3 à 40 caractères [a-z0-9-] — le MÊME ensemble que le
 *  serveur (DossierSettingsDto), tirets de bord compris : un slug accepté par l'API doit produire un
 *  snippet qui fonctionne. (Les mots réservés restent des adresses valides côté cadre : c'est la
 *  publication qui les refuse, pas l'embed.) */
function slugAccepteOracle(s: string): boolean {
  if (s.length < 3 || s.length > 40) { return false; }
  for (const c of s) {
    if (!((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c === '-')) { return false; }
  }
  return true;
}

const SLUGS: string[] = ['clinique', 'a1b', 'abc', 'x'.repeat(40), 'x'.repeat(41), 'ab', '', ' ', 'AB', 'Clinique',
  '-clinique', 'clinique-', 'cli nique', 'clinique/x', '../admin', '//evil', 'clinique?x=1', 'clinique#f', 'cliniqué',
  'a-b-c', 'a--b', '123', '1-2', ...RESERVES];
{
  const r = rng(6001);
  const bouts = ['clinique', 'ste', '2026', 'nord', 'a', 'zz'];
  const seps = ['-', '--', '_', '', ' '];
  for (let i = 0; i < 60; i++) {
    let s = pick(r, bouts);
    const n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) { s += pick(r, seps) + pick(r, bouts); }
    if (r() < 0.15) { s = s.toUpperCase(); }
    SLUGS.push(s);
  }
}

describe('Banc généré — URL du cadre : slugs', () => {
  for (const slug of SLUGS) {
    const ok = slugAccepteOracle(slug);
    it(`slug « ${slug.slice(0, 44)} » → ${ok ? 'URL' : 'chaîne vide'}`, () => {
      const u = buildChatbotEmbedUrl({ origin: 'https://damba.io', slug });
      if (!ok) { expect(u).toBe(''); return; }
      expect(u).toBe(`https://damba.io/d/${slug}?embed=1`);
      // Le slug ne peut jamais sortir du chemin (pas de query ni de fragment injectés).
      expect(u.split('?')[0]).toBe(`https://damba.io/d/${slug}`);
    });
  }
});

describe('Banc généré — URL du cadre : options', () => {
  const origines = ['https://damba.io', 'https://damba.io/', 'https://damba.io///', 'http://localhost:4200'];
  const themes: Array<ChatbotEmbedOptions['theme']> = [undefined, 'light', 'dark'];
  const accents = [undefined, '#0891b2', '#abc', '#ABCDEF', 'red', 'rgb(1,2,3)', '#12', 'javascript:alert(1)'];
  const parents = [undefined, 'https://site.test', 'http://localhost:3000'];
  for (const origin of origines) {
    for (const theme of themes) {
      for (const accent of accents) {
        for (const parentOrigin of parents) {
          const attenduTheme = theme === 'dark';
          const attenduAccent = !!accent && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(accent);
          it(`origin=${origin} theme=${theme ?? '-'} accent=${accent ?? '-'} parent=${parentOrigin ?? '-'}`, () => {
            const u = buildChatbotEmbedUrl({ origin, slug: 'clinique', theme, accent, parentOrigin });
            expect(u.startsWith(origin.replace(/\/+$/, '') + '/d/clinique?embed=1')).toBe(true);
            expect(u.includes('theme=dark')).toBe(attenduTheme);
            expect(/[?&]accent=/.test(u)).toBe(attenduAccent);
            expect(/[?&]parentOrigin=/.test(u)).toBe(!!parentOrigin);
            if (parentOrigin) { expect(u).toContain(encodeURIComponent(parentOrigin)); }
            // Jamais de double barre dans le chemin, jamais d'espace non échappé.
            expect(u.slice('https://'.length)).not.toContain('//');
            expect(u).not.toContain(' ');
          });
        }
      }
    }
  }
});

describe('Banc généré — URL du cadre : fill (hauteur fixe), ajouté sans rien déplacer', () => {
  const fills: Array<boolean | undefined> = [undefined, false, true];
  const comptes = [undefined, 'ha111111'];
  const themes: Array<ChatbotEmbedOptions['theme']> = [undefined, 'dark'];
  for (const fill of fills) {
    for (const account of comptes) {
      for (const theme of themes) {
        it(`fill=${fill ?? '-'} compte=${account ?? '-'} theme=${theme ?? '-'}`, () => {
          const u = buildChatbotEmbedUrl({ origin: 'https://damba.io', slug: 'clinique', account, theme, fill });
          // Oracle : la même URL que sans l'option, plus `&fill=1` en DERNIER si et seulement si fill === true.
          const sans = buildChatbotEmbedUrl({ origin: 'https://damba.io', slug: 'clinique', account, theme });
          expect(u).toBe(fill === true ? `${sans}&fill=1` : sans);
        });
      }
    }
  }
});

// ── 2) Lecture des messages ───────────────────────────────────────────────────────────────────────

describe('Banc généré — lecture des messages du cadre', () => {
  const sources = ['damba-dossier', 'damba-form', 'autre', undefined];
  const slugs = ['clinique', 'autre-dossier', undefined];
  const types = ['damba:ready', 'damba:height', 'damba:message', 'damba:form-submitted', 'damba:submitted', 'inconnu', undefined];
  for (const source of sources) {
    for (const slug of slugs) {
      for (const type of types) {
        const attenduType = source === 'damba-dossier' && slug === 'clinique'
          ? (type === 'damba:ready' ? 'ready' : type === 'damba:height' ? 'height' : type === 'damba:message' ? 'message' : type === 'damba:form-submitted' ? 'form-submitted' : null)
          : null;
        it(`source=${source ?? '-'} slug=${slug ?? '-'} type=${type ?? '-'} → ${attenduType ?? 'null'}`, () => {
          const m = readChatbotMessage({ source, slug, type, height: 300, tier: 'llm', form: 'rdv' }, 'clinique');
          expect(m?.type ?? null).toBe(attenduType);
        });
      }
    }
  }
  const hauteurs: Array<[unknown, number | null]> = [
    [0, 0], [1, 1], [512, 512], [512.1, 513], [512.9, 513], [-5, 0], [1e6, 1e6],
    ['512', null], [null, null], [undefined, null], [NaN, null], [Infinity, null], [{}, null],
  ];
  for (const [h, attendu] of hauteurs) {
    it(`hauteur ${JSON.stringify(h)} → ${attendu === null ? 'ignorée' : attendu}`, () => {
      const m = readChatbotMessage({ source: 'damba-dossier', slug: 'clinique', type: 'damba:height', height: h }, 'clinique');
      if (attendu === null) { expect(m).toBeNull(); }
      else { expect(m).toEqual({ type: 'height', slug: 'clinique', height: attendu }); }
    });
  }
  const formes: unknown[] = [null, undefined, 0, '', 'texte', [], 42, true];
  for (const f of formes) {
    it(`donnée ${JSON.stringify(f) ?? 'undefined'} → null (jamais une exception)`, () => {
      expect(readChatbotMessage(f, 'clinique')).toBeNull();
    });
  }
  it('un tier ou un formulaire absent ne fait pas mentir le message', () => {
    expect(readChatbotMessage({ source: 'damba-dossier', slug: 'clinique', type: 'damba:message' }, 'clinique')).toEqual({ type: 'message', slug: 'clinique', tier: 'unknown' });
    expect(readChatbotMessage({ source: 'damba-dossier', slug: 'clinique', type: 'damba:form-submitted' }, 'clinique')).toEqual({ type: 'form-submitted', slug: 'clinique', form: '' });
  });
});

// ── 3) Montage sans framework ─────────────────────────────────────────────────────────────────────

function fakeHost() {
  const listeners: Array<(ev: { origin: string; source: unknown; data: unknown }) => void> = [];
  const win: HostWindowLike & { emit(ev: { origin: string; source: unknown; data: unknown }): void; listeners: typeof listeners } = {
    document: { createElement: () => ({ style: { cssText: '', height: '' }, attrs: {} as Record<string, string>, setAttribute(k: string, v: string) { this.attrs[k] = v; }, contentWindow: {} }) },
    location: { origin: 'https://site.test' },
    addEventListener: (_t, fn) => { listeners.push(fn); },
    removeEventListener: (_t, fn) => { const i = listeners.indexOf(fn); if (i >= 0) { listeners.splice(i, 1); } },
    emit: (ev) => { for (const l of [...listeners]) { l(ev); } },
    listeners,
  };
  const children: unknown[] = [];
  const container = { appendChild: (el: unknown) => { children.push(el); return el; }, removeChild: (el: unknown) => { const i = children.indexOf(el); if (i >= 0) { children.splice(i, 1); } return el; }, children };
  return { win, container };
}

describe('Banc généré — montage : hauteur suivie et bornée', () => {
  const bornes = [0, 300, 600, 1200];
  const hauteurs = [0, 100, 299, 300, 301, 599, 600, 601, 5000];
  for (const maxHeight of bornes) {
    for (const h of hauteurs) {
      const attendu = maxHeight > 0 ? Math.min(h, maxHeight) : h;
      it(`borne=${maxHeight || 'aucune'} hauteur=${h} → ${attendu}px`, () => {
        const { win, container } = fakeHost();
        const bot = mountDambaChatbot(container, { origin: 'https://damba.io', slug: 'clinique', maxHeight }, win);
        const frame = bot.frame as unknown as { style: { height: string }; contentWindow: unknown };
        win.emit({ origin: 'https://damba.io', source: frame.contentWindow, data: { source: 'damba-dossier', slug: 'clinique', type: 'damba:height', height: h } });
        expect(frame.style.height).toBe(`${attendu}px`);
        bot.destroy();
      });
    }
  }
});

describe('Banc généré — montage : qui a le droit de parler au cadre', () => {
  const origines = ['https://damba.io', 'https://evil.test', 'http://damba.io', ''];
  const sources = ['cadre', 'autre', 'null'] as const;
  for (const origin of origines) {
    for (const src of sources) {
      const attendu = origin === 'https://damba.io' && src === 'cadre';
      it(`origine=${origin || 'vide'} source=${src} → ${attendu ? 'écouté' : 'ignoré'}`, () => {
        const { win, container } = fakeHost();
        const bot = mountDambaChatbot(container, { origin: 'https://damba.io', slug: 'clinique' }, win);
        const frame = bot.frame as unknown as { style: { height: string }; contentWindow: unknown };
        const vus: string[] = [];
        bot.on('message', () => vus.push('message'));
        const source = src === 'cadre' ? frame.contentWindow : src === 'autre' ? {} : null;
        win.emit({ origin, source, data: { source: 'damba-dossier', slug: 'clinique', type: 'damba:message', tier: 'llm' } });
        expect(vus.length).toBe(attendu ? 1 : 0);
        bot.destroy();
      });
    }
  }
});

describe('Banc généré — montage : abonnements et destruction', () => {
  const evenements = ['ready', 'height', 'message', 'form-submitted'] as const;
  for (const ev of evenements) {
    it(`on('${ev}') reçoit le sien, pas ceux des autres ; le désabonnement coupe`, () => {
      const { win, container } = fakeHost();
      const bot = mountDambaChatbot(container, { origin: 'https://damba.io', slug: 'clinique' }, win);
      const frame = bot.frame as unknown as { contentWindow: unknown };
      let n = 0;
      const off = bot.on(ev, () => { n++; });
      const envoie = (type: string) => win.emit({ origin: 'https://damba.io', source: frame.contentWindow, data: { source: 'damba-dossier', slug: 'clinique', type, height: 100, tier: 't', form: 'f' } });
      envoie('damba:ready'); envoie('damba:height'); envoie('damba:message'); envoie('damba:form-submitted');
      expect(n).toBe(1);
      off();
      envoie(`damba:${ev === 'ready' ? 'ready' : ev === 'height' ? 'height' : ev === 'message' ? 'message' : 'form-submitted'}`);
      expect(n).toBe(1);
      bot.destroy();
      expect(win.listeners.length).toBe(0);
    });
    it(`plusieurs abonnés à '${ev}' sont tous appelés, et destroy() les libère`, () => {
      const { win, container } = fakeHost();
      const bot = mountDambaChatbot(container, { origin: 'https://damba.io', slug: 'clinique' }, win);
      const frame = bot.frame as unknown as { contentWindow: unknown };
      let a = 0; let b = 0;
      bot.on(ev, () => { a++; }); bot.on(ev, () => { b++; });
      const type = ev === 'form-submitted' ? 'damba:form-submitted' : `damba:${ev}`;
      win.emit({ origin: 'https://damba.io', source: frame.contentWindow, data: { source: 'damba-dossier', slug: 'clinique', type, height: 100, tier: 't', form: 'f' } });
      expect([a, b]).toEqual([1, 1]);
      bot.destroy();
      win.emit({ origin: 'https://damba.io', source: frame.contentWindow, data: { source: 'damba-dossier', slug: 'clinique', type, height: 100 } });
      expect([a, b]).toEqual([1, 1]);
    });
  }
  const hauteursDepart = [undefined, 0, 320, 480, 900];
  for (const initialHeight of hauteursDepart) {
    it(`hauteur de départ ${initialHeight ?? 'par défaut'} : posée sur le cadre`, () => {
      const { win, container } = fakeHost();
      const bot = mountDambaChatbot(container, { origin: 'https://damba.io', slug: 'clinique', initialHeight }, win);
      const frame = bot.frame as unknown as { style: { cssText: string } };
      expect(frame.style.cssText).toContain(`height:${initialHeight ?? CHATBOT_DEFAULT_HEIGHT}px`);
      bot.destroy();
    });
  }
  for (const slug of ['AB', '', 'a_b', 'a b', '../admin']) {
    it(`slug invalide « ${slug} » : erreur explicite, rien n’est monté`, () => {
      const { win, container } = fakeHost();
      expect(() => mountDambaChatbot(container, { origin: 'https://damba.io', slug }, win)).toThrow(/slug/);
      expect(container.children.length).toBe(0);
      expect(win.listeners.length).toBe(0);
    });
  }
});
