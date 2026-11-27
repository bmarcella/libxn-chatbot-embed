# @damba/libxn-chatbot-embed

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

   Or, from an application, after `npm install @damba/libxn-chatbot-embed`:

   ```ts
   import { mountDambaChatbot } from '@damba/libxn-chatbot-embed';

   const bot = mountDambaChatbot(document.getElementById('help')!, {
     origin: 'https://damba.io',
     account: 'your-account-id',
     slug: 'clinic',
     theme: 'light',        // or 'dark'
     accent: '#7c3aed',     // optional, hexadecimal only
     maxHeight: 720,        // the frame grows with the conversation, then scrolls inside
     // fill: true,         // only if YOU give the container a fixed height (drawer, panel)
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

Options: `data-account` (account id; without it, the older address `/d/<slug>` is used), `data-mode="bubble"` (floating button at the bottom right that opens the chat; default = inline, in place of the script), `data-height="520"`, `data-max-height="720"` (in bubble mode: the panel height, 640 by default), `data-theme="dark"`, `data-accent`, `data-title="Assistant"`, `data-label="A question?"` (bubble).

Bubble look (all optional):

- `data-accent`: colors the bubble AND the chat (send button, visitor messages).
- `data-button-color`: colors the bubble only (wins over `data-accent` for the bubble).
- `data-button-text-color`: text and icon color of the bubble. Default: white or near black, whichever reads best on the bubble color (computed automatically).
- `data-icon`: `chat`, `message`, `question`, `sparkle` or `none`. Built-in SVG icons only, no external image.
- `data-label=""` (empty): a round bubble with the icon alone (the `chat` icon if none is chosen). Its accessible name then comes from `data-title`. A label with an icon shows the icon, then the text.

Colors accept `#rgb`, `#rrggbb`, `rgb()` / `rgba()` and `hsl()` / `hsla()` (transparency is ignored). Any other value is ignored with a console warning and never copied into a style: the script runs on your site, so it only writes colors it has parsed and rewritten as `#rrggbb`. The frame receives the accent in that form too.

```html
<script src="https://www.damba.io/valet.js" data-account="your-account-id" data-dossier="clinic"
        data-mode="bubble" data-label="" data-icon="question" data-title="Ask us"
        data-accent="hsl(160, 100%, 24%)" async></script>
```

The panel opens with a short fade (none when the visitor asks the system to reduce motion), closes with Escape, and fits a 375 px screen. In bubble mode the frame has a fixed height and receives `fill=1`, so the message box stays at the bottom even before the first message.
DOM events re-published on `window`: `damba:chatbot-ready`, `damba:chatbot-message`, `damba:chatbot-form-submitted`.

## From an application (React, Angular, Vue, HTML)

```ts
import { mountDambaChatbot } from '@damba/libxn-chatbot-embed';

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

- `buildChatbotEmbedUrl({ origin, slug, account?, theme?, accent?, parentOrigin?, fill? })` → URL of the frame (`''` if the slug is invalid). `theme: 'dark'` turns the chat dark; `accent` (`#rgb` or `#rrggbb`) recolors its actions, with a readable text color chosen automatically; `fill: true` (added in 0.1.2) tells the page that its frame has a fixed height, so it fills it and keeps the message box at the bottom.
- `readChatbotMessage(data, slug)` → `{ type: 'ready' | 'height' | 'message' | 'form-submitted', … } | null` (check `event.origin` and `event.source` first).
- `mountDambaChatbot(container, options, window?)` (also exported under the older name `mountDambaValet`) → `{ frame, on(event, fn), destroy() }`.
- `CHATBOT_DEFAULT_HEIGHT` = 480.

## License

MIT, NeuroBit Corp.
