import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const api = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('./business-type-icon.ts', import.meta.url), 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:api,FormData});
test('only PNG, JPG and WebP icons up to 2 MiB are accepted',()=>{
 for(const type of ['image/png','image/jpeg','image/webp'])assert.equal(api.validateBusinessTypeIcon({type,size:100}),null);
 for(const type of ['image/svg+xml','text/html','application/pdf',''])assert.equal(api.validateBusinessTypeIcon({type,size:100}),'iconTypeError');
 assert.equal(api.validateBusinessTypeIcon({type:'image/png',size:0}),'iconSizeError');
 assert.equal(api.validateBusinessTypeIcon({type:'image/png',size:2*1024*1024} ),null);
 assert.equal(api.validateBusinessTypeIcon({type:'image/png',size:2*1024*1024+1}),'iconSizeError');
});
test('no-file edits preserve JSON while uploads use the existing names and a file field',()=>{
 const values={en_name:'Cafe',ar_name:'مقهى',is_active:false};
 assert.deepEqual(api.businessTypePayload(values,null),values);
 const file=new File(['icon'],'cafe.png',{type:'image/png'}),body=api.businessTypePayload(values,file);
 assert(body instanceof FormData);assert.equal(body.get('is_active'),'false');assert.equal(body.get('en_name'),'Cafe');assert.equal(body.get('icon').name,'cafe.png');
});
