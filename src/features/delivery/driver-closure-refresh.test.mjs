import test from 'node:test';
import assert from 'node:assert/strict';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';
const url=new URL('./pages/DriverClosureCasesPage.tsx',import.meta.url);
const current={id:'qa-case',deliveryId:'qa-driver',kind:'CLOSURE',status:'OPEN',version:2,reason:'',responseDueAt:'2026-12-23T20:00:00Z',reviewDueAt:'2026-12-24T20:00:00Z',blockers:{unsettledCollections:2},responses:[],evidence:[]};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup({failure}={}){
 const calls=[];const latest={...current,version:3,blockers:{unsettledCollections:0}};
 const h=componentHarness(url,{
  'react-i18next':{useTranslation:()=>({t:key=>key})},
  '../../../contexts/AuthContext':{useAuth:()=>({user:{role:'super_admin'},hasAdminPermission:()=>true,hasPermission:()=>true})},
  '../../../types/user-role':{UserRole:{SUPER_ADMIN:'super_admin',ADMIN:'admin'}},
  '../../../types/admin-permissions':{AdminPermissions:{}},'../../../types/permissions':{Permissions:{}},
  axios:{isAxiosError:error=>error?.isAxiosError===true},
  '../api/driver-closure.api':{closureTerminal:()=>false,listClosureCases:async()=>{calls.push('list');return[latest];},closureCaseDetail:async id=>{calls.push(id);return latest;},reviewClosure:async()=>{if(failure)throw failure;}},
 },[1,[current],current,false,false,'stale error','','','']);
 return{h,calls,latest,nodes:()=>elements(h.render({}))};
}
test('Refresh reloads the selected request as well as its list and clears stale errors after a real settlement',async()=>{
 const f=setup();f.nodes().find(n=>n.props.children==='closure.refresh').props.onClick();await tick();
 assert.deepEqual(f.calls,['list','qa-case']);assert.equal(f.h.states[2].blockers.unsettledCollections,0);assert.equal(f.h.states[2].version,3);assert.equal(f.h.states[5],'');
});
test('a blocked review shows the localized public backend reason instead of an unrelated password hint',async()=>{
 const f=setup({failure:{isAxiosError:true,response:{status:409,data:{message:'Cash collections remain unsettled.'}}}});
 await f.nodes().find(n=>n.props.current).props.onSubmit({});await tick();assert.equal(f.h.states[5],'Cash collections remain unsettled.');
});
test('server failures retain the generic safe error and do not expose internal details',async()=>{
 const f=setup({failure:{isAxiosError:true,response:{status:500,data:{message:'SQL internal details'}}}});
 await f.nodes().find(n=>n.props.current).props.onSubmit({});await tick();assert.equal(f.h.states[5],'closure.failed');
});
