import {createHmac,timingSafeEqual} from 'node:crypto';

export type MetaMessage = {id:string;from:string;phoneNumberId:string;text:string};
type R=Record<string,unknown>;
const rec=(v:unknown):R|null=>v!==null&&typeof v==='object'&&!Array.isArray(v)?v as R:null;
const arr=(v:unknown):unknown[]=>Array.isArray(v)?v:[];

export function verifyMetaSignature(raw:string,header:string|null,secret:string):boolean{
 if(!secret||!header||!/^sha256=[\da-f]{64}$/i.test(header))return false;
 const expected=createHmac('sha256',secret).update(raw,'utf8').digest();
 return timingSafeEqual(expected,Buffer.from(header.slice(7),'hex'));
}
export function parseMetaMessages(payload:unknown):MetaMessage[]{
 const root=rec(payload);if(root?.object!=='whatsapp_business_account')return [];
 const messages:MetaMessage[]=[];
 for(const entry of arr(root.entry)){
  for(const change of arr(rec(entry)?.changes)){
   const value=rec(rec(change)?.value),metadata=rec(value?.metadata);
   const phoneNumberId=metadata?.phone_number_id;
   if(typeof phoneNumberId!=='string'||!/^\d{6,30}$/.test(phoneNumberId))continue;
   for(const input of arr(value?.messages)){
    const row=rec(input),body=rec(row?.text)?.body;
    if(row?.type!=='text'||typeof row?.from!=='string'||!/^\d{6,16}$/.test(row.from)||
       typeof row?.id!=='string'||row.id.length>200||!/^wamid\.[A-Za-z0-9._~:/+=-]+$/.test(row.id)||
       typeof body!=='string'||body.trim().length<1||body.length>2000)continue;
    messages.push({id:row.id,from:row.from,phoneNumberId,text:body.trim()});
    if(messages.length>=20)return messages;
   }
  }
 }
 return messages;
}
// Test recipients are explicitly registered in the Meta sandbox and
// separately allowlisted on our server. No arbitrary third-party replies.
export function isAllowedMetaTestRecipient(phone:string,allowlist:string|undefined):boolean{
 if(!/^\d{6,16}$/.test(phone)||!allowlist)return false;
 const allowed=allowlist.split(',').map(value=>value.trim()).filter(value=>/^\d{6,16}$/.test(value));
 return allowed.includes(phone);
}

// Fail closed BEFORE reserving an outbox row. An unauthorized recipient or
// invalid/expired timestamp must not consume the single allowed send attempt.
export function metaPilotReplyEligibility(
 sender:string,allowlist:string|undefined,receivedAt:string,expiresAt:string,now=Date.now(),
):'ok'|'recipient_not_allowed'|'window_expired'{
 if(!isAllowedMetaTestRecipient(sender,allowlist))return 'recipient_not_allowed';
 const received=Date.parse(receivedAt),expires=Date.parse(expiresAt);
 if(!Number.isFinite(received)||!Number.isFinite(expires)||expires<=now||expires<=received||
    received>now+60000||now-received>23*3600000)return 'window_expired';
 return 'ok';
}

// Bound the request stream BEFORE reading it into memory. The Content-Length
// header cannot be trusted and may be absent on chunked webhook requests.
export async function readLimitedMetaWebhookBody(
 stream:ReadableStream<Uint8Array>|null,maxBytes=262144,
):Promise<{raw:string;tooLarge:boolean}>{
 if(!stream)return {raw:'',tooLarge:false};
 const reader=stream.getReader();
 const chunks:Uint8Array[]=[];
 let size=0;
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   if(value.byteLength>maxBytes-size){
    await reader.cancel().catch(()=>{});
    return {raw:'',tooLarge:true};
   }
   if(value.byteLength){chunks.push(value);size+=value.byteLength;}
  }
  return {raw:Buffer.concat(chunks.map(chunk=>Buffer.from(chunk)),size).toString('utf8'),tooLarge:false};
 }finally{reader.releaseLock();}
}

