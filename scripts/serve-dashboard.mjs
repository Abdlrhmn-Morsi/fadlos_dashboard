import { createServer } from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import handler from 'serve-handler';

const fresh = 'no-cache, max-age=0, must-revalidate';

/** HTML and the push worker must revalidate after releases. Only Vite's
 * fingerprinted assets are immutable; missing assets remain real 404s. */
export function createDashboardServer(root = fileURLToPath(new URL('../dist/', import.meta.url))) {
    return createServer(async (request, response) => {
        response.setHeader('Cache-Control', fresh);
        if (request.method !== 'GET' && request.method !== 'HEAD') {
            response.writeHead(405, { Allow: 'GET, HEAD' }).end();
            return;
        }
        const path = new URL(request.url, 'http://dashboard.local').pathname;
        const navigation = request.headers.accept?.includes('text/html') && !path.startsWith('/assets/');
        try {
            await handler(request, response, {
                public: root,
                cleanUrls: false,
                directoryListing: false,
                symlinks: false,
                etag: true,
                rewrites: navigation ? [{ source: '**', destination: '/index.html' }] : [],
                headers: [
                    { source: '**', headers: [{ key: 'Cache-Control', value: fresh }] },
                    { source: 'assets/**', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
                ],
            });
        } catch {
            if (!response.headersSent) response.writeHead(500);
            response.end();
        }
    });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const port = Number(process.env.PORT || 3000);
    createDashboardServer().listen(port, '0.0.0.0');
}
