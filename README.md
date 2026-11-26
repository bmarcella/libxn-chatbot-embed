# @neurobitcorp/libxn-chatbot-embed

Intégrer le **chat public d'un dossier Damba** (un assistant ancré dans la mémoire, les formulaires et les documents d'un dossier, ouvert aux visiteurs sans compte) dans n'importe quelle application.

Le chat vit dans un **cadre isolé** : la conversation du visiteur (nom, courriel, questions) n'est lisible par aucun script du site hôte. Le site apprend seulement qu'un message est parti (`message`) ou qu'un formulaire a été rempli (`form-submitted`), jamais leur contenu.

## Mini tutoriel : le chat sur votre site en 5 minutes

1. **Rendez un dossier public.** Dans Damba, ouvrez le dossier, page *Partage*, fiche *Dossier public* : activez-le et choisissez un **slug** (3 à 40 caractères : minuscules, chiffres, tirets), par exemple `clinique`. Le chat répond depuis la mémoire, les formulaires et les documents de ce dossier.
2. **Relevez deux valeurs.** L'adresse de votre installation Damba (`origin`, par exemple `https://damba.io`) et le slug du dossier.
3. **Posez le chat dans la page.** Le plus court, sans installation :

   ```html
   <div id="aide"></div>
   <script src="https://damba.io/valet.js" data-dossier="clinique" async></script>
   ```

   Ou, depuis une application, après `npm install @neurobitcorp/libxn-chatbot-embed` :

   ```ts
   import { mountDambaChatbot } from '@neurobitcorp/libxn-chatbot-embed';

   const bot = mountDambaChatbot(document.getElementById('aide')!, {
     origin: 'https://damba.io',
     slug: 'clinique',
     theme: 'light',        // ou 'dark'
     accent: '#0891b2',     // facultatif
     maxHeight: 720,        // le cadre grandit avec la conversation, puis défile
   });
   ```

4. **Écoutez ce qui se passe (facultatif).** Le site n'apprend jamais le contenu de la conversation, seulement l'événement :

   ```ts
   const off = bot.on('form-submitted', (m) => console.log('formulaire rempli :', m.form));
   bot.on('message', (m) => console.log('réponse de niveau', m.tier));
   ```

5. **Nettoyez à la fermeture.** `off(); bot.destroy();` (React : dans le retour du `useEffect` ; Angular : dans `ngOnDestroy`).

Si rien ne s'affiche : vérifiez que le dossier est bien **public**, que le slug est exact (un slug invalide donne une adresse vide, jamais une page d'un autre dossier) et que `origin` est joignable depuis la page.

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
