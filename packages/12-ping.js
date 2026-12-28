{
 key:'ping',name:'Ping',group:'Utilities',description:'Check the bot’s connection latency.',action:'Ping',event:'',permission:'',icon:'zap',color:'#f2eb16',
 defaults:{cmd:'ping',target:'',message:'',extras:[],embed:false},
 async run({i,member}){await i.editReply('Pong! '+(Date.now()-i.createdTimestamp)+' ms')}
}
