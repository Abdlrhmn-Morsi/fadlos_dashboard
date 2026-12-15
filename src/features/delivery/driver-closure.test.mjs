import test from 'node:test';
import assert from 'node:assert/strict';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';
const url=new URL('./components/DriverClosureReviewForm.tsx',import.meta.url);
const current={id:'fixture-case',identityVersion:'a'.repeat(64),kind:'CLOSURE',status:'OPEN',version:4,blockers:{activeOrders:0,unsettledCollections:0,pendingSettlements:0,ownershipRequired:false,policyRequired:false}};
const clear=b=>!b.activeOrders&&!b.unsettledCollections&&!b.pendingSettlements&&!b.ownershipRequired&&!b.policyRequired;
function setup(row=current,states=[],confirm=true){
 const requests=[];const finalized=[];
 const harness=componentHarness(url,{'react-i18next':{useTranslation:()=>({t:key=>key})},'../api/driver-closure.api':{closureObligationsClear:clear}},states,'default',{window:{confirm:()=>confirm}});
 const props={current:row,busy:false,canVerify:true,onSubmit:async body=>requests.push(body),onFinalize:async body=>finalized.push(body)};
 return {harness,props,requests,finalized,render:()=>elements(harness.render(props))};
}
test('a store case review never exposes finalization until READY and all obligations are clear',()=>{
 for(const blockers of [{activeOrders:1},{unsettledCollections:1},{pendingSettlements:1},{ownershipRequired:true},{policyRequired:true}]){
  const f=setup({...current,status:'READY',blockers:{...current.blockers,...blockers}});assert.equal(f.render().some(e=>e.props.children==='closure.finalize'),false);
 }
 assert.equal(setup().render().some(e=>e.props.children==='closure.finalize'),false);
 assert.equal(setup({...current,status:'READY'}).render().some(e=>e.props.children==='closure.finalize'),true);
});
test('independent control review requires a case reference and clears the administrator password after submit',async()=>{
 const f=setup({...current,kind:'CONTROL'},['approveControl','Independent verification','private-admin-password','QA-CASE-REFERENCE']);
 const nodes=f.render();assert.ok(nodes.some(e=>e.type==='input'&&e.props.minLength===8&&e.props.maxLength===128));
 nodes.find(e=>e.type==='form').props.onSubmit({preventDefault(){}});await Promise.resolve();
 assert.deepEqual(JSON.parse(JSON.stringify(f.requests)),[{version:4,action:'approveControl',reason:'Independent verification',currentPassword:'private-admin-password',verificationReference:'QA-CASE-REFERENCE',identityVersion:'a'.repeat(64)}]);
 assert.equal(f.harness.states[2],'');
});
test('closure requires an explicit final confirmation and sends the exact current version',async()=>{
 const f=setup({...current,status:'READY'},['respond','Handover and cash checked','private-admin-password','']);
 f.render().find(e=>e.props.children==='closure.finalize').props.onClick();await Promise.resolve();
 assert.equal(f.finalized.length,1);assert.equal(f.finalized[0].version,4);assert.equal(f.harness.states[2],'');
 const cancel=setup({...current,status:'READY'},['respond','Handover and cash checked','private-admin-password',''],false);
 cancel.render().find(e=>e.props.children==='closure.finalize').props.onClick();assert.equal(cancel.finalized.length,0);
});
test('a busy review cannot submit another request',()=>{
 const f=setup();f.props.busy=true;f.render().find(e=>e.type==='form').props.onSubmit({preventDefault(){}});assert.equal(f.requests.length,0);
});
