import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';
const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('./push-capability.ts', import.meta.url), 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText, {exports});
const supported = {agent:'', touchPoints:0, standalone:false, secure:true, notifications:true, pushManager:true, serviceWorker:true, locks:true};
test('iPhone and iPad browser tabs explain installation; standalone apps use capability checks', () => {
    for (const platform of [{agent:'iPhone'}, {agent:'iPad'}, {agent:'Macintosh', touchPoints:5}]) {
        assert.equal(exports.pushCapability({...supported,...platform,notifications:false}), 'install-required');
        assert.equal(exports.pushCapability({...supported,...platform,pushManager:false}), 'install-required');
        assert.equal(exports.pushCapability({...supported,...platform}), null);
        assert.equal(exports.pushCapability({...supported,...platform,standalone:true}), null);
    }
    assert.equal(exports.pushCapability({...supported,agent:'Macintosh Safari'}), null);
    assert.equal(exports.pushCapability({...supported,agent:'Android Chrome'}), null);
});
test('missing browser capabilities stay unavailable without relaxing account coordination requirements', () => {
    for (const key of ['secure','notifications','pushManager','serviceWorker','locks']) {
        assert.equal(exports.pushCapability({...supported,[key]:false}), 'unavailable', key);
    }
    assert.equal(exports.pushCapability({...supported,agent:'iPhone',standalone:true,notifications:false}), 'unavailable');
});
