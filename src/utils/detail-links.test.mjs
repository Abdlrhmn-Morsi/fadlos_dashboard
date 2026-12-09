import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const exports = {};
class ElementFixture { constructor(interactive = false) { this.interactive = interactive; } closest() { return this.interactive ? this : null; } }
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('./detail-links.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports, Element: ElementFixture });

test('store and product links prefer their slug, falling back to an ID', () => {
    assert.equal(exports.detailPath('stores', { id: '123', slug: 'olive-and-thyme' }), '/stores/olive-and-thyme');
    assert.equal(exports.detailPath('products', { id: '456', slug: 'halloumi-bowl' }), '/products/halloumi-bowl');
    assert.equal(exports.detailPath('products', { id: '456' }), '/products/456');
});
test('detail segments are URL encoded and reserved routes keep ID fallback', () => {
    assert.equal(exports.detailPath('stores', { id: '123', slug: 'زيتون&زعتر' }), '/stores/'+encodeURIComponent('زيتون&زعتر'));
    assert.equal(exports.detailPath('stores', { id: '123', slug: 'verification' }), '/stores/123');
    assert.equal(exports.detailPath('products', { id: '456', slug: 'new' }), '/products/456');
    assert.equal(exports.detailPath('stores', { id: '123', slug: 'Verification' }), '/stores/123');
    assert.equal(exports.detailPath('products', { id: '456', slug: 'NEW' }), '/products/456');
    assert.equal(exports.detailPath('stores', undefined), '/stores');
});
test('row background opens details while links, controls and modified clicks remain independent', () => {
    const event = { button: 0, defaultPrevented: false, target: new ElementFixture(), metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
    assert.equal(exports.shouldOpenDetailRow(event), true);
    assert.equal(exports.shouldOpenDetailRow({ ...event, target: new ElementFixture(true) }), false);
    assert.equal(exports.shouldOpenDetailRow({ ...event, defaultPrevented: true }), false);
    assert.equal(exports.shouldOpenDetailRow({ ...event, button: 1 }), false);
    assert.equal(exports.shouldOpenDetailRow({ ...event, ctrlKey: true }), false);
});
