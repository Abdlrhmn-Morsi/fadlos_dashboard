import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {componentHarness,elements} from '../../../test-utils/component-harness.mjs';
const id='11111111-1111-4111-8111-111111111111';
const plan={id:'pro',currency:'EGP',pricing:{monthly:270,yearly:2690},limits:{},features:[]};
const free={plan:'free',purchasedPlan:'free',source:'free',provider:null,status:'none'};
function fixture({search='',confirmed=false,pending=false,environment='test',checkoutUrl='https://secure-egypt.paytabs.com/payment/wr/test'}={}){
 const usage={...free,billingEnvironment:environment};
 const memory=new Map(pending?[['fadlos:paytabs:checkout:store-a',id]]:[]), navigation=[],writes=[],messages=[],calls=[];
 const exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../checkout-link.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,URLSearchParams,URL,localStorage:{getItem:key=>memory.get(key),setItem:(key,value)=>memory.set(key,value),removeItem:key=>memory.delete(key)}});
 const policy={};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../api/subscription-policy.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:policy});
 const api={getPlans:async()=>[plan],getMySubscriptionUsage:async()=>usage,createCheckoutSession:async(...args)=>{writes.push(args);return {provider:'paytabs',environment,checkoutId:id,checkoutUrl,status:'ready',autoRenew:false};},confirmCheckout:async value=>{calls.push(value);return {confirmed,usage:confirmed?{...usage,source:'paytabs',provider:'paytabs',providerSubscriptionId:id,plan:'pro',purchasedPlan:'pro',paymentEnvironment:environment}:usage};}};
 const harness=componentHarness(new URL('./SubscriptionSettings.tsx',import.meta.url),{
  'react-router-dom':{useLocation:()=>({search}),useNavigate:()=>url=>navigation.push(url)},
  'react-i18next':{useTranslation:()=>({t:key=>key})},
  '../../../contexts/LanguageContext':{useLanguage:()=>({isRTL:false})},
  '../../../contexts/AuthContext':{useAuth:()=>({user:{id:'owner-a',storeId:'store-a'},refreshProfile:async()=>{}})},
  '../../../utils/toast':{toast:{success:message=>messages.push(message),error:message=>messages.push(message)}},
  '../api/subscriptions.api':api,'../api/subscription-policy':policy,'../checkout-link':exports,
 },[], 'default',{window:{location:{assign:url=>navigation.push(url)}}});
 return {harness,memory,navigation,writes,messages,calls};
}
test('checkout redirects to hosted PayTabs after saving a scoped UUID; no SDK is involved',async()=>{
 const f=fixture();f.harness.render();await f.harness.effects();
 const card=elements(f.harness.render()).find(el=>el.props?.plan?.id==='pro');
 await card.props.onSubscribe('pro');
 assert.deepEqual(f.writes,[['pro','monthly']]);
 assert.equal(f.memory.get('fadlos:paytabs:checkout:store-a'),id);
 assert.deepEqual(f.navigation,['https://secure-egypt.paytabs.com/payment/wr/test']);
});
test('test mode is announced before payment, and live mode uses the same hosted checkout without a test notice',async()=>{
 for(const environment of ['test','live']){
  const f=fixture({environment}); f.harness.render(); await f.harness.effects();
  const tree=elements(f.harness.render());
  const notice=tree.find(el=>el.type==='p' && el.props?.role==='status' && String(el.props.children).includes('subscriptions:testModeNotice'));
  assert.equal(Boolean(notice),environment==='test');
  await tree.find(el=>el.props?.plan?.id==='pro').props.onSubscribe('pro');
  assert.deepEqual(f.navigation,['https://secure-egypt.paytabs.com/payment/wr/test']);
 }
});
test('an unsafe hosted URL never receives navigation',async()=>{
 const f=fixture({checkoutUrl:'https://attacker.test/payment/wr/test'});f.harness.render();await f.harness.effects();
 await elements(f.harness.render()).find(el=>el.props?.plan?.id==='pro').props.onSubscribe('pro');
 assert.deepEqual(f.navigation,[]);
 assert(f.messages.includes('subscriptions:checkoutError'));
});
test('reload and browser return recover the saved UUID without starting a new charge',async()=>{
 for(const opts of [{pending:true},{search:`?checkoutId=${id}&respStatus=A`}]){
  const f=fixture(opts);f.harness.render();await f.harness.effects();
  assert.deepEqual(f.calls,[id]);assert.equal(f.writes.length,0);
  assert(!f.messages.includes('subscriptions:syncSuccess'));
  assert(elements(f.harness.render()).some(el=>el.props?.role==='status'));
 }
});
test('only confirmed backend payment clears pending state and removes the return query',async()=>{
 const f=fixture({pending:true,confirmed:true,search:`?checkoutId=${id}`});f.harness.render();await f.harness.effects();
 assert.equal(f.memory.has('fadlos:paytabs:checkout:store-a'),false);
 assert.deepEqual(f.navigation,['/subscription']);
 assert(f.messages.includes('subscriptions:syncSuccess'));
});
