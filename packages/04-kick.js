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
