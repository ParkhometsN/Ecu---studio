import test from 'node:test';
import assert from 'node:assert/strict';
import { clearDemoHistory } from '../src/lib/storage.ts';

function storage(failSecond=false) {
  const data=new Map([
    ['ecu-studio.scans.v1',JSON.stringify([{id:'demo',demo:true},{id:'real',demo:false},{id:'unknown'}])],
    ['ecu-studio.events.v1',JSON.stringify([{id:'demo-event',source:'demo'},{id:'local-event',source:'local'}])],
    ['ecu-studio.mileage-documents.v1','[{"id":"evidence"}]'],
    ['ecu-studio.profile.TEST','{"name":"Vehicle"}'],
  ]);
  let failed=false;
  return {data,getItem:key=>data.get(key)??null,removeItem:key=>data.delete(key),setItem:(key,value)=>{if(failSecond&&!failed&&key==='ecu-studio.events.v1'){failed=true;throw new Error('quota');}data.set(key,value);}};
}
test('demo cleanup preserves real/unknown scans, local events, documents and VIN profiles',()=>{
  globalThis.localStorage=storage();
  clearDemoHistory();
  assert.deepEqual(JSON.parse(localStorage.getItem('ecu-studio.scans.v1')).map(s=>s.id),['real','unknown']);
  assert.deepEqual(JSON.parse(localStorage.getItem('ecu-studio.events.v1')).map(s=>s.id),['local-event']);
  assert.equal(localStorage.getItem('ecu-studio.mileage-documents.v1'),'[{"id":"evidence"}]');
  assert.equal(localStorage.getItem('ecu-studio.profile.TEST'),'{"name":"Vehicle"}');
});
test('failed cleanup restores original data',()=>{
  globalThis.localStorage=storage(true);const before=[...localStorage.data];
  assert.throws(clearDemoHistory,/quota/);assert.deepEqual([...localStorage.data],before);
});
