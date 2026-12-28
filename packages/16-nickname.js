{
 key:'nickname',name:'Nickname',group:'Community',description:'Reset your server nickname.',action:'Nickname',event:'',permission:'',icon:'zap',color:'#f2eb16',
 defaults:{cmd:'nickname',target:'',message:'',extras:[],embed:false},
 async run({i,member}){await member.setNickname(null); await i.editReply('Nickname reset.')}
}
