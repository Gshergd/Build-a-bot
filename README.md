# The Secretary, Hi

Visual Discord bot project generator. Open dist/index.html locally for editing and ZIP export, or run Node 24 with `node server.cjs` and open http://127.0.0.1:5178/ for a local origin. No npm install is needed for the editor. Use a current Chrome, Firefox or Edge browser.

## Publish the editor

Keep the source on GitHub. For Cloudflare Pages, connect your repository, set the build command to `node build.cjs` and output directory to `dist`. Alternatively upload the contents of dist as a static site. Render Static Sites can use the same build command and publish directory. Use HTTPS. Serve on a dedicated origin without third-party scripts. No bot process runs on this host.

For Discord sign-in, create an application at https://discord.com/developers/applications and register the exact deployed page URL under OAuth2 redirects, including trailing slash. Edit dist/config.js to set DISCORD_CLIENT_ID to its **public application ID** and redeploy. Never put an application secret or bot token in the site source. The sign-in uses identify and authorization code with PKCE. It shows a session username only. Click the username to sign out. Projects are browser-local and shared by users of that browser profile, with no account sync or access control. Use separate browser profiles on shared machines.

## Use

- Orbit Bot is a starter draft. Open the project picker to create a blank bot. The optional token is held in memory for ZIP export. Reloading, signing in or switching bots clears it. The safest option is to set it yourself after extraction.
- Use the toggle to enable or disable each package. Configure edits the package and saves it when enabled. Custom Command supports multiple commands. Use Compact view for an overview, Commands for names and permissions, and Source code for the generated files.
- Use exact channel or role names without # or @, preferably numeric IDs. Setup commands override the primary destination per server. Never auto-assign privileged roles. Use the Source code tab to inspect files.
- Export ZIP includes a private .env only if provided. Never share this ZIP if it contains credentials. Treat drafts as local working copies. Export before clearing browser data. There is no ZIP import.
- Git export supports GitHub.com and GitLab.com. Use an initialized, dedicated repo with a README and a writable branch. Use short-lived GitHub fine-grained tokens limited to the repo with Contents read/write, or GitLab project tokens with api scope. The browser calls the provider directly. Commits named `V. <bot name>` write directly to the repository root. Studio exports only the commands in its command tree. The Packages page and legacy mode also export enabled packages. Older files are not deleted. Git credentials stay in memory until disconnect, bot switch or reload. Do not type secrets in message templates, which are ordinary committed text.
- Use a dedicated Discord bot application for each generated bot. Startup replaces global app commands. Follow the exported README.md for intents and permissions. Extract, create .env from .env.example if needed and run npm install then npm start on Node 24 in the bot folder. The machine must remain online. Server overrides live in settings.json. Keep that file on persistent storage.

## Source

The packages/ directory contains the editable modules. Run node build.cjs after changes. The dist/ folder includes the deployable site and vendor licenses. dist/generator.js contains the Discord runtime and file generator. dist/app.js renders the interface and handles export, OAuth and Git.


## GitHub App setup for Studio

The site owner does this once. Users can then authorize through GitHub without pasting a token.

1. [Register a GitHub App](https://github.com/settings/apps/new) with a unique name. Set the homepage to `https://buildabot.thesecretary.xyz/` and the **Callback URL** to `https://buildabot.thesecretary.xyz/api/github/callback`.
2. Leave the setup URL blank, disable webhooks, and keep user token expiration enabled. Allow installation on any account for a public builder. Grant **Repository permissions → Contents → Read and write** and the required read-only metadata. No private key is required.
3. Generate a client secret. In Cloudflare Pages → Build-a-bot → Settings → Variables and Secrets, add production values for `GH_CLIENT_ID` (client ID, not app ID), `GH_APP_SLUG` (the part after github.com/apps/), and `GH_CLIENT_SECRET` (encrypted secret). Keep the existing DB binding. Redeploy after saving. Never put the secret in Git or dist.
4. In Studio, select GitHub → Connect GitHub. Authorize, then choose repositories on GitHub, install on selected repositories, return and click Refresh. Use a repository with an initial commit. Pick a branch and review the destination before committing. Studio replaces matching files at the repository root, including `README.md` and `package.json`, and excludes `.env`. A protected branch may require a separate writable branch.

Studio stores the user token in the server-side D1 github_sessions table for the signed-in session. Access expires within eight hours. Expired rows are removed on a subsequent GitHub authorization. Disconnect or sign out to delete the current session's token. Manage installation permissions or revoke authorization separately on GitHub. The picker lists up to 100 installations, 1,000 repositories per installation and 100 branches per repository, subject to Cloudflare request limits. Advanced manual access and ZIP export remain available without an app.
