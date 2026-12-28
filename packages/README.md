# Adding packages

Copy 08-custom-command.js to 11-greeting.js and change key to greeting, name to Greeting, defaults.cmd to greet and defaults.message to a template. Use a unique lowercase hyphenated key. Keep async run as an object method. Run node build.cjs from the project root and refresh. Do not edit the generated dist/packages/index.js. Existing drafts retain their saved defaults.

The method is copied to the bot as packages/<key>.js. It cannot use editor globals. It receives i (slash interaction, absent on member events), member, p (configuration), payload(template), send(channel,template), role(roleNameOrId) and reason. Interactions are already deferred. Use i.editReply. The permission string refers to a discord.js PermissionFlagsBits key. Available icons are in dist/icons.js.

Use guildMemberAdd or guildMemberRemove for server events. The setup command selects a channel by default. New Discord option types, triggers or input controls require corresponding updates in dist/generator.js and dist/app.js. Only include trusted package code.
