import test from 'node:test'
import assert from 'node:assert/strict'
import { clearStoredDemo, mileageRecord } from '../src/lib/diagnostics.ts'
const original={id:'original',createdAt:'2026-01-01',demo:true,voltage:14.2,rpm:800,coolant:87,dtcs:[{code:'P0301',status:'active'},{code:'P0420',status:'stored'}],ecus:[{name:'ECM',address:'7E8',dtcs:2},{name:'ABS',address:'—',dtcs:0}]}
test('demo action preserves original evidence and active faults',()=>{const before=JSON.stringify(original);const result=clearStoredDemo(original);assert.equal(JSON.stringify(original),before);assert.notEqual(result.id,original.id);assert.deepEqual(result.dtcs,[original.dtcs[0]]);assert.equal(result.ecus[0].dtcs,1);assert.equal(result.ecus[1].address,'—')})
test('demo action rejects non-demo data',()=>assert.throws(()=>clearStoredDemo({...original,demo:false})))
test('mileage document records both values and never claims a vehicle write',()=>{const r=mileageRecord('150000','230000','Заказ-наряд 123 от 01.11.2026','Замена приборной панели');assert.equal(r.observed,150000);assert.equal(r.confirmed,230000);assert.equal(r.status,'documented-not-written');assert.equal(r.scope,'demo-document')})
test('mileage document rejects incomplete or invalid evidence',()=>{for(const value of ['-1','1.5','NaN','','10000000'])assert.throws(()=>mileageRecord(value,'1','Документ подтверждения','Причина расхождения'));assert.throws(()=>mileageRecord('1','2','',''))})
