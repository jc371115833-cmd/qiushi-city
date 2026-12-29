// The local review build can omit the optional soundtrack. A full checkout
// still serves the original tracks, including in the portable build.
const files=import.meta.glob<string>('./*.mp3',{eager:true,query:'?url',import:'default'})
export const recording=(name:'garden'|'rush'|'summer'|'theatre')=>files['./'+name+'.mp3']
