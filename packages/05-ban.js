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
