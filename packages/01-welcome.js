{
  key: 'welcome', name: 'Welcome', group: 'Community', icon: 'hand', color: '#ffbf67',
  event: 'guildMemberAdd', permission: 'ManageGuild',
  action: 'Send welcome message',
  defaults: {"cmd":"setup-welcome","target":"welcome","message":"Welcome {user} to **{server}**! 👋\nYou are member #{count}.","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    await send(p.target,p.message)
  }
}
