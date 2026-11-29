import test from 'node:test';
import assert from 'node:assert/strict';
import {officialMessages,publicTopic} from '../src/lib/whatsapp/official';
import {verifyMetaSignature} from '../src/lib/whatsapp/meta';
import {createHmac} from 'node:crypto';

const now=1800000000000;
function event(id='123456', phone='654321',timestamp=now/1000,from='34600000000'){
 return {object:'whatsapp_business_account',entry:[{id,changes:[{field:'messages',value:{
  metadata:{display_phone_number:'+34 741 06 38 60',phone_number_id:phone},
  messages:[{type:'text',text:{body:'idea'},timestamp:String(timestamp),from,id:'wamid.ABC'}]
 }}]}]};
}
test('official binding, fresh Spanish inbound only',()=>{
 const parse=(e:unknown)=>officialMessages(e,'123456','654321',now).length;
 assert.equal(parse(event()),1);
 for(const e of [event('other'),event(undefined,'777777'),event(undefined,undefined,1),
  event(undefined,undefined,undefined,'33600000000'),null]) assert.equal(parse(e),0);
});
test('only approved fixed topics reach the model',()=>{
 assert.ok(publicTopic(' IDEA '));
 assert.equal(publicTopic('idea: private customer data'),null);
});
test('only matching signatures pass',()=>{
 const sig='sha256='+createHmac('sha256','test-secret').update('body').digest('hex');
 assert.equal(verifyMetaSignature('body',sig,'test-secret'),true);
 assert.equal(verifyMetaSignature('different',sig,'test-secret'),false);
});
