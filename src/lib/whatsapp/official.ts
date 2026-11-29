import {parseMetaMessages} from './meta';

type Change = { field?: string; value?: {
 metadata?: {display_phone_number?: string}; messages?: {timestamp?: string}[];
}};
export function officialMessages(payload: unknown, waba: string, phone: string, now = Date.now()) {
 const data = payload as {object?: string; entry?: {id?: string; changes?: Change[]}[]} | null;
 const accepted = [];
 if (data?.object !== 'whatsapp_business_account' || !Array.isArray(data.entry)) return [];
 for (const entry of data.entry) {
  if (entry?.id !== waba || !Array.isArray(entry.changes)) continue;
  for (const change of entry.changes) {
   const value = change?.value;
   const display = value?.metadata?.display_phone_number;
   if (change?.field !== 'messages' || typeof display !== 'string' ||
       display.replace(/[^0-9]/g,'') !== '34741063860' || !Array.isArray(value?.messages)) continue;
   for (const item of value.messages) {
    const age = now - Number(item?.timestamp) * 1000;
    if (!Number.isFinite(age) || age < 0 || age >= 23 * 3600000) continue;
    const [msg] = parseMetaMessages({object:data.object, entry:[{changes:[{value:{...value,messages:[item]}}]}]});
    if (msg && msg.phoneNumberId === phone && /^34[6789]\d{8}$/.test(msg.from)) accepted.push(msg);
   }
  }
 }
 return accepted;
}

// Only these fixed topics can cross the OpenAI boundary.
export function publicTopic(input: string) {
 switch (input.trim().toLowerCase()) {
  case 'idea': return 'Propón un primer paso sencillo para definir una idea de proyecto.';
  case 'negocio': return 'Propón un ejercicio breve para identificar al primer cliente de un negocio.';
  case 'aprendizaje': return 'Sugiere un ejercicio inicial para aprender a usar IA con datos ficticios.';
  default: return null;
 }
}
