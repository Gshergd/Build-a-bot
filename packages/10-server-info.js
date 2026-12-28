{
  key: 'server-info', name: 'Server Info', group: 'Utilities', icon: 'info', color: '#66dfba',
  event: '', permission: '',
  action: 'Show server details',
  defaults: {"cmd":"server","target":"","message":"{server} has {count} members.","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    return i.editReply(payload(p.message))
  }
}
