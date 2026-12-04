import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function loadProductsApi(apiService) {
    const source = readFileSync(new URL('./products.api.ts', import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
    const exports = {};
    vm.runInNewContext(outputText, { exports, require: () => ({ default: apiService }) });
    return exports.productsApi;
}

test('global product reads use the global collection and preserve filters and pagination', async () => {
    const requests = [];
    const response = { data: [{ id: 'global-product' }], meta: { totalPages: 2 } };
    const api = loadProductsApi({ get: async (url, config) => { requests.push({ url, config }); return response; } });
    const params = { page: 1, limit: 10, search: 'bread', sortBy: 'createdAt', sort: 'DESC', hasDiscount: false };
    assert.equal(await api.getGlobalProducts(params), response);
    assert.equal(requests[0].url, '/products');
    assert.equal(requests[0].config.params, params);
});

test('merchant product reads keep the seller-scoped endpoint', async () => {
    let endpoint;
    const api = loadProductsApi({ get: async (url) => { endpoint = url; return { data: [] }; } });
    await api.getSellerProducts({ page: 2 });
    assert.equal(endpoint, '/products/seller-products');
});
