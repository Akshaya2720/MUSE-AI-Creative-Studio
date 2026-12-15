# MUSE AI Creative Studio

## Version 1
Generate images with FLUX.2 Klein 4B on Cloudflare Workers AI. Attach a local photo, select Edit to send a previous image with a new instruction, compare results, download and reopen chats. Each request uses the current prompt and optional selected image. Conversation history is local. The free path does not use fal Agent, perform autonomous planning or generate video.

## Version 2, in priority order
1. Resolve fal Agent access and verify a live generation to satisfy the original assignment.
2. Show remaining quota so users can budget their requests.
3. Add version branches so users can compare several alternate edits.
4. Add optional synced storage for returning on another device.

[Read the one-page product write-up](Muse-Writeup.pdf)

## Windows setup
Use Node 22.22 or later. Extract into a new directory. Open PowerShell in the directory containing package.json.

    npm ci
    Copy-Item .env.example .env
    notepad .env

Use a Cloudflare account on Workers Free. A paid account can incur overages. The app cannot check the account plan. Do not upgrade for this project. Workers Free has a shared daily allowance of 10,000 neurons, a unit of computation. See https://developers.cloudflare.com/workers-ai/platform/pricing/

In the dashboard go to Workers AI and create a Workers AI API token for this account. Copy the Account ID and token into the two blank variables in .env. Leave MUSE_PROVIDER=cloudflare. Do not paste secrets into the app, chat or GitHub. See https://developers.cloudflare.com/workers-ai/get-started/rest-api/

    npm start

Visit http://127.0.0.1:3000. Workers AI indicates configuration only. If you see Local preview, check .env and restart the server. No credentials means three sample illustrations only.

Try "A lavender perfume bottle on a white marble table in soft sunlight." Select Edit, enter "Change only the background to blush pink", send and select Compare. Without Edit the next prompt creates a separate image.

## Architecture and privacy
The Express server binds to loopback. Keep it local. public/app.js handles the browser UI. cloudflare.js calls the model with multipart form data and stores uploaded and generated images under muse-images/. A reference is sent to Cloudflare when the prompt is submitted. Use non-sensitive test images. The history is in this browser. Clearing history leaves image files on disk. Delete unwanted files manually. Images and .env are ignored by Git. Avoid submitting the same request repeatedly. A timeout can still consume quota. A 429 can indicate a rate or daily limit. Wait before retrying.

## Optional fal mode
Only MUSE_PROVIDER=fal with FAL_KEY enables the separate original SDK integration in server.js. This mode can cost money. There is no automatic switching. The original account returned HTTP 403 for the required AGENT permission. Leave this mode disabled for free use.

## Verification
npm test exercises both provider paths with mocked HTTP responses. Browser testing used simulated responses. Manual testing on Windows confirmed Cloudflare image generation, editing, comparison, downloads and history after refresh. This is an alternative implementation and requires GoStudio approval for use in place of the mandatory SDK.
