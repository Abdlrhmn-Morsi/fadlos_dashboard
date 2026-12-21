import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('./dispatch-notification-content.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
const { dispatchNotificationContent } = exports;
for (const lang of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../locales/${lang}/common.json`, import.meta.url)));
    const t = key => key.replace('common:', '').split('.').reduce((v, k) => v[k], strings);
    test(`legacy notices explain known historical reasons without implying a live search (${lang})`, () => {
        const notice = { id: 'legacy', data: { type: 'DISPATCH_EXCEPTION' }, message: 'A driver response was not received before the deadline.' };
        const result = dispatchNotificationContent(notice, t);
        assert.equal(result.title, strings.dispatchAlerts.timeout.title);
        assert.equal(result.messageAr, strings.dispatchAlerts.timeout.body);
        assert.equal(result.id, 'legacy');
        assert.equal(notice.message, 'A driver response was not received before the deadline.');
    });
    test(`new, unknown and unrelated notices retain their original content (${lang})`, () => {
        for (const notice of [
            { data: { type: 'DISPATCH_EXCEPTION', code: 'search_ended' }, title: 'Driver search ended · PCM5SU', message: 'Keep bilingual server copy' },
            { data: { type: 'DISPATCH_EXCEPTION' }, message: 'Unrecognized historic reason' },
            { data: { type: 'ORDER' }, message: 'A driver response was not received before the deadline.' },
        ]) assert.equal(dispatchNotificationContent(notice, t), notice);
    });
}

for (const lang of ['en', 'ar']) {
    const strings = JSON.parse(readFileSync(new URL(`../../locales/${lang}/common.json`, import.meta.url)));
    const t = key => key.replace('common:', '').split('.').reduce((v, k) => v[k], strings);
    test(`historical terminal and configuration alerts show their recorded reason (${lang})`, () => {
        for (const [message, key] of [
            ['The pickup window has passed. Review the food before continuing.', 'pickup'],
            ['No driver accepted before the search ended. Search again or choose a driver.', 'searchEnded'],
            ['The available drivers declined this order. Search again or choose a driver.', 'declined'],
            ['Saved destination area must be corrected before automatic dispatch.', 'area'],
            ['Set a preparation time before searching for a driver.', 'preparation'],
        ]) {
            const notice = { id: 'legacy', data: { type: 'DISPATCH_EXCEPTION' }, message };
            const result = dispatchNotificationContent(notice, t);
            assert.equal(result.title, strings.dispatchAlerts[key].title);
            assert.equal(result.messageAr, strings.dispatchAlerts[key].body);
            assert.equal(notice.message, message);
        }
    });
}
