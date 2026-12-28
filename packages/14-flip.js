{
 key:'flip',name:'Coin Flip',group:'Fun',description:'Settle a debate with heads or tails.',action:'Coin Flip',event:'',permission:'',icon:'zap',color:'#f2eb16',
 defaults:{cmd:'flip',target:'',message:'',extras:[],embed:false},
 async run({i,member}){await i.editReply(Math.random()<.5?'Heads!':'Tails!')}
}
