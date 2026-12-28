{
  key: 'auto-role', name: 'Auto Role', group: 'Community', icon: 'user-round-check', color: '#66dfba',
  event: 'guildMemberAdd', permission: 'Administrator',
  action: 'Assign role',
  defaults: {"cmd":"setup-role","target":"Member","message":"","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    await role(p.target)
  }
}
