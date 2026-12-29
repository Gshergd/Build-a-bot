# Studio actions and lookouts

Studio includes 55 actions, 61 configurable Discord events and four automatic lookout types.

## Slash commands and subcommands

Enter `welcome setup` and `welcome test` as two command names. They register under one Discord slash command. Each path has its own Home, fields and permissions. A standalone command called `welcome` would conflict with this group. Rename that command first. Discord permissions on separate subcommands are checked when invoked.

On setup, use two **Get field** actions. Store a Channel as **Welcome channel** and a String as **Greeting**, both Global. Restrict setup to administrators or Manage Server. On test, use **Say** with `{user}, {Greeting}` and leave Ephemeral reply unchecked. Use a member join lookout and **Send message** targeting `{Welcome channel}` for the actual join event.

Command and field names allow 1–32 characters per part. Each description allows 100. An empty description uses the command name or the field's output variable. Each command or subcommand allows 25 enabled options. Each String field accepts 25 distinct choices. Both the name and value of a choice count towards the 8,000-character total across a command and its children.

## Automatic lookouts

In a subfunction, open **Get lookout**. The following triggers work without **Set lookout**. For a listener with no slash command, check **Events only** on the parent and leave the parent Home empty.

- **Direct bot mention** ignores replies and bot messages. Add **Random choice** with five strings separated by `|`, store the result locally and use **Send message** in `{channel}`. In Preview send `@bot`, then try **Send as reply**.
- **Incoming message** listens for human messages and checks the parent permissions. Compare `{message}` to a text command before running actions. This needs Message Content Intent.
- **Panel interaction** receives `{customId}`, `{selection}`, `{messageId}`, `{panelOwnerId}` and the clicking user's details. Choose this subfunction in the sending action.
- **Scheduled task** receives `{taskKey}` and the variables captured by **Schedule task**.

## Interactive panels and data

**Send components V2** and **Send embed** accept up to five buttons on one row. Use **Reply instead** to attach the panel to the interaction response. Select a subfunction bound to **Panel interaction**, set **Only opener**, and customize the private rejection. Expiry is measured in seconds. Zero leaves controls active. In Preview, switch **Test as** to check another member's access.

**Update record** reads, writes or adds a number to a server-specific key. For a simple inventory choose collection `inventory`, key `{userId}:{customId}`, mode **Add** and value `1`. Store the new quantity locally. Use **Send message** with **Reply instead** to confirm the selection privately. Currency and prices require additional logic.

**Ask for input** waits up to 60 seconds for the same user in the same channel. List one value per line to map numbered answers to stored values. Role mention mode accepts a role or `skip`. The remove option attempts to delete the answer. In Preview the answer goes in the chat composer.

## Recurring server updates

1. Restrict the command to Manage Channels. Use **Get field** for an optional prefix, metric and role. **Server statistic** lists the available metric keys. Use a placeholder to choose a metric at runtime.
2. For an optional expiry check, configure **Check expiry** with the database, collection and date field. It looks up the current guild ID as a string and follows true or false according to the date. Use a host-side `MONGO_URL`. Preview has an **Active expiry date** switch and never contacts MongoDB.
3. For interactive configuration, bind an embed with buttons to **Panel interaction**. Compare `{customId}` to each button ID. Use **Ask for input** and **Update record** to save answers keyed by message ID and field. Read them back on submit.
4. Use **Create voice channel** and save its output as **Destination**. Add **Schedule task** with key `{Destination}`, interval `60` and capture list `Destination, Prefix, Metric, Filter`. Use your actual variable names. Each key has an independent schedule.
5. In its **Scheduled task** subfunction, run **Server statistic** with metric `{Metric}`, role filter `{Filter}` and local output **Total**. Use **Rename channel** on `{Destination}` with `{Prefix}: {Total}`. Unchanged names skip Discord edits. **Run tasks** requests an early refresh. **Cancel task** stops one key. **Delete channel** is a separate action that permanently removes its target.
6. Use one worker and persistent storage. Tasks use `globals.json` by default. Setting both `TASK_DATABASE` and `MONGO_URL` uses a dedicated MongoDB collection named `studio_tasks` for schedule recovery. This does not import existing Python bot documents. Other variables and panel bindings still use the local file. Preview can advance the scheduler by 60 seconds.

Server statistics require the Server Members and Presence intents. Bans require the bot's Ban Members permission. Discord rate limits can delay updates. Use a dedicated test guild before deployment.

## Start with /slap

1. Create **slap**. In Home add **Get field**, choose **User**, and name the Discord option **target**. Make it required.

2. Select **Store in → New variable** and create a local User variable named **Target**. Click the {Target} chip to copy it.

3. Right-click Home and add **on command given** under User defined variables. Connect it to a new state.

4. In the second state add **Say** and enter `{Target} got slapped by {user}!`. The first mention resolves to the selected member. The second resolves to whoever ran the command. Disable Admin only to allow ordinary members. Enable Ephemeral reply for a private result.

5. Open Preview and choose a member. The Slap example in the sidebar creates this graph already connected.

## Configure destinations in Discord

Use a Channel, User or Role field to collect a Discord selection at run time. Target menus can add a matching field to Home. Store it locally for one command or globally for future commands on that server. Global storage is per server and persists in globals.json. Local variables do not survive between events. Store channel, role and user values as Discord mentions. Plain String fields insert text, numbers and booleans insert their string representations.

The Welcome example asks for a text channel, confirms it, and enables a member join lookout. Its subfunction runs Get lookout → finished → Send embed. New actions require explicit bindings. Built-in trigger variables, literal text and configured examples are separate from these empty slots.

## Permissions and replies

Admin only takes precedence. Otherwise select the permissions the caller must have, or leave all unchecked for everyone. Both registration and invocation check permissions. The bot still needs its own Discord permissions and appropriate role hierarchy. Shared settings and lookouts require Manage Server (ManageGuild) or administrator. Actions that moderate members or change roles and channels have additional checks at export. Lookouts run under bot authority once enabled. A setup command’s access rule does not restrict who can generate an event or click a button. Avoid granting powerful roles or executing privileged actions on public interactions.

Ephemeral applies to interaction replies. For a private embed or component, enable Reply instead and Ephemeral reply. Sending straight to a channel is a separate post. The first reply completes the deferred command. Without a reply the bot confirms completion with Done.

## Components V2

1. Add Send components V2. Choose a channel or enable Reply instead. Write one button per line, for example `Continue | continue | Primary`. Supported styles are Primary, Secondary, Success and Danger.

2. Optionally add a menu ID and lines like `Blue | blue` and `Green | green`. A container supports up to five buttons and one string select in this editor.

3. Add Set lookout with a unique name, choose Components → Button clicked or Menu selection and set Component ID to the matching ID. A blank ID matches all events of that type.

4. Add a subfunction with Get lookout, select that name, and link finished to a Send message state. Choose the event channel. Test `{user} chose {selection}` for a menu or `{user} clicked {customId}` for a button. Use unique IDs across the server.

## Actions

### Inputs and lookouts

| Action | Purpose | Availability |
|---|---|---|
| Get field | Read a slash command option into a variable. | Original |
| Set lookout | Start listening for a Discord event on this server. | Original |
| Get lookout | Run this function when its named lookout fires. | Original |
| Disable lookout | Stop a named lookout on this server. | Original |

### Messages and components

| Action | Purpose | Availability |
|---|---|---|
| Say | Reply to the current slash command. | Original |
| Send message | Post text in a selected channel. | Original |
| Send embed | Send a formatted card with text, color and images. | Original |
| Send components V2 | Build a Discord container with text, buttons and a select menu. | New |
| Direct message | Send a private message to a member. | Original |
| Edit message | Change text on a message authored by the bot. | New |
| Delete message | Delete a message by its saved ID. | New |
| Pin message | Pin a message in its channel. | New |
| Unpin message | Remove a channel pin. | New |
| React to message | Add a reaction to an existing message. | New |
| Typing indicator | Display a short typing indicator. | New |

### Channels and voice

| Action | Purpose | Availability |
|---|---|---|
| Create channel | Create a text channel and store its mention. | Original |
| Rename channel | Change the selected channel name. | Original |
| Set topic | Update the channel topic. | Original |
| Slowmode | Set the delay between messages in seconds. | Original |
| Create thread | Start a public thread from a message. | New |
| Create voice channel | Create a voice channel and store its mention. | New |
| Move member | Move a connected member to a voice channel. | New |
| Disconnect member | Disconnect a member from voice. | New |
| Server mute | Mute or unmute a member on the server. | New |
| Server deafen | Deafen or undeafen a member on the server. | New |

### Roles and members

| Action | Purpose | Availability |
|---|---|---|
| Add role | Give a member an editable role. | Original |
| Remove role | Remove an editable role from a member. | Original |
| Create role | Create a role and store its mention. | Original |
| Rename role | Rename an editable server role. | New |
| Set role color | Change a role’s display color. | New |
| Set nickname | Change the member’s server nickname. | Original |
| Reset nickname | Restore the member’s regular name. | New |
| Timeout | Temporarily restrict a member from participating. | Original |
| Remove timeout | End a member timeout. | New |

### Variables and logic

| Action | Purpose | Availability |
|---|---|---|
| Set variable | Store a value for later actions. | Original |
| Increment | Add a number to the selected variable. | Original |
| Calculate | Calculate a numeric result and save it. | New |
| Format text | Transform text and save the result. | New |
| Random number | Store a random integer from 1 to the maximum. | Original |
| Random choice | Pick a random item from a pipe-separated list. | New |
| Compare | Compare two values and follow a true or false transition. | Original |
| Has role | Check whether a member has the specified role. | Original |
| Has permission | Branch on a Discord permission. | New |
| In voice | Check whether the member is connected to voice. | New |
| Is set | Test that a placeholder resolved to a nonempty value. | New |
| Wait | Pause execution for up to 300 seconds. | Original |
| Stop | End this execution immediately. | New |

## Lookouts

Set lookout enables an event for the current server. Get lookout begins a subfunction and exposes event data for optional variable bindings. Give lookouts distinct names. Disable lookout stops a saved listener. Some events have no acting user. Deleted messages depend on the cache and invite attribution is approximate.

### Members

| Event | Studio key | Availability |
|---|---|---|
| Member joins | guildMemberAdd | Original |
| Member leaves | guildMemberRemove | Original |
| Member updated | guildMemberUpdate | Original |
| Nickname changed | memberNickname | New |
| Role assigned | memberRoleAdd | New |
| Role removed | memberRoleRemove | New |
| Member banned | guildBanAdd | Original |
| Member unbanned | guildBanRemove | Original |

### Channels

| Event | Studio key | Availability |
|---|---|---|
| Channel created | channelCreate | Original |
| Channel edited | channelUpdate | New |
| Channel deleted | channelDelete | Original |
| Pins updated | channelPinsUpdate | New |

### Voice

| Event | Studio key | Availability |
|---|---|---|
| Voice channel created | voiceChannelCreate | New |
| Voice channel edited | voiceChannelUpdate | New |
| Voice channel deleted | voiceChannelDelete | New |
| Voice joined | voiceJoin | New |
| Voice left | voiceLeave | New |
| Voice channel switched | voiceMove | New |
| Muted | voiceMute | New |
| Unmuted | voiceUnmute | New |
| Deafened | voiceDeafen | New |
| Undeafened | voiceUndeafen | New |
| Stream started | voiceStreamStart | New |
| Stream ended | voiceStreamEnd | New |
| Camera enabled | voiceVideoStart | New |
| Camera disabled | voiceVideoEnd | New |
| Any voice change | voiceStateUpdate | Original |

### Messages

| Event | Studio key | Availability |
|---|---|---|
| Message sent | messageCreate | Original |
| Message edited | messageUpdate | New |
| Message deleted | messageDelete | Original |
| Messages bulk deleted | messageDeleteBulk | New |
| Reaction added | messageReactionAdd | Original |
| Reaction removed | messageReactionRemove | Original |
| Reactions cleared | messageReactionRemoveAll | New |
| Emoji reactions cleared | messageReactionRemoveEmoji | New |

### Roles

| Event | Studio key | Availability |
|---|---|---|
| Role created | roleCreate | Original |
| Role edited | roleUpdate | New |
| Role deleted | roleDelete | Original |

### Threads

| Event | Studio key | Availability |
|---|---|---|
| Thread created | threadCreate | Original |
| Thread edited | threadUpdate | New |
| Thread deleted | threadDelete | Original |
| Thread members changed | threadMembersUpdate | New |

### Components

| Event | Studio key | Availability |
|---|---|---|
| Button clicked | buttonClick | New |
| Menu selection | menuSelect | New |

### Server

| Event | Studio key | Availability |
|---|---|---|
| Server edited | guildUpdate | New |
| Invite created | inviteCreate | Original |
| Invite deleted | inviteDelete | Original |
| Emoji created | emojiCreate | New |
| Emoji edited | emojiUpdate | New |
| Emoji deleted | emojiDelete | New |
| Sticker created | stickerCreate | New |
| Sticker edited | stickerUpdate | New |
| Sticker deleted | stickerDelete | New |

### Events

| Event | Studio key | Availability |
|---|---|---|
| Scheduled event created | guildScheduledEventCreate | New |
| Scheduled event edited | guildScheduledEventUpdate | New |
| Scheduled event deleted | guildScheduledEventDelete | New |
| Event subscriber added | guildScheduledEventUserAdd | New |
| Event subscriber removed | guildScheduledEventUserRemove | New |
| Stage started | stageInstanceCreate | New |
| Stage edited | stageInstanceUpdate | New |
| Stage ended | stageInstanceDelete | New |

## Practical limits

Preview uses simulated events, sample permissions and in-memory state. Verify real permissions, caching, intents, API limits, event timing and bot hierarchy on a test server. Enable Server Members Intent for member and member-role events, and Message Content Intent for message content. The editor supports 25 command options, 100 slash commands and 100 state visits per execution. Components V2 here covers text, separators, buttons and a string select. It does not implement every Discord component.

## Recommended next additions

1. Modal forms, autocomplete and user, channel and role select components for tickets and setup wizards.
2. Cooldowns and atomic multi-record transactions.
3. Calendar scheduling and one-time delayed jobs.
4. Shared callable functions, return values, error branches and a live state trace for debugging.
5. Role-specific access rules for individual buttons.
6. Forum posts, voice occupancy filters, granular channel overwrites, polls and audit-log attribution where Discord exposes it.

## API references

[Discord application commands](https://docs.discord.com/developers/interactions/application-commands) · [Discord components](https://docs.discord.com/developers/components/reference) · [Gateway events](https://docs.discord.com/developers/events/gateway-events)
