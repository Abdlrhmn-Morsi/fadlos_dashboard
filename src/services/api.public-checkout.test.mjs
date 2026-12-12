import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('./api.ts', import.meta.url), 'utf8').replace('import.meta.env.VITE_API_BASE_URL', JSON.stringify('https://api.fadlos.com/api/v1'));
const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function client(pathname, refreshSucceeds = false) {
    let handleFailure, refreshes = 0, retries = 0;
    const api = async () => { retries++; return { status: 200 }; };
    api.interceptors = { request: { use() {} }, response: { use(_success, failure) { handleFailure = failure; } } };
    api.post = async () => {
        refreshes++;
        if (refreshSucceeds) return { status: 201 };
        return handleFailure({ config: { url: '/auth/refresh-token' }, response: { status: 401 } });
    };
    const location = { pathname, href: pathname + '?_ptxn=txn_01m919tq5j00rgdpqzap8sg9qp' };
    vm.runInNewContext(output, { exports: {}, require: () => ({ default: { create: () => api } }), window: { location }, localStorage: { getItem: () => 'en' } });
    return { location, failure: error => handleFailure(error), refreshes: () => refreshes, retries: () => retries };
}
const unauthorized = () => ({ config: { url: '/auth/me' }, response: { status: 401 } });

test('anonymous checkout remains open when bootstrap and refresh return 401', async () => {
    for (const path of ['/checkout', '/checkout/']) {
        const c = client(path), original = c.location.href;
        await assert.rejects(c.failure(unauthorized()));
        assert.equal(c.location.href, original);
        assert.equal(c.refreshes(), 1);
    }
});

test('ordinary protected pages and checkout lookalikes still redirect after refresh rejection', async () => {
    for (const path of ['/orders', '/subscription', '/checkout-evil', '/checkout/extra']) {
        const c = client(path);
        await assert.rejects(c.failure(unauthorized()));
        assert.equal(c.location.href, '/login');
    }
});

test('an existing checkout session can still refresh and retry successfully', async () => {
    const c = client('/checkout', true), original = c.location.href;
    assert.equal((await c.failure(unauthorized())).status, 200);
    assert.equal(c.location.href, original);
    assert.equal(c.refreshes(), 1);
    assert.equal(c.retries(), 1);
});


test('rejected Google proofs do not refresh anonymous sessions or redirect registration',async()=>{
    for(const url of ['/auth/google/business','/auth/register/google/store-owner']) {
        const c=client('/register'),original=c.location.href;
        await assert.rejects(c.failure({config:{url},response:{status:401}}));
        assert.equal(c.refreshes(),0);assert.equal(c.retries(),0);assert.equal(c.location.href,original);
    }
});
