{
 key:'roll',name:'Dice Roll',group:'Fun',description:'Roll a random number from 1 to 6.',action:'Dice Roll',event:'',permission:'',icon:'zap',color:'#f2eb16',
 defaults:{cmd:'roll',target:'',message:'',extras:[],embed:false},
 async run({i,member}){await i.editReply('🎲 You rolled '+(1+Math.floor(Math.random()*6)))}
}
