# MUSE AI Creative Studio

MUSE is a login-protected web app for creating and editing images in a chat. A creator can turn a product brief into a first draft, select a specific image for revision and compare the two versions before downloading one.

Built by **Akshaya R** for the **GoStudio.ai Product Engineering Intern assignment**.

[Deploy on Vercel](#deploy-on-vercel) · [Quick start](#quick-start) · [Screenshots](#screenshots) · [AI configuration](#ai-configuration) · [How it works](#how-it-works) · [Testing](#testing) · [One-page write-up](Muse-Writeup.pdf)

## Version 1

- **Sign in** with the private reviewer account and sign out from the sidebar.
- **Create** an image from a prompt or attach a JPG, PNG or WebP file up to 3 MB.
- **Revise** any result by selecting **Edit**. A thumbnail above the prompt shows which version will be sent.
- **Compare** the original and the revision in one frame, then download the version you prefer.
- **Return** to a conversation from **Recent chats** or find a result visually in **Creations**.

**Integration status** — The working image workflow uses Cloudflare Workers AI with FLUX.2 Klein 4B. The separate fal Agent SDK integration returned HTTP 403 because the test account lacked the required AGENT preset. Live fal generation remains unverified. The Cloudflare workflow sends requests directly to an image model and does not fulfill the assignment’s fal Agent SDK requirement on its own.

## Version 2 priorities

1. **Verify fal Agent end to end.** Let creators answer clarification questions, approve work and request short videos in the same thread.
2. **Show remaining quota.** Help users decide whether to spend another generation on a revision.
3. **Group edits by parent image.** Make it easy to find several variations of the same original.
4. **Add optional sync.** Let users pick up a project on another device without moving files manually.

## Screenshots

![Muse sign-in page with a sunset illustration and reviewer credentials form](docs/screenshots/login.jpg)

### A lavender perfume campaign

These three screenshots follow a real session with **Cloudflare Workers AI** and **FLUX.2 Klein 4B**.

**1. Start a brief.** Open a new chat, describe the product and choose an aspect ratio. The paperclip lets you attach a reference photo. The sidebar keeps earlier briefs within reach.

![MUSE desktop workspace in Workers AI mode with a prompt box, attachment control, aspect ratio selector and recent chats](docs/screenshots/workers-workspace.webp)

**2. Review the result in context.** The prompt “perfume should be lavender” appears above the image. The label **Image created · FLUX.2** identifies this as a fresh generation. To revise a specific image, select **Edit** beneath it before sending the next instruction.

![Workers AI conversation showing the lavender perfume prompt and the image returned by FLUX.2](docs/screenshots/workers-generation.webp)

**3. Inspect the full image.** Click the result to see the whole composition. Here the bottle is centred, the lavender sprigs frame its base and the background fades from cream to violet. Close the viewer to download the image or continue editing.

![Full image viewer showing a translucent lavender perfume bottle and lavender sprigs on a softly lit surface](docs/screenshots/workers-full-image.webp)

### Comparing and finding drafts

When a client asks for a different background, the bottle shape and label should stay consistent. Select **Edit** on the preferred draft, check the thumbnail above the composer and describe the change. Use **Compare** to catch any unintended changes before exporting.

The examples below use **Local preview** with [built-in illustrations](public/art.js). They demonstrate the controls without consuming AI credits.

| Compare two versions | Find earlier work |
| --- | --- |
| ![Before and after slider showing two colour treatments of a perfume bottle](docs/screenshots/compare.jpg) | ![Creations gallery with four thumbnails from three conversations](docs/screenshots/gallery.jpg) |
| Drag the slider to reveal either image. | Select a thumbnail to reopen its conversation. |

<details>
<summary><strong>Mobile editing view</strong> — see the selected reference and prompt</summary>

<p align="center"><img src="docs/screenshots/mobile.jpg" width="320" alt="Mobile MUSE thread with a perfume bottle selected as the reference for the next edit"></p>

</details>

## Which mode should I use?

| Mode | What you can try | What you need |
| --- | --- | --- |
| Local preview | Explore the layout, remix sample colours, compare versions and reopen chats | Node.js and npm |
| Workers AI | Generate an image, upload a reference or edit a selected result | Cloudflare account ID and Workers AI token |
| fal Agent SDK | Test the agent workflow, including questions, approvals and media requests | A fal key with the AGENT preset. Live access is pending verification. |

## Quick start

Install [Node.js](https://nodejs.org/) 22.22 or newer and Git. From a terminal, run

```sh
git clone https://github.com/Akshaya2720/MUSE-AI-Creative-Studio.git
cd MUSE-AI-Creative-Studio
npm ci
npm run setup
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Find the login ID and generated password in the local `.env` file. The setup command fills missing values and preserves existing provider keys. Without provider keys, the studio uses sample illustrations. Choose **Product photography**, send the prompt, select **Remix colours**, send again and open **Compare**.

## Deploy on Vercel

1. [Import this repository](https://vercel.com/new) from GitHub. Use the repository root, **Express** framework and default output settings. The public folder includes the generated SVG icons. Vercel runs the default Express export in `server.js`. GitHub Pages cannot run the API.
2. In **Environment Variables**, add the five values below for Production. Keep secrets out of Git, frontend code, screenshots and demo recordings. Use only trusted branches with these values.
3. Click **Deploy**. If variables change later, redeploy. Open the production URL in a private window. Verify that the Muse login appears without requiring a Vercel account.
4. Sign in and check for **Workers AI**. Run the perfume example below, edit it, download the result and sign out. A successful generation confirms that the API token works. Share only the production link, login ID and studio password privately with the reviewer.

| Variable | Production value |
| --- | --- |
| `MUSE_USER` | A shared reviewer ID, such as `reviewer` |
| `MUSE_PASSWORD` | Use the random password from setup or generate a unique one in a password manager. Minimum 16 characters. |
| `MUSE_PROVIDER` | `cloudflare` |
| `CLOUDFLARE_ACCOUNT_ID` | Your account ID |
| `CLOUDFLARE_API_TOKEN` | A dedicated Workers AI token |

**Access and cost.** Missing login credentials block access. One shared account is intended for a private review. There is no registration, checkout or per-user billing. Signed HTTP-only cookies expire after eight hours. Sign-out clears the browser cookie. Change the password and redeploy to invalidate outstanding sessions on the new deployment. Disable old deployments or revoke the provider token after review. Request limits allow six generation attempts and ten login attempts per minute per IP on a warm instance. Multiple instances have independent limits. Use a shared quota store and individual accounts before opening to a larger audience.

[Workers Free](https://developers.cloudflare.com/workers-ai/platform/pricing/) shares 10,000 neurons per day across the account. The allowance resets at 00:00 UTC (05:30 IST). Requests fail when exhausted. Paid plans can incur overages. Check [Vercel Hobby limits](https://vercel.com/docs/plans/hobby) separately.

## AI configuration

For local changes, stop the server with **Ctrl+C**, edit the private `.env` created by setup and restart. On Vercel use the project environment settings.

### Cloudflare Workers AI

Follow the [Workers AI setup guide](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) to obtain an account ID and a Workers AI API token. Enter both values in `.env`.

```dotenv
MUSE_PROVIDER=cloudflare
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_workers_ai_token
```

Restart with `npm start`. The **Workers AI** badge means both values are present. A successful generation confirms access. Check [Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) for the daily free allowance and paid overages. MUSE cannot detect your billing plan.

**Try a real edit**

1. Choose **4:5** and send “A lavender perfume bottle on white marble, soft morning light, gentle shadows.”
2. Select **Edit** beneath the result. Confirm the bottle appears above the prompt.
3. Send “Change only the background to blush pink. Keep the bottle, label and lighting unchanged.”
4. Select **Compare**, inspect the label and download your preferred version.

Cloudflare receives the current prompt and the selected image, if any. Sending a new prompt without a reference starts a fresh image, even in the same chat. The available ratios are 1:1, 4:5, 9:16 and 16:9. **Auto** defaults to a square in this mode.

### fal Agent SDK

For accounts with the [AGENT permission preset](https://fal.ai/docs/documentation/agent/sdk/quickstart), set these values in `.env` and restart the server.

```dotenv
MUSE_PROVIDER=fal
FAL_KEY=your_agent_key
```

This path uses `@fal-ai/client` to create a response, poll its status, present questions or approvals and send answers back to the same task. It also includes direct media URLs, MP4 attachments, video requests and cancellation. These features need live verification with an authorized account. Model runs can incur charges. MUSE never switches providers automatically.

## How it works

MUSE uses a vanilla JavaScript frontend and an Express server. The browser communicates with the Express server, which holds the provider credentials. Only one provider is active at a time.

1. **Open the studio.** After sign-in, the browser calls `GET /api/config` to choose the controls for the configured mode. Missing credentials activate the sample preview.
2. **Choose a reference.** An upload goes to `POST /api/upload`. Selecting **Edit** instead reuses an existing result. Both paths show the chosen image above the prompt.
3. **Submit the request.** The browser sends the prompt and optional reference to `POST /api/task`. Cloudflare returns an image directly. In fal mode, the server creates an SDK response and the browser polls for updates, pausing when the agent needs an answer.
4. **Keep the result.** The browser saves the conversation and media references locally. Each new image gets its own result card, so earlier drafts remain available for comparison.

### Code map

| Component | Responsibility |
| --- | --- |
| [Sign-in](auth.js) and [session UI](public/login.js) | Protect all provider routes and manage the reviewer session |
| [Browser interface](public/index.html) and [CSS](public/style.css) | Responsive workspace, prompt controls, gallery and comparison dialog |
| [Client JavaScript](public/app.js) | Tracks the selected reference, displays results and stores chat history in IndexedDB |
| [Node.js and Express server](server.js) | Keeps credentials on the server, handles uploads and routes requests to the configured provider |
| [Cloudflare adapter](cloudflare.js) | Sends a multipart request to FLUX.2 Klein 4B, returns inline image data and briefly reuses repeated requests on one instance |
| [fal Agent integration](server.js) | Uses conversation IDs for context, response IDs for active tasks and artifact IDs to target earlier results |

**Storage and privacy** — New Cloudflare images and chats live in IndexedDB in the current browser profile. The server needs no persistent disk. Sign-out leaves local history in place. On shared computers use a private window or select **Studio guide → Clear local history** before signing out. A selected reference goes to Cloudflare on submission. In fal mode, attaching a file sends it to fal storage. Clearing local data does not remove provider data. The 3 MB limit leaves room for base64 encoding inside Vercel's default payload limits.

**Upgrading from the local build** — Download important images before switching. Old `muse-images/` files stay on your computer and old localStorage chats do not migrate automatically. Reattach a downloaded file to resume editing.

## Testing

### Automated checks

```sh
npm test
```

Tests require no provider credentials. Provider responses are simulated.

- Access tests cover login, missing configuration, tampered cookies, cross-origin requests, file limits, throttling and logout.

- [Cloudflare test](cloudflare.test.js) checks generation, reference editing, duplicate request handling and quota errors.
- [fal SDK test](agent.test.js) checks response creation, a pending approval, result extraction and editing by artifact ID.

### Manual checks on Windows

| Action | Observed result |
| --- | --- |
| Submit a description in Workers AI mode | A generated image appears inside the conversation. |
| Select **Edit**, change the prompt and send | The revision appears as a new result and **Compare** becomes available. |
| Drag the comparison slider | The original and revision are revealed in the same frame. |
| Download and refresh | The file saves locally and the conversation can be reopened. |

The fal test uses simulated responses. The [one-page write-up](Muse-Writeup.pdf) explains the scope, trade-offs and remaining access issue.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Local preview appears unexpectedly | Confirm `.env` is beside `package.json`, check the selected provider’s variables and restart the server. |
| Cloudflare returns 401 or 403 | Verify the account ID and the token’s Workers AI permissions. |
| Cloudflare returns 429 | Wait for the rate limit or daily quota to reset. Retrying a timed-out request can consume more quota. |
| fal returns 403 for the AGENT preset | Check the key’s preset. Adding Grants → Create to a custom key did not resolve this issue during testing. |
| A previous image is missing | Use the same browser profile, address and provider. Check whether site data was cleared. Remote media links may expire. |
