import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync(new URL('./verification-document.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const api = {};
vm.runInNewContext(code, { exports: api });
const file = (type, size = 100) => ({ type, size });

test('PDF uploads and existing supported image formats are accepted', () => {
    for (const type of ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']) {
        assert.equal(api.validateVerificationDocument(file(type)), null);
    }
});

test('empty and oversized documents are rejected at the 10 MiB boundary', () => {
    assert.equal(api.validateVerificationDocument(file('application/pdf', 0)), 'verificationDocumentSizeError');
    assert.equal(api.validateVerificationDocument(file('application/pdf', 10 * 1024 * 1024)), null);
    assert.equal(api.validateVerificationDocument(file('application/pdf', 10 * 1024 * 1024 + 1)), 'verificationDocumentSizeError');
});

test('HTML, SVG and unsupported types cannot be selected as verification documents', () => {
    for (const type of ['text/html', 'image/svg+xml', 'application/octet-stream', '']) {
        assert.equal(api.validateVerificationDocument(file(type)), 'verificationDocumentTypeError');
    }
});

test('PDF rendering recognizes selected files, data URLs and signed PDF URLs', () => {
    for (const url of ['https://media.example/register.PDF?signature=123#page=1', 'data:application/pdf;base64,JVBERi0=']) {
        assert.equal(api.isPdfDocument(url), true);
    }
    assert.equal(api.isPdfDocument('blob:local', 'application/pdf'), true);
});

test('images and query strings containing .pdf stay image previews', () => {
    assert.equal(api.isPdfDocument('https://media.example/photo.webp?name=register.pdf'), false);
    assert.equal(api.isPdfDocument('data:image/png;base64,aGVsbG8='), false);
    assert.equal(api.isPdfDocument('blob:local', 'image/png'), false);
});
