{
 key:'avatar',name:'Avatar',group:'Utilities',description:'Show your Discord profile picture.',action:'Avatar',event:'',permission:'',icon:'zap',color:'#f2eb16',
 defaults:{cmd:'avatar',target:'',message:'',extras:[],embed:false},
 async run({i,member}){await i.editReply(member.user.displayAvatarURL({size:1024}))}
}
