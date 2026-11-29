import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

test('guardian reserves once and enforces sender, global, burst and budget limits',async()=>{
 const db=new PGlite();
 try {
  await db.exec('create role anon; create role authenticated; create role service_role;');
  const sql=readFileSync('supabase/migrations/20261129035749_whatsapp_guardian.sql','utf8');
  await db.exec(sql.split('create extension if not exists pg_cron')[0]);
  const reserve=async(id:number,sender:number)=>{
   const r=await db.query<{v:string}>('select public.kowi_wa_reserve($1,$2) v',
    [id,sender].map(n=>n.toString(16).padStart(64,'0')));
   return r.rows[0].v;
  };
  assert.equal(await reserve(1,1),'disabled');
  await db.exec('update kowi_wa_guardian.policy set enabled=true,remaining_microeur=100,per_reply_microeur=1');
  for(let i=1;i<=20;i++) assert.equal(await reserve(i,1),'reserved');
  assert.equal(await reserve(1,1),'duplicate');
  assert.equal(await reserve(21,1),'sender_limit');
  for(let i=21;i<=40;i++) assert.equal(await reserve(i,2),'reserved');
  assert.equal(await reserve(41,3),'burst');
  assert.equal(await reserve(41,3),'disabled');
  await db.exec('update kowi_wa_guardian.policy set enabled=true,remaining_microeur=0');
  assert.equal(await reserve(41,3),'budget');
  await db.exec("update kowi_wa_guardian.policy set enabled=true; insert into kowi_wa_guardian.reservations select lpad(to_hex(i),64,'0'),'seed',now() from generate_series(41,500) i;");
  assert.equal(await reserve(501,3),'global_limit');
  await db.exec('set role authenticated');
  await assert.rejects(()=>reserve(501,3),/permission denied/);
  await db.exec('reset role; set role anon');
  await assert.rejects(()=>db.query('select * from kowi_wa_guardian.reservations'),/permission denied/);
 } finally {await db.close();}
});
