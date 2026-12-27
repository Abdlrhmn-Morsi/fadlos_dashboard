import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const output = ts.transpileModule(readFileSync(new URL('./checkout-link.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const memory = new Map();
const exports = {};
vm.runInNewContext(output, { exports, URLSearchParams, URL, localStorage: {getItem:key=>memory.get(key),setItem:(key,value)=>memory.set(key,value),removeItem:key=>memory.delete(key)} });
const {checkoutIdFromSearch,paytabsCheckoutUrl,rememberCheckout,readPendingCheckout,clearPendingCheckout} = exports;
const id = '11111111-1111-4111-8111-111111111111';

test('PayTabs return links preserve a single local checkout UUID', () => {
    assert.equal(checkoutIdFromSearch(`?checkoutId=${id}`),id);
    assert.equal(checkoutIdFromSearch(`?respStatus=A&checkoutId=${id}`),id);
    for (const query of ['',`?checkoutId=${id}&checkoutId=${id}`,'?_ptxn=txn_old','?checkoutId=javascript:alert(1)',`?checkoutId=${id}/anything`]) assert.equal(checkoutIdFromSearch(query),null);
});
test('hosted payment navigation is limited to the Egypt PayTabs HTTPS payment page',()=>{
    const url='https://secure-egypt.paytabs.com/payment/wr/test';
    assert.equal(paytabsCheckoutUrl(url),url);
    for(const value of [null,'javascript:alert(1)','https://attacker.test/payment/wr/a','http://secure-egypt.paytabs.com/payment/wr/a','https://secure-egypt.paytabs.com.attacker.test/payment/wr/a','https://user@secure-egypt.paytabs.com/payment/wr/a','https://secure-egypt.paytabs.com/other']) assert.throws(()=>paytabsCheckoutUrl(value));
});
test('reload recovery is store-scoped and confirmation cannot clear a newer checkout',()=>{
    memory.clear();
    rememberCheckout('store-a',id);
    assert.equal(readPendingCheckout('store-a'),id);
    assert.equal(readPendingCheckout('store-b'),null);
    clearPendingCheckout('store-a','22222222-2222-4222-8222-222222222222');
    assert.equal(readPendingCheckout('store-a'),id);
    clearPendingCheckout('store-a',id);
    assert.equal(readPendingCheckout('store-a'),null);
    assert.throws(()=>rememberCheckout('store-a','txn_legacy'));
});
