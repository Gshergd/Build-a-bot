# The Secretary

Visual Discord bot project generator. Open dist/index.html locally for editing and ZIP export, or run Node 24 with `node server.cjs` and open http://127.0.0.1:5178/ for a local origin. No npm install is needed for the editor. Use a current Chrome, Firefox or Edge browser.

## Publish the editor

Keep the source on GitHub. For Cloudflare Pages, connect your repository, set the build command to `node build.cjs` and output directory to `dist`. Alternatively upload the contents of dist as a static site. Render Static Sites can use the same build command and publish directory. Use HTTPS. Serve on a dedicated origin without third-party scripts. No bot process runs on this host.

For Discord sign-in, create an application at https://discord.com/developers/applications and register the exact deployed page URL under OAuth2 redirects, including trailing slash. Edit dist/config.js to set DISCORD_CLIENT_ID to its **public application ID** and redeploy. Never put an application secret or bot token in the site source. The sign-in uses identify and authorization code with PKCE. It shows a session username only. Click the username to sign out. Projects are browser-local and shared by users of that browser profile, with no account sync or access control. Use separate browser profiles on shared machines.

## Use

- Orbit Bot is a starter draft. Open the project picker to create a blank bot. The optional token is held in memory for ZIP export. Reloading, signing in or switching bots clears it. The safest option is to set it yourself after extraction.
- Click a package to add or select it. Each bot supports one instance per package. Select a trigger to change a slash command, a condition to include bots, or an action to edit settings. The gear removes a package. Member events support additional channel messages, DMs and, on join, roles. Actions run sequentially and stop on failure. Test flow is a local simulation without Discord permission checks.
- Use exact channel or role names without # or @, preferably numeric IDs. Setup commands override the primary destination per server. Never auto-assign privileged roles. Use the Code tab to inspect files.
- Export ZIP includes a private .env only if provided. Never share this ZIP if it contains credentials. Treat drafts as local working copies. Export before clearing browser data. There is no ZIP import.
- Git export supports GitHub.com and GitLab.com. Use an initialized, dedicated repo with a README and a writable branch. Use short-lived GitHub fine-grained tokens limited to the repo with Contents read/write, or GitLab project tokens with api scope. The browser calls the provider directly. Commit creates or updates secretary-bot/ without deleting older files. Removed packages are excluded from flows.json and no longer loaded. Git credentials stay in memory until disconnect, bot switch or reload. Do not type secrets in message templates, which are ordinary committed text.
- Use a dedicated Discord bot application for each generated bot. Startup replaces global app commands. Follow the exported README.md for intents and permissions. Extract, create .env from .env.example if needed and run npm install then npm start on Node 24 in the bot folder. The machine must remain online. Server overrides live in settings.json. Keep that file on persistent storage.

## Source

The packages/ directory contains the editable modules. Run node build.cjs after changes. The dist/ folder includes the deployable site and vendor licenses. dist/generator.js contains the Discord runtime and file generator. dist/app.js renders the interface and handles export, OAuth and Git.
