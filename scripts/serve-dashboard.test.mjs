import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createDashboardServer } from './serve-dashboard.mjs';

test('SPA routes revalidate HTML; hashed assets stay cached and missing files are not HTML', async t => {
    const root = await mkdtemp(join(tmpdir(), 'dashboard-cache-'));
    await mkdir(join(root, 'assets'));
    await writeFile(join(root, 'index.html'), '<html>current timeline</html>');
    await writeFile(join(root, 'push-worker.js'), '/* worker */');
    await writeFile(join(root, 'assets/index-abc123.js'), '/* app */');
    const server = createDashboardServer(root).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await rm(root, { recursive: true }); });
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const path of ['/', '/index.html', '/orders/dispatch', '/orders/dispatch?release=new']) {
        const response = await fetch(base + path, { headers: { Accept: 'text/html' } });
        assert.equal(response.status, 200);
        assert.equal(response.headers.get('Cache-Control'), 'no-cache, max-age=0, must-revalidate');
        assert.match(await response.text(), /current timeline/);
    }
    const asset = await fetch(base + '/assets/index-abc123.js');
    assert.equal(asset.headers.get('Cache-Control'), 'public, max-age=31536000, immutable');
    const worker = await fetch(base + '/push-worker.js');
    assert.match(worker.headers.get('Cache-Control'), /no-cache/);
    const missing = await fetch(base + '/assets/missing.js');
    assert.equal(missing.status, 404);
    assert.doesNotMatch(await missing.text(), /current timeline/);
    const denied = await fetch(base + '/orders/dispatch', { method: 'POST' });
    assert.equal(denied.status, 405);
    assert.equal(denied.headers.get('Allow'), 'GET, HEAD');
    const head = await fetch(base + '/orders/dispatch', { method: 'HEAD', headers: { Accept: 'text/html' } });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
});
