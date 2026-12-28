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
