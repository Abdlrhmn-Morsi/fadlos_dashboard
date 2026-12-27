import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

const utility={};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../checkout-link.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:utility,URLSearchParams,URL});
function render(portal,search){
 const harness=componentHarness(new URL('./CheckoutLinkPage.tsx',import.meta.url),{
  'react-router-dom':{Link:'a',Navigate:'Navigate',useLocation:()=>({search})},
  'react-i18next':{useTranslation:()=>({t:key=>key})},
  '../../../portal':{getPortal:()=>portal},'../checkout-link':utility,
 });
 let tree=harness.render();
 if(typeof tree.type==='function') tree=tree.type();
 return tree;
}
const id='11111111-1111-4111-8111-111111111111';
test('the business return preserves only a validated UUID for authenticated reconciliation',()=>{
 const tree=render('business',`?checkoutId=${id}&respStatus=A&redirect=https://attacker.test`);
 const link=elements(tree).find(el=>el.type==='a');
 assert.equal(link.props.to,`/subscription?checkoutId=${id}`);
 assert(elements(tree).some(el=>el.props?.role==='status'));
});
test('invalid and retired payment links offer subscription management without trusting a success flag',()=>{
 for(const query of ['?respStatus=A','?_ptxn=txn_old','?checkoutId=bad']){
  const tree=render('business',query);
  assert.equal(elements(tree).find(el=>el.type==='a').props.to,'/subscription');
  assert(!elements(tree).some(el=>el.props?.role==='status'));
 }
});
test('non-business portals cannot mount the business return page',()=>{
 for(const portal of ['admin','legacy','unconfigured']){
  const tree=render(portal,`?checkoutId=${id}`);
  assert.equal(tree.type,'Navigate');assert.equal(tree.props.to,'/login');
 }
});
