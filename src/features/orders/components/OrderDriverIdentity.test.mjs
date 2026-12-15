import test from 'node:test';
import assert from 'node:assert/strict';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';
const url=new URL('./OrderDriverIdentity.tsx',import.meta.url);
function render(driver,snapshot){const h=componentHarness(url,{'react-i18next':{useTranslation:()=>({t:key=>key})},'../../../types/order-status':{OrderStatus:{DRIVER_ASSIGNED:'driver_assigned',OUT_FOR_DELIVERY:'out_for_delivery'}}});return elements(h.render({driver,snapshot,orderStatus:'delivered'}));}
const text=nodes=>nodes.flatMap(n=>[n.props.children].flat(Infinity)).filter(x=>typeof x==='string').join(' ');
test('a deleted driver retains the original snapshot name, phone and photo without live availability or verification badges',()=>{
 const nodes=render({isDeleted:true,name:'Deleted driver',verificationStatus:'VERIFIED',phone:'new-phone'},{name:'Original QA Driver',phone:'01000000002',avatarUrl:'https://fixture.invalid/original.webp'});
 assert.match(text(nodes),/Original QA Driver/);assert.match(text(nodes),/01000000002/);assert.match(text(nodes),/deletedDriverAccount/);assert.doesNotMatch(text(nodes),/driver_status|verificationStatuses|new-phone/);
 assert.equal(nodes.find(n=>n.props.src)?.props.src,'https://fixture.invalid/original.webp');assert.equal(nodes.some(n=>n.type==='a'||n.type==='button'),false);
});
test('an expired empty snapshot never falls back to a newer profile contact or avatar',()=>{
 const nodes=render({isDeleted:true,name:'New identity',phone:'new-phone',avatarUrl:'https://fixture.invalid/new.webp'},{name:'Deleted driver',phone:'',avatarUrl:''});
 assert.doesNotMatch(text(nodes),/new-phone|New identity/);assert.equal(nodes.some(n=>n.props.src),false);
});
test('active drivers keep their status and legacy orders without snapshots still render their profile',()=>{
 const nodes=render({name:'Active QA',verificationStatus:'VERIFIED',phone:'01000000003'},null);
 assert.match(text(nodes),/Active QA/);assert.match(text(nodes),/verificationStatuses.VERIFIED/);assert.match(text(nodes),/driver_status.available/);assert.doesNotMatch(text(nodes),/deletedDriverAccount/);
});
