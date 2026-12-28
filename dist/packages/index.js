const catalog = [
{
  key: 'welcome', name: 'Welcome', group: 'Community', icon: 'hand', color: '#ffbf67',
  event: 'guildMemberAdd', permission: 'ManageGuild',
  action: 'Send welcome message',
  defaults: {"cmd":"setup-welcome","target":"welcome","message":"Welcome {user} to **{server}**! 👋\nYou are member #{count}.","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    await send(p.target,p.message)
  }
}
,
{
  key: 'goodbye', name: 'Goodbye', group: 'Community', icon: 'door-open', color: '#79c4ff',
  event: 'guildMemberRemove', permission: 'ManageGuild',
  action: 'Send goodbye message',
  defaults: {"cmd":"setup-goodbye","target":"goodbye","message":"Goodbye {username}! We’ll miss you.","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    await send(p.target,p.message)
  }
}
,
{
  key: 'auto-role', name: 'Auto Role', group: 'Community', icon: 'user-round-check', color: '#66dfba',
  event: 'guildMemberAdd', permission: 'Administrator',
  action: 'Assign role',
  defaults: {"cmd":"setup-role","target":"Member","message":"","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    await role(p.target)
  }
}
,
{
  key: 'kick', name: 'Kick', group: 'Moderation', icon: 'user-round-minus', color: '#ff9872',
  event: '', permission: 'KickMembers',
  action: 'Kick member',
  defaults: {"cmd":"kick","target":"","message":"","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    await member.kick(reason)
    await i.editReply('Done.')
  }
}
,
{
  key: 'ban', name: 'Ban', group: 'Moderation', icon: 'ban', color: '#ff7e90',
  event: '', permission: 'BanMembers',
  action: 'Ban member',
  defaults: {"cmd":"ban","target":"","message":"","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    await member.ban({reason})
    await i.editReply('Done.')
  }
}
,
{
  key: 'timeout', name: 'Timeout', group: 'Moderation', icon: 'timer', color: '#f8c870',
  event: '', permission: 'ModerateMembers',
  action: 'Timeout member',
  defaults: {"cmd":"timeout","target":"","message":"","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    await member.timeout(i.options.getInteger('minutes')*60000,reason)
    await i.editReply('Done.')
  }
}
,
{
  key: 'clear-messages', name: 'Clear Messages', group: 'Moderation', icon: 'eraser', color: '#c59bff',
  event: '', permission: 'ManageMessages',
  action: 'Delete recent messages',
  defaults: {"cmd":"clear","target":"","message":"","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    const deleted=await i.channel.bulkDelete(i.options.getInteger('amount'),true)
return i.editReply('Deleted '+deleted.size+' messages.')
  }
}
,
{
  key: 'custom-command', name: 'Custom Command', group: 'Utilities', icon: 'terminal', color: '#a99dff',
  event: '', permission: '',
  action: 'Reply to command',
  defaults: {"cmd":"hello","target":"","message":"Hey {user}!","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    return i.editReply(payload(p.message))
  }
}
,
{
  key: 'poll', name: 'Poll', group: 'Utilities', icon: 'chart-no-axes-column', color: '#79c4ff',
  event: '', permission: 'ManageMessages',
  action: 'Create vote',
  defaults: {"cmd":"poll","target":"","message":"","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    const m=await i.editReply({content:i.options.getString('question'),allowedMentions:{parse:[]}})
await m.react('👍')
return m.react('👎')
  }
}
,
{
  key: 'server-info', name: 'Server Info', group: 'Utilities', icon: 'info', color: '#66dfba',
  event: '', permission: '',
  action: 'Show server details',
  defaults: {"cmd":"server","target":"","message":"{server} has {count} members.","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    return i.editReply(payload(p.message))
  }
}

]