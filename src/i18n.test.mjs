import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import i18next from 'i18next';

const source = readFileSync(new URL('./i18n.ts', import.meta.url), 'utf8');
const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
}).outputText;
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function initialize(savedLanguage = null, legacyDetectedLanguage = 'en') {
    const instance = i18next.createInstance();
    const storage = new Map([['i18nextLng', legacyDetectedLanguage]]);
    if (savedLanguage !== null) storage.set('language', savedLanguage);
    const documentElement = {
        lang: html.match(/<html[^>]*lang="([^"]+)"/)?.[1],
        dir: html.match(/<html[^>]*dir="([^"]+)"/)?.[1],
    };
    vm.runInNewContext(output, {
        exports: {},
        localStorage: { getItem: key => storage.get(key) ?? null },
        document: { documentElement },
        navigator: { language: 'en-US', languages: ['en-US'] },
        require: id => {
            if (id === 'i18next') return instance;
            if (id === 'react-i18next') return { initReactI18next: { type: '3rdParty', init() {} } };
            if (id === 'i18next-browser-languagedetector') return { type: 'languageDetector', detect: () => legacyDetectedLanguage };
            if (id.endsWith('.json')) return {};
            throw new Error(`Unexpected import: ${id}`);
        },
    });
    return { language: instance.language, documentElement };
}

test('fresh dashboard defaults to Arabic and RTL despite an English browser or old detector cache', () => {
    const result = initialize();
    assert.equal(result.language, 'ar');
    assert.equal(result.documentElement.lang, 'ar');
    assert.equal(result.documentElement.dir, 'rtl');
});

test('a saved English choice is applied at startup before the provider mounts', () => {
    const result = initialize('en');
    assert.equal(result.language, 'en');
    assert.equal(result.documentElement.lang, 'en');
    assert.equal(result.documentElement.dir, 'ltr');
});

test('a saved Arabic choice overrides an old English detector cache', () => {
    assert.equal(initialize('ar').language, 'ar');
});

test('unsupported or empty saved choices fall back to Arabic', () => {
    assert.equal(initialize('fr').language, 'ar');
    assert.equal(initialize('').language, 'ar');
});
