import {createHmac, timingSafeEqual} from 'node:crypto';
import {serviceDb} from '@/lib/server/business-embed';
import {readLimitedMetaWebhookBody, verifyMetaSignature} from '@/lib/whatsapp/meta';
import {officialMessages, publicTopic} from '@/lib/whatsapp/official';

export const runtime = 'nodejs';
export const maxDuration = 60;
const menu = 'Soy KOWI IA, un asistente de inteligencia artificial. Escribe IDEA, NEGOCIO o APRENDIZAJE. Evita compartir datos personales. Privacidad y derechos: https://kowi.one/privacidad';
const ack = () => new Response(null,{status:200});
export function GET(request: Request) {
 const q = new URL(request.url).searchParams;
 const secret = process.env.KOWI_WA_VERIFY_TOKEN;
 const token = Buffer.from(q.get('hub.verify_token') || '');
 const challenge = q.get('hub.challenge') || '';
 if (secret && token.length === Buffer.byteLength(secret) && timingSafeEqual(token,Buffer.from(secret)) &&
     q.get('hub.mode') === 'subscribe' && /^\d{1,100}$/.test(challenge))
  return new Response(challenge,{headers:{'Cache-Control':'no-store'}});
 return new Response(null,{status:403});
}
async function generate(topic: string, key: string) {
 const res = await fetch('https://api.openai.com/v1/chat/completions',{
  method:'POST', signal:AbortSignal.timeout(6000),
  headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
  body:JSON.stringify({model:'gpt-4o-mini',store:false,max_tokens:100,messages:[
   {role:'system',content:'Responde en español en dos frases, sin enlaces, datos de contacto ni ofertas.'},
   {role:'user',content:topic}
  ]})
 });
 if (!res.ok) throw new Error('model');
 const answer = (await res.json()).choices?.[0]?.message?.content;
 if (typeof answer !== 'string' || !answer.trim() || answer.length>700 || /https?:|www\.|@/i.test(answer)) return menu;
 return 'KOWI IA · Respuesta generada por IA. '+answer;
}
export async function POST(request: Request) {
 if (process.env.KOWI_WA_ENABLED !== 'true') return new Response(null,{status:503});
 if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null,{status:415});
 const body = await readLimitedMetaWebhookBody(request.body);
 if (body.tooLarge) return new Response(null,{status:413});
 if (!verifyMetaSignature(body.raw,request.headers.get('x-hub-signature-256'),process.env.KOWI_WA_APP_SECRET || ''))
  return new Response(null,{status:401});
 let payload: unknown;
 try { payload=JSON.parse(body.raw); } catch { return new Response(null,{status:400}); }
 const {KOWI_WA_PHONE_ID:phone,KOWI_WA_WABA_ID:waba,KOWI_WA_HASH_KEY:hashKey,KOWI_WA_TOKEN:token,
  KOWI_WA_OPENAI_KEY:key,KOWI_WA_GRAPH_VERSION:version} = process.env;
 if (!phone || !/^\d+$/.test(phone) || !waba || !hashKey || hashKey.length<32 || !key ||
     !token || !version || !/^v\d{1,3}\.0$/.test(version)) return new Response(null,{status:503});
 const production = process.env.VERCEL_ENV === 'production';
 const project = production ? 'guxolvqbhfbztvnyopbs' : 'zjjpkbnogbpgdmbayshg';
 if (process.env.NEXT_PUBLIC_SUPABASE_URL !== 'https://'+project+'.supabase.co') return new Response(null,{status:503});
 const publicAccess = production && process.env.KOWI_WA_PUBLIC === 'true';
 const testers = new Set((process.env.KOWI_WA_TESTERS || '').split(',').map(value=>value.trim()));
 const db = serviceDb();
 const hash = (value:string) => createHmac('sha256',hashKey).update(value).digest('hex');
 const deadline = Date.now()+40000;
 for (const msg of officialMessages(payload,waba,phone)) {
  if (!publicAccess && !testers.has(msg.from)) continue;
  if (Date.now()>deadline) return new Response(null,{status:503});
  const {data,error}=await db.rpc('kowi_wa_reserve',{p_message:hash('message:'+msg.id),p_sender:hash('sender:'+msg.from)});
  if (error) return new Response(null,{status:503});
  if (data !== 'reserved') {
   if (data==='burst' || data==='budget') console.error('kowi_wa_guardian_stop',data);
   continue;
  }
  try {
   const topic = publicTopic(msg.text);
   const reply = topic ? await generate(topic,key) : menu;
   const sent = await fetch('https://graph.facebook.com/'+version+'/'+phone+'/messages',{
    method:'POST',signal:AbortSignal.timeout(7000),
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({messaging_product:'whatsapp',to:msg.from,type:'text',text:{body:reply,preview_url:false}})
   });
   if (!sent.ok || !(await sent.json()).messages?.[0]?.id) throw new Error('provider');
  } catch { console.error('kowi_wa_guardian_provider_uncertain'); }
 }
 return ack();
}
