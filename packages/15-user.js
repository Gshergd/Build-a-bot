{
 key:'user',name:'User Info',group:'Utilities',description:'Display account and join dates.',action:'User Info',event:'',permission:'',icon:'zap',color:'#f2eb16',
 defaults:{cmd:'user',target:'',message:'',extras:[],embed:false},
 async run({i,member}){await i.editReply('Account created '+member.user.createdAt.toDateString()+' • Joined '+member.joinedAt.toDateString())}
}
