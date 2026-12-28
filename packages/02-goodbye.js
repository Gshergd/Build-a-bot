{
  key: 'goodbye', name: 'Goodbye', group: 'Community', icon: 'door-open', color: '#79c4ff',
  event: 'guildMemberRemove', permission: 'ManageGuild',
  action: 'Send goodbye message',
  defaults: {"cmd":"setup-goodbye","target":"goodbye","message":"Goodbye {username}! We’ll miss you.","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    await send(p.target,p.message)
  }
}
