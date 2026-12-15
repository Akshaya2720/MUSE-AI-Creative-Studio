# MUSE AI Creative Studio

MUSE is a chat-based workspace for creating and revising images. Start with a description or a photo, choose exactly which version to edit, then drag a slider to see what changed.

[Quick start](#quick-start) · [Screenshots](#screenshots) · [AI configuration](#ai-configuration) · [Testing](#testing) · [One-page write-up](Muse-Writeup.pdf)

## Version 1

- **Create** an image from a prompt or attach a JPG, PNG or WebP file up to 10 MB.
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

These screenshots show the actual interface in **Local preview**. The sample artwork comes from [three built-in SVG illustrations](public/art.js). No AI service was called to produce these examples.

![MUSE desktop workspace with the prompt box, recent chats and three illustrated starters](docs/screenshots/studio.jpg)

### From first draft to final choice

Imagine preparing a perfume ad. You have several drafts and want to change the background of the first one. Select **Edit** on that draft. The reference thumbnail lets you check your choice before sending the instruction. **Compare** then helps you spot unintended changes to the bottle or label.

| Compare two versions | Find earlier work |
| --- | --- |
| ![Before and after slider showing two colour treatments of a perfume bottle](docs/screenshots/compare.jpg) | ![Creations gallery with four thumbnails from three conversations](docs/screenshots/gallery.jpg) |
| Drag the slider to reveal either image. | Select a thumbnail to reopen its conversation. |

<details>
<summary><strong>Mobile editing view</strong> — see the selected reference and prompt</summary>

<p align="center"><img src="docs/screenshots/mobile.jpg" width="320" alt="Mobile MUSE thread with a perfume bottle selected as the reference for the next edit"></p>

</details>

## Quick start

Install [Node.js](https://nodejs.org/) 22.22 or newer and Git. From a terminal, run

```sh
git clone https://github.com/Akshaya2720/MUSE-AI-Creative-Studio.git
cd MUSE-AI-Creative-Studio
npm ci
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Without credentials, MUSE starts in **Local preview**. Choose **Product photography**, send the prompt, select **Remix colours**, send again and open **Compare**. This exercises the interface without a provider account.

## AI configuration

Stop the server with **Ctrl+C**. Copy [.env.example](.env.example) to `.env` once, then edit the copy.

| Terminal | Command |
| --- | --- |
| Windows PowerShell | `Copy-Item .env.example .env` |
| macOS or Linux | `cp .env.example .env` |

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

| Component | Responsibility |
| --- | --- |
| [Browser interface](public/index.html) and [CSS](public/style.css) | Responsive workspace, prompt controls, gallery and comparison dialog |
| [Client JavaScript](public/app.js) | Tracks the selected reference, displays results and stores chat history in browser local storage |
| [Node.js and Express server](server.js) | Keeps credentials on the server, handles uploads and routes requests to the configured provider |
| [Cloudflare adapter](cloudflare.js) | Sends a multipart request to FLUX.2 Klein 4B, saves images and reuses duplicate requests with the same key for ten minutes |
| [fal Agent integration](server.js) | Uses conversation IDs for context, response IDs for active tasks and artifact IDs to target earlier results |

**Storage and privacy** — MUSE listens on the local computer only. Cloudflare mode saves uploads and results in `muse-images/`. The selected image goes to Cloudflare when you submit a prompt. In fal mode, attaching a file uploads it to fal storage. Clearing browser history leaves the underlying files in place. Keep `.env` private. Git ignores credentials, local images and dependencies.

## Testing

```sh
npm test
```

Both tests simulate provider responses and require no credentials.

- [Cloudflare test](cloudflare.test.js) checks generation, reference editing, duplicate request handling and quota errors.
- [fal SDK test](agent.test.js) checks response creation, a pending approval, result extraction and editing by artifact ID.

Manual testing on Windows covered live Cloudflare image generation, editing, comparison, downloads and reopening chats after refresh.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Local preview appears unexpectedly | Confirm `.env` is beside `package.json`, check the selected provider’s variables and restart the server. |
| Cloudflare returns 401 or 403 | Verify the account ID and the token’s Workers AI permissions. |
| Cloudflare returns 429 | Wait for the rate limit or daily quota to reset. Check `muse-images/` before repeating a timed-out request. |
| fal returns 403 for the AGENT preset | Check the key’s preset. Adding Grants → Create to a custom key did not resolve this issue during testing. |
| A previous image is missing | Use the same browser profile, address and provider. Check that local image files still exist. Remote media links may expire. |
