# @neurobitcorp/libxn-chatbot-embed

Intégrer le **chat public d'un dossier Damba** (un assistant ancré dans la mémoire, les formulaires et les documents d'un dossier, ouvert aux visiteurs sans compte) dans n'importe quelle application.

Le chat vit dans un **cadre isolé** : la conversation du visiteur (nom, courriel, questions) n'est lisible par aucun script du site hôte. Le site apprend seulement qu'un message est parti (`message`) ou qu'un formulaire a été rempli (`form-submitted`), jamais leur contenu.

## Script autonome (aucune dépendance)

```html
<script src="https://VOTRE-DAMBA/valet.js" data-dossier="clinique" async></script>
```

Options : `data-mode="bubble"` (bouton flottant en bas à droite qui ouvre le chat ; défaut = en ligne, à la place du script), `data-height="520"`, `data-max-height="720"`, `data-theme="dark"`, `data-accent="#0891b2"`, `data-title="Assistant"`, `data-label="Une question ?"` (bulle).
Événements DOM republiés sur `window` : `damba:chatbot-ready`, `damba:chatbot-message`, `damba:chatbot-form-submitted`.

## Depuis une application (React, Angular, Vue, HTML)

```ts
import { mountDambaValet } from '@neurobitcorp/libxn-chatbot-embed';

const bot = mountDambaValet(document.getElementById('aide')!, { origin: 'https://VOTRE-DAMBA', slug: 'clinique', maxHeight: 720 });
const off = bot.on('form-submitted', (m) => console.log('formulaire rempli :', m.form));
// … plus tard
off(); bot.destroy();
```

React : appeler `mountDambaValet` dans un `useEffect` et `destroy()` au nettoyage. Angular : dans `ngAfterViewInit` / `ngOnDestroy`.

## Sans script

```html
<iframe src="https://VOTRE-DAMBA/d/clinique?embed=1" style="width:100%;height:520px;border:0"></iframe>
```

## API

- `buildChatbotEmbedUrl({ origin, slug, theme?, accent?, parentOrigin? })` → URL du cadre (`''` si le slug est invalide).
- `readChatbotMessage(data, slug)` → `{ type: 'ready' | 'height' | 'message' | 'form-submitted', … } | null` (vérifiez `event.origin` et `event.source` avant).
- `mountDambaValet(container, options, window?)` (ancien nom `mountDambaChatbot`, toujours exporté) → `{ frame, on(event, fn), destroy() }`.
- `CHATBOT_DEFAULT_HEIGHT` = 480.
