# @neurobitcorp/libxn-chatbot-embed

Intégrer le **chat public d'un dossier Damba** (un assistant ancré dans la mémoire, les formulaires et les documents d'un dossier, ouvert aux visiteurs sans compte) dans n'importe quelle application.

Le chat vit dans un **cadre isolé** : la conversation du visiteur (nom, courriel, questions) n'est lisible par aucun script du site hôte. Le site apprend seulement qu'un message est parti (`message`) ou qu'un formulaire a été rempli (`form-submitted`), jamais leur contenu.

## Quick start: the chat on your site in 5 minutes

1. **Make a dossier public.** In Damba, open the dossier, *Sharing* page, *Public dossier* card: turn it on and pick a **slug** (3 to 40 characters: lowercase letters, digits, hyphens), for example `clinic`. The chat answers from that dossier's memory, forms and documents.
2. **Note two values.** The address of your Damba installation (`origin`, for example `https://damba.io`) and the dossier slug.
3. **Put the chat in the page.** The shortest way, with no install:

   ```html
   <div id="help"></div>
   <script src="https://damba.io/valet.js" data-dossier="clinic" async></script>
   ```

   Or, from an application, after `npm install @neurobitcorp/libxn-chatbot-embed`:

   ```ts
   import { mountDambaChatbot } from '@neurobitcorp/libxn-chatbot-embed';

   const bot = mountDambaChatbot(document.getElementById('help')!, {
     origin: 'https://damba.io',
     slug: 'clinic',
     theme: 'light',        // or 'dark'
     accent: '#0891b2',     // optional
     maxHeight: 720,        // the frame grows with the conversation, then scrolls inside
   });
   ```

4. **Listen to what happens (optional).** Your site never learns the content of the conversation, only that something happened:

   ```ts
   const off = bot.on('form-submitted', (m) => console.log('form filled:', m.form));
   bot.on('message', (m) => console.log('reply tier', m.tier));
   ```

5. **Clean up on close.** `off(); bot.destroy();` (React: in the `useEffect` cleanup; Angular: in `ngOnDestroy`).

If nothing shows up: check that the dossier is really **public**, that the slug is exact (an invalid slug yields an empty address, never another dossier's page) and that `origin` is reachable from the page.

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
