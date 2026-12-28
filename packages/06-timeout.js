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
