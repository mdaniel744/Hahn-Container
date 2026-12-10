import {submit,resolveLines} from '../../../lib/commerce.mjs';
import {amounts} from '../../../lib/shared.mjs';
export async function POST(req){
 try{
 const request=await req.json();
 if(request.kind==='preview'){const lines=await resolveLines(request.lines);return Response.json({lines,totals:amounts(lines)})}
 const result=await submit(request);return Response.json(result,{status:201});
 }catch(e){console.error('Vorgang:',e.message);return Response.json({error:e.message?.includes('SQLITE')?'Der Vorgang konnte nicht gespeichert werden.':e.message||'Ungültige Eingabe.'},{status:422})}
}
