import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

function setup({ role = 'store_owner', canEdit = true, initial = false, loadError = false, save } = {}) {
    let stored = initial;
    const writes = [], listeners = new Map();
    const auth = { user: { role }, hasPermission: () => canEdit };
    const h = componentHarness(new URL('./StoreHiringSwitch.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        '../../../contexts/AuthContext': { useAuth: () => auth },
        '../../../types/permissions': { Permissions: { STORE_UPDATE: 'store.update' } },
        '../../../types/user-role': { UserRole: { STORE_OWNER: 'store_owner', EMPLOYEE: 'employee' } },
        '../../stores/api/stores.api': {
            getMyStore: async () => { if (loadError) throw new Error('offline'); return { isHiringDrivers: stored }; },
            updateStore: async data => { writes.push([...data.entries()]); if (save) await save(); stored = data.get('isHiringDrivers') === 'true'; },
        },
    }, [], 'default', { window: { addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: name => listeners.delete(name) } });
    const nodes = () => elements(h.render());
    const toggle = () => nodes().find(node => node.props.role === 'switch');
    const load = async () => { h.render(); await h.effects(); };
    return { h, auth, nodes, toggle, load, writes, listeners, setStored: value => { stored = value; }, allowLoad: () => { loadError = false; } };
}

test('loads without saving, patches only hiring availability, and refreshes changes made elsewhere', async () => {
    const f = setup(); await f.load();
    assert.deepEqual(f.writes, []);
    assert.equal(f.toggle().props['aria-checked'], false);
    await f.toggle().props.onClick();
    assert.deepEqual(f.writes, [[['isHiringDrivers', 'true']]]);
    assert.equal(f.toggle().props['aria-checked'], true);
    assert(f.nodes().some(node => node.props.role === 'status'));
    f.setStored(false); await f.listeners.get('focus')();
    assert.equal(f.toggle().props['aria-checked'], false);
    f.h.unmount(); assert.equal(f.listeners.has('focus'), false);
});

test('read-only employees and permission loss cannot submit an update', async () => {
    const f = setup({ role: 'employee', canEdit: false }); await f.load();
    assert.equal(f.toggle().props.disabled, true);
    await f.toggle().props.onClick(); assert.deepEqual(f.writes, []);
    const g = setup(); await g.load();
    g.auth.hasPermission = () => false;
    // A current render must apply the new permissions to both UI and handler.
    await g.toggle().props.onClick();
    assert.deepEqual(g.writes, []);
});

test('a pending save blocks repeated activation', async () => {
    let complete;
    const f = setup({ save: () => new Promise(resolve => { complete = resolve; }) });
    await f.load();
    const first = f.toggle().props.onClick();
    assert.equal(f.toggle().props.disabled, true);
    await f.toggle().props.onClick();
    assert.equal(f.writes.length, 1);
    complete(); await first;
    assert.equal(f.toggle().props['aria-checked'], true);
});

test('failed saving retains the previous switch value and offers a canonical refresh', async () => {
    const f = setup({ save: async () => { throw new Error('offline'); } }); await f.load();
    await f.toggle().props.onClick();
    assert.equal(f.toggle().props['aria-checked'], false);
    assert(f.nodes().some(node => node.props.role === 'alert'));
    f.setStored(true);
    f.nodes().find(node => node.type === 'button' && node.props.role !== 'switch').props.onClick();
    await f.load();
    assert.equal(f.toggle().props['aria-checked'], true);
});

test('failed or missing status stays disabled until a successful retry', async () => {
    for (const options of [{ loadError: true }, { initial: undefined }]) {
        // Undefined API status is simulated explicitly after setup's default handling.
        const f = setup(options);
        if ('initial' in options) f.setStored(undefined);
        await f.load();
        assert.equal(f.toggle().props.disabled, true);
        assert(f.nodes().some(node => node.props.role === 'alert'));
        f.allowLoad(); f.setStored(true);
        f.nodes().find(node => node.type === 'button' && node.props.role !== 'switch').props.onClick();
        await f.load(); assert.equal(f.toggle().props['aria-checked'], true);
    }
});

test('non-business accounts do not expose the store control', async () => {
    const f = setup({ role: 'admin' }); await f.load();
    assert.equal(f.h.render(), null); assert.deepEqual(f.writes, []);
});
