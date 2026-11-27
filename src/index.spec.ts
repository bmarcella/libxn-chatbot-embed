// Le protocole d'intégration du chat public : URL du cadre, lecture des messages (source + slug), montage
// sans framework (origine + source vérifiées, hauteur suivie et bornée, on/destroy).
import { describe, expect, it } from 'vitest';
import { CHATBOT_DEFAULT_HEIGHT, buildChatbotEmbedUrl, mountDambaChatbot, mountDambaValet, readChatbotMessage, type HostWindowLike } from './index';

const base = { origin: 'https://damba.io', slug: 'clinique' };

describe('buildChatbotEmbedUrl', () => {
  it('URL /d/<slug>?embed=1, options transmises, barre finale tolérée', () => {
    expect(buildChatbotEmbedUrl(base)).toBe('https://damba.io/d/clinique?embed=1');
    expect(buildChatbotEmbedUrl({ ...base, origin: 'https://damba.io/' })).toBe('https://damba.io/d/clinique?embed=1');
    const u = buildChatbotEmbedUrl({ ...base, theme: 'dark', accent: '#0891b2', parentOrigin: 'https://site.test' });
    expect(u).toContain('theme=dark'); expect(u).toContain('accent=%230891b2'); expect(u).toContain('parentOrigin=https%3A%2F%2Fsite.test');
  });
  it('fill : cadre à hauteur fixe (panneau, bulle) → fill=1 ; absent ou faux → rien (ajout, rien ne change)', () => {
    expect(buildChatbotEmbedUrl({ ...base, fill: true })).toBe('https://damba.io/d/clinique?embed=1&fill=1');
    expect(buildChatbotEmbedUrl({ ...base, fill: false })).toBe('https://damba.io/d/clinique?embed=1');
    expect(buildChatbotEmbedUrl(base)).not.toContain('fill');
  });
  it('accent non hexadécimal écarté ; slug invalide → vide (jamais une page morte)', () => {
    expect(buildChatbotEmbedUrl({ ...base, accent: 'red' })).not.toContain('accent');
    expect(buildChatbotEmbedUrl({ ...base, slug: 'AB' })).toBe('');
    expect(buildChatbotEmbedUrl({ ...base, slug: '../admin' })).toBe('');
    expect(buildChatbotEmbedUrl({ ...base, slug: '' })).toBe('');
  });
  it('compte fourni : /d/<compte>/<slug> (BUG-0213) ; mal formé → vide, jamais un repli sur /d/<slug>', () => {
    expect(buildChatbotEmbedUrl({ ...base, account: 'ha111111' })).toBe('https://damba.io/d/ha111111/clinique?embed=1');
    expect(buildChatbotEmbedUrl({ ...base, account: '' })).toBe('https://damba.io/d/clinique?embed=1');
    expect(buildChatbotEmbedUrl({ ...base, account: '../x' })).toBe('');
    expect(buildChatbotEmbedUrl({ ...base, account: 'AB12' })).toBe('');
  });
});

describe('readChatbotMessage', () => {
  it('ne lit que les messages damba-dossier du bon slug ; formes normalisées', () => {
    expect(readChatbotMessage({ source: 'damba-dossier', slug: 'clinique', type: 'damba:ready' }, 'clinique')).toEqual({ type: 'ready', slug: 'clinique' });
    expect(readChatbotMessage({ source: 'damba-dossier', slug: 'clinique', type: 'damba:height', height: 512.3 }, 'clinique')).toEqual({ type: 'height', slug: 'clinique', height: 513 });
    expect(readChatbotMessage({ source: 'damba-dossier', slug: 'clinique', type: 'damba:height', height: 'x' }, 'clinique')).toBeNull();
    expect(readChatbotMessage({ source: 'damba-dossier', slug: 'clinique', type: 'damba:message', tier: 'llm' }, 'clinique')).toEqual({ type: 'message', slug: 'clinique', tier: 'llm' });
    expect(readChatbotMessage({ source: 'damba-dossier', slug: 'clinique', type: 'damba:form-submitted', form: 'rdv' }, 'clinique')).toEqual({ type: 'form-submitted', slug: 'clinique', form: 'rdv' });
    expect(readChatbotMessage({ source: 'damba-dossier', slug: 'autre', type: 'damba:ready' }, 'clinique')).toBeNull();
    expect(readChatbotMessage({ source: 'damba-form', slug: 'clinique', type: 'damba:ready' }, 'clinique')).toBeNull();
    expect(readChatbotMessage(null, 'clinique')).toBeNull();
    expect(readChatbotMessage({ source: 'damba-dossier', slug: 'clinique', type: 'damba:inconnu' }, 'clinique')).toBeNull();
  });
});

/** Un hôte factice : un document qui crée des éléments minimaux et une fenêtre qui distribue les messages. */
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

describe('mountDambaChatbot', () => {
  it('crée le cadre (URL, hauteur de départ), suit la hauteur BORNÉE, distribue les événements, se détruit', () => {
    const { win, container } = fakeHost();
    const bot = mountDambaChatbot(container, { ...base, maxHeight: 600 }, win);
    const frame = bot.frame as unknown as { src: string; style: { cssText: string; height: string }; contentWindow: unknown };
    expect(frame.src).toBe('https://damba.io/d/clinique?embed=1&parentOrigin=https%3A%2F%2Fsite.test');
    expect(frame.style.cssText).toContain(`height:${CHATBOT_DEFAULT_HEIGHT}px`);
    expect(container.children.length).toBe(1);
    const got: string[] = [];
    bot.on('message', (m) => got.push(m.type));
    bot.on('form-submitted', (m) => got.push(`${m.type}:${(m as { form: string }).form}`));
    const msg = (data: unknown, o = 'https://damba.io', src: unknown = frame.contentWindow) => win.emit({ origin: o, source: src, data });
    msg({ source: 'damba-dossier', slug: 'clinique', type: 'damba:height', height: 900 });
    expect(frame.style.height).toBe('600px'); // borné
    msg({ source: 'damba-dossier', slug: 'clinique', type: 'damba:height', height: 300 });
    expect(frame.style.height).toBe('300px');
    msg({ source: 'damba-dossier', slug: 'clinique', type: 'damba:message', tier: 'facts' });
    msg({ source: 'damba-dossier', slug: 'clinique', type: 'damba:form-submitted', form: 'rdv' });
    // Mauvaise origine, mauvaise source, mauvais slug : ignorés.
    msg({ source: 'damba-dossier', slug: 'clinique', type: 'damba:message', tier: 'x' }, 'https://evil.test');
    msg({ source: 'damba-dossier', slug: 'clinique', type: 'damba:message', tier: 'x' }, 'https://damba.io', {});
    msg({ source: 'damba-dossier', slug: 'autre', type: 'damba:message', tier: 'x' });
    expect(got).toEqual(['message', 'form-submitted:rdv']);
    bot.destroy();
    expect(container.children.length).toBe(0);
    expect(win.listeners.length).toBe(0);
  });
  it('slug invalide → erreur explicite ; on() rend un désabonnement', () => {
    const { win, container } = fakeHost();
    expect(() => mountDambaChatbot(container, { ...base, slug: 'X' }, win)).toThrow(/slug/);
    const bot = mountDambaChatbot(container, base, win);
    let n = 0; const off = bot.on('ready', () => { n++; });
    const frame = bot.frame as unknown as { contentWindow: unknown };
    win.emit({ origin: 'https://damba.io', source: frame.contentWindow, data: { source: 'damba-dossier', slug: 'clinique', type: 'damba:ready' } });
    off();
    win.emit({ origin: 'https://damba.io', source: frame.contentWindow, data: { source: 'damba-dossier', slug: 'clinique', type: 'damba:ready' } });
    expect(n).toBe(1);
  });
});

describe('mountDambaValet', () => {
  it('nom produit : la même fonction que mountDambaChatbot, qui reste exporté (sites déjà intégrés)', () => {
    expect(mountDambaValet).toBe(mountDambaChatbot);
  });
});
