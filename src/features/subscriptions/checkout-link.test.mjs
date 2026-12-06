import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const output = ts.transpileModule(readFileSync(new URL('./checkout-link.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const exports = {};
vm.runInNewContext(output, { exports, URLSearchParams });
const { checkoutTransactionFromSearch } = exports;
const transaction = 'txn_01m919tq5j00rgdpqzap8sg9qp';

test('Paddle payment links retain the exact transaction without requiring an application session', () => {
    assert.equal(checkoutTransactionFromSearch(`?_ptxn=${transaction}`), transaction);
    assert.equal(checkoutTransactionFromSearch(`?lang=ar&_ptxn=${transaction}&utm_source=email`), transaction);
});

test('missing, duplicated, malformed and foreign entity links never initialize checkout', () => {
    for (const search of ['', '?_ptxn=', `?_ptxn=${transaction}&_ptxn=${transaction}`, '?_ptxn=javascript:alert(1)', '?_ptxn=sub_01m919tq5j00rgdpqzap8sg9qp', `?_ptxn=${transaction}/anything`]) {
        assert.equal(checkoutTransactionFromSearch(search), null);
    }
});
