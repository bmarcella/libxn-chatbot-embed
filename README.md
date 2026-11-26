# @neurobitcorp/libxn-chatbot-embed

Embed the **public chat of a Damba dossier** (an assistant grounded in the dossier's memory, forms and documents, open to visitors without an account) in any application.

The chat lives in an **isolated frame**: the visitor's conversation (name, email, questions) cannot be read by any script of the host site. The site only learns that a message was sent (`message`) or that a form was filled in (`form-submitted`), never their content.

## Quick start: the chat on your site in 5 minutes

1. **Make a dossier public.** In Damba, open the dossier, *Sharing* page, *Public dossier* card: turn it on and pick a **slug** (3 to 40 characters: lowercase letters, digits, hyphens), for example `clinic`. The chat answers from that dossier's memory, forms and documents.
2. **Note three values.** The address of your Damba installation (`origin`, for example `https://damba.io`), the dossier slug, and your **account id** (`account`: 4 to 32 lowercase letters and digits). A slug is only unique within its account, so the account id makes the address exact (`/d/<account>/<slug>`). The snippet shown in the *Public dossier* card already includes it.
3. **Put the chat in the page.** The shortest way, with no install:

   ```html
   <div id="help"></div>
   <script src="https://damba.io/valet.js" data-account="your-account-id" data-dossier="clinic" async></script>
   ```

   Or, from an application, after `npm install @neurobitcorp/libxn-chatbot-embed`:

   ```ts
   import { mountDambaChatbot } from '@neurobitcorp/libxn-chatbot-embed';

   const bot = mountDambaChatbot(document.getElementById('help')!, {
     origin: 'https://damba.io',
     account: 'your-account-id',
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

## Standalone script (no dependency)

```html
<script src="https://YOUR-DAMBA/valet.js" data-account="your-account-id" data-dossier="clinic" async></script>
```

Options: `data-account` (account id; without it, the older address `/d/<slug>` is used), `data-mode="bubble"` (floating button at the bottom right that opens the chat; default = inline, in place of the script), `data-height="520"`, `data-max-height="720"`, `data-theme="dark"`, `data-accent="#0891b2"`, `data-title="Assistant"`, `data-label="A question?"` (bubble).
DOM events re-published on `window`: `damba:chatbot-ready`, `damba:chatbot-message`, `damba:chatbot-form-submitted`.

## From an application (React, Angular, Vue, HTML)

```ts
import { mountDambaChatbot } from '@neurobitcorp/libxn-chatbot-embed';

const bot = mountDambaChatbot(document.getElementById('help')!, { origin: 'https://YOUR-DAMBA', account: 'your-account-id', slug: 'clinic', maxHeight: 720 });
const off = bot.on('form-submitted', (m) => console.log('form filled:', m.form));
// … later
off(); bot.destroy();
```

React: call `mountDambaChatbot` in a `useEffect` and `destroy()` on cleanup. Angular: in `ngAfterViewInit` / `ngOnDestroy`.

## Without a script

```html
<iframe src="https://YOUR-DAMBA/d/your-account-id/clinic?embed=1" style="width:100%;height:520px;border:0"></iframe>
```

## API

- `buildChatbotEmbedUrl({ origin, slug, account?, theme?, accent?, parentOrigin? })` → URL of the frame (`''` if the slug is invalid).
- `readChatbotMessage(data, slug)` → `{ type: 'ready' | 'height' | 'message' | 'form-submitted', … } | null` (check `event.origin` and `event.source` first).
- `mountDambaChatbot(container, options, window?)` (also exported under the older name `mountDambaValet`) → `{ frame, on(event, fn), destroy() }`.
- `CHATBOT_DEFAULT_HEIGHT` = 480.

## License

MIT, NeuroBit Corp.
