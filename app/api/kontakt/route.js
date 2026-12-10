import {submitContact} from '../../../lib/commerce.mjs';
export async function POST(req){
 let input;try{input=await req.json()}catch{return Response.json({error:'Ungültige Nachricht.'},{status:400})}
 try{const {ref}=await submitContact(input);return Response.json({ref},{status:201})}
 catch(e){console.error('Kontakt:',e.message);return Response.json({error:e.message?.includes('SQLITE')?'Die Nachricht konnte nicht gespeichert werden.':e.message},{status:422})}
}
