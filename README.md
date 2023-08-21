# Discord Contact Form

A static contact form that delivers messages to a Discord channel without requiring visitors to log in. The Discord webhook URL lives in a Netlify environment variable and is never shipped to the browser.

## Architecture

```text
Browser
  |
  | POST JSON
  v
Netlify Function: netlify/functions/contact.mjs
  |
  | reads DISCORD_WEBHOOK_URL from the environment
  v
Discord webhook
```

- **Netlify** serves the static frontend and the serverless function.
- **GitHub Pages** serves the same static frontend, but sends submissions to the Netlify function because GitHub Pages has no serverless runtime and cannot read environment variables at runtime.
- The webhook URL is only present in the Netlify function's environment. It is not in `index.html`, CSS, JavaScript, or `config.js`.

## Features

- **Secret webhook URL** stored in `DISCORD_WEBHOOK_URL` on Netlify
- **Serverless proxy** so the browser never talks to Discord directly
- **No login required** - works in any modern browser
- **Configurable subject dropdown** with prepopulated categories
- **Inline validation and status feedback**
- **Message character counter** with a 1000-character limit
- **Consent checkbox and privacy note**
- **Clear form button** and disabled controls while sending
- **Honeypot field and Discord mention suppression** for basic spam protection
- **Basic per-IP rate limiting** in the function
- **Responsive dark theme** inspired by Discord
- **Separated HTML, CSS, JavaScript, and runtime configuration**
- **Embeddable widget** that can drop the form into any existing static website

## Project Structure

```text
.
├── public/
│   ├── index.html
│   ├── embed/contact-widget.js  # one-script embed for other sites
│   └── assets/
│       ├── css/styles.css
│       └── js/
│           ├── app.js
│           └── config.js        # public, generated at build time
├── netlify/functions/contact.mjs
├── scripts/generate-config.mjs
├── .github/workflows/pages.yml
├── netlify.toml
├── .env.example
└── README.md
```

## Environment Variables

| Variable | Where | Secret? | Purpose |
|----------|-------|---------|---------|
| `DISCORD_WEBHOOK_URL` | Netlify function environment | **Yes** | Discord webhook that receives submissions |
| `ALLOWED_ORIGINS` | Netlify function environment | No | Comma-separated browser origins allowed to call the function |
| `RATE_LIMIT_PER_MINUTE` | Netlify function environment | No | Per-IP submission limit, default `10`; set `0` to disable |
| `CONTACT_SUBJECTS` | Netlify function environment / build environment | No | Comma-separated categories for the subject dropdown and optional server allowlist |
| `CONTACT_ENDPOINT` | GitHub Actions repository variable / build environment | No | Public Netlify function URL used by GitHub Pages |

`CONTACT_ENDPOINT` is intentionally public. It is only the function address, never the webhook URL.

If `CONTACT_SUBJECTS` is set, the function rejects subjects that are not in that list. Keep the Netlify value, the GitHub Actions repository variable (if used), and any embed `data-subjects` values in sync.

## Local Development

1. Copy the example environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Put your real Discord webhook URL in `.env`:

   ```dotenv
   DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
   ALLOWED_ORIGINS=http://localhost:8888,http://127.0.0.1:8888
   CONTACT_SUBJECTS=General Inquiry,Technical Support,Billing,Sales,Feedback,Bug Report,Partnership,Other
   ```

3. Start the static site and function together:

   ```powershell
   npx netlify-cli dev
   ```

4. Open `http://localhost:8888`.

`npm run build` regenerates `public/assets/js/config.js` from `CONTACT_ENDPOINT`. With no `CONTACT_ENDPOINT`, the app uses the same-origin function at `/.netlify/functions/contact`, which is correct for local Netlify Dev and Netlify hosting.

## Netlify Deployment

1. Create a Netlify site from this repository. `netlify.toml` already sets:
   - publish directory: `public`
   - functions directory: `netlify/functions`
   - build command: `npm run build`
2. Add the function environment variables in **Site configuration > Environment variables**:
   - `DISCORD_WEBHOOK_URL` - your real webhook URL, marked as secret
   - `ALLOWED_ORIGINS` - include your GitHub Pages origin and any custom frontend domain, for example:
     ```text
     https://automationxperts.github.io,https://your-custom-domain.example
     ```
   - `RATE_LIMIT_PER_MINUTE` - optional
   - `CONTACT_SUBJECTS` - optional categories for the dropdown/allowlist, for example:
     ```text
     General Inquiry,Technical Support,Billing,Sales,Feedback,Bug Report,Partnership,Other
     ```
3. Deploy the site.
4. Note the function URL:
   ```text
   https://YOUR-SITE.netlify.app/.netlify/functions/contact
   ```

Netlify's own frontend is same-origin with the function, so it needs no `CONTACT_ENDPOINT` value.

## GitHub Pages Deployment

GitHub Pages cannot read Netlify environment variables directly. It uses the deployed Netlify function as a proxy, so the secret still stays on Netlify.

1. Set a GitHub Actions repository variable:
   - **Settings > Secrets and variables > Actions > Variables > New repository variable**
   - Name: `CONTACT_ENDPOINT`
   - Value: `https://YOUR-SITE.netlify.app/.netlify/functions/contact`
2. Optionally set `CONTACT_SUBJECTS` as a second repository variable with the same comma-separated categories used on Netlify.
3. Set **Settings > Pages > Build and deployment > Source** to **GitHub Actions**.
4. Push to `main` or run the **Deploy static site to GitHub Pages** workflow manually.

The workflow runs `scripts/generate-config.mjs`, writes the endpoint and subjects into `public/assets/js/config.js`, and deploys the `public` directory. It fails early with a clear error if `CONTACT_ENDPOINT` is not set, so a broken form is not published.

If you use a custom domain on GitHub Pages, add that origin to `ALLOWED_ORIGINS` on Netlify.

## Embed On Any Static Website

The form can be dropped into any existing static site (plain HTML, GitHub Pages, Hugo, Jekyll, WordPress static export, and so on) with one script. The iframe is served by your Netlify site, so the webhook remains server-side and no build step is required on the third-party site.

```html
<div id="contact-form"></div>
<script
  src="https://YOUR-SITE.netlify.app/embed/contact-widget.js"
  data-target="#contact-form"
  data-title="Contact us"
  data-subtitle="We usually reply within one business day."
  data-subjects="General Inquiry|Technical Support|Billing|Sales|Feedback|Bug Report|Partnership|Other"
  data-height="760">
</script>
```

Supported data attributes:

| Attribute | Purpose |
|-----------|---------|
| `data-target` | CSS selector for the container to mount into |
| `data-title` | Optional form heading |
| `data-subtitle` | Optional text under the heading |
| `data-subjects` | Categories separated by `|` or commas |
| `data-height` | Initial iframe height in pixels; the widget auto-resizes after load |
| `data-max-width` | Maximum iframe width, default `560px` |

You can also embed the page directly:

```html
<iframe
  src="https://YOUR-SITE.netlify.app/index.html?embed=1&title=Contact%20us&subjects=General%20Inquiry%7CTechnical%20Support"
  title="Contact us"
  style="width:100%;max-width:560px;height:760px;border:0"
  loading="lazy">
</iframe>
```

The direct iframe URL supports `embed=1`, `title`, `subtitle`, and `subjects` query parameters. Subjects use `|` internally so category names can contain commas.

### Changing Categories

You can configure the dropdown in three places:

1. **Whole deployment:** set `CONTACT_SUBJECTS` in Netlify and in the GitHub Actions repository variables. The build writes the list into `public/assets/js/config.js`.
2. **Full-site defaults:** edit the `DEFAULT_SUBJECTS` array in `scripts/generate-config.mjs`, then run `npm run build`. Editing `public/assets/js/config.js` directly also works for static hosting, but a Netlify/GitHub Pages build regenerates that file.
3. **Embed only:** pass `data-subjects` to the widget or `subjects` to the iframe URL.

If the function has `CONTACT_SUBJECTS` set, custom embed categories must also be present in that Netlify env list, otherwise the server rejects the submission. Leave `CONTACT_SUBJECTS` unset if you want the function to accept any non-empty subject up to 80 characters.

## How It Works

1. The browser validates the form and posts JSON to the contact function.
2. The function checks the request origin, rate limit, body size, and field values.
3. The function reads `DISCORD_WEBHOOK_URL` from its environment.
4. The function posts a formatted embed to Discord with mentions disabled.
5. The browser receives a small JSON result and shows a status message.

The function accepts the following JSON fields:

```json
{
  "name": "Jane Doe",
  "mobile": "9876543210",
  "email": "jane@example.com",
  "subject": "Technical Support",
  "message": "Hello",
  "consent": true,
  "website": "",
  "userAgent": "...",
  "language": "en-US",
  "browser": "Google Chrome",
  "operatingSystem": "Windows",
  "gpu": "...",
  "screenResolution": "1920x1080",
  "deviceModel": "Unknown device",
  "cookieId": "..."
}
```

`website` is the honeypot field. If it contains a value, the function returns a normal-looking success response without forwarding anything to Discord.

## Collected Information

| Field | Description |
|-------|-------------|
| Name | Visitor's name |
| Mobile Number | 10-digit mobile number (used as a contact identifier) |
| Email | Visitor's email address |
| Subject | Selected category from the dropdown |
| Message | Text of the message |
| IP Address | Visitor's IP address, read from Netlify request headers |
| User Agent | Browser and device user agent string |
| Language | Browser language setting |
| Browser | Name of the browser |
| Operating System | Visitor's operating system |
| GPU | GPU name reported by WebGL |
| Date and Time | Server-side UTC timestamp of submission |
| Screen Resolution | Screen resolution reported by the browser (`window.screen`) |
| Device Model | Device model detected from the user agent, or "Unknown device" |
| Cookie ID | Random identifier stored in a cookie for visitor tracking |

## Security Notes

- Never put `DISCORD_WEBHOOK_URL` in `public/`, `config.js`, HTML, CSS, client JavaScript, or a GitHub Actions secret that gets injected into the page. Anything sent to a browser is public.
- Keep the webhook URL only in Netlify's server-side environment.
- The Netlify function validates input, limits request size, suppresses Discord mentions, and applies a basic per-IP rate limit.
- Rate limiting is best-effort because serverless instances are ephemeral. For stronger abuse protection, add a persistent store or a CAPTCHA provider.
- **Rotate the old webhook:** earlier commits in this repository contained a hardcoded webhook URL. If this repository is public, treat that old URL as compromised and regenerate it in Discord. Purging Git history requires a separate history rewrite.

## Browser Support

Any modern browser with JavaScript enabled is supported. The page loads Bootstrap 5 from a CDN and uses WebGL when available; when WebGL is unavailable, GPU information is reported as "Unknown".

## License

Released under the [MIT License](LICENSE).

- Copyright (c) 2023 Automation Expert
