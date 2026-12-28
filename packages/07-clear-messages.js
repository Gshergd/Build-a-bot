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
