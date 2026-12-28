{
  key: 'custom-command', name: 'Custom Command', group: 'Utilities', icon: 'terminal', color: '#a99dff',
  event: '', permission: '',
  action: 'Reply to command',
  defaults: {"cmd":"hello","target":"","message":"Hey {user}!","skip":true,"embed":false,"extras":[]},
  async run({i,member,reason,p,payload,send,role}) {
    return i.editReply(payload(p.message))
  }
}
