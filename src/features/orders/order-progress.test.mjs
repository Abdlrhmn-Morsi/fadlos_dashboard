import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const compile = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ESNext}}).outputText;
const statusModule = {};
vm.runInNewContext(compile('../../types/order-status.ts'), {exports:statusModule});
const policy = {};
vm.runInNewContext(compile('./order-progress.ts'), {exports:policy,require:()=>statusModule});
test('order progress offers only the immediate next step',()=>{
 for(const [status,next] of [['pending','confirmed'],['confirmed','preparing'],['preparing','ready'],['out_for_delivery','delivered']]) assert.equal(policy.orderProgress(status).next,next);
});
test('a ready order cannot be dispatched until a driver is assigned',()=>{
 assert.equal(policy.orderProgress('ready').next,null);
 assert.equal(policy.orderProgress('ready',false).next,null);
 assert.equal(policy.orderProgress('ready',true).next,'out_for_delivery');
});
test('terminal and unknown statuses never offer a status update',()=>{
 for(const status of ['delivered','cancelled','returned','unknown']) {
  assert.equal(policy.orderProgress(status).next,null);
  assert.equal(policy.orderProgress(status,true).next,null);
 }
 assert.equal(policy.orderProgress('returned').stages.at(-1),'returned');
});
test('driver assignment displays at ready while preserving the existing restriction on generic status changes',()=>{
 const progress=policy.orderProgress('driver_assigned');
 assert.equal(progress.stages[progress.current],'ready');
 assert.equal(progress.next,null);
});
