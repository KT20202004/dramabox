import { jwtVerify } from 'jose';
const R2_ORIGIN = 'https://r2.mycdn.com';
export default {
    async fetch(request, env, _ctx) {
        const url = new URL(request.url);
        const pathname = url.pathname;
        // Support token from query param or from cookie (for .ts files requested by native players)
        let token = url.searchParams.get('token');
        if (!token) {
            const cookieHeader = request.headers.get('Cookie');
            if (cookieHeader) {
                const cookies = cookieHeader.split(';').map((c) => c.trim());
                const tokenCookie = cookies.find((c) => c.startsWith('token='));
                if (tokenCookie) {
                    token = tokenCookie.split('=')[1];
                }
            }
        }
        if (!pathname.endsWith('.m3u8') && !pathname.endsWith('.ts')) {
            return new Response('Not Found', { status: 404 });
        }
        let isAuthorized = false;
        // Check if it's a free video via a custom header or path structure
        // We will use the approach that free videos simply don't need a token,
        // but in a real app, this should be verified against a DB or signed by the backend.
        // For simplicity, we assume paths starting with /free/ are open.
        if (pathname.startsWith('/free/')) {
            isAuthorized = true;
        }
        else if (token) {
            try {
                const secret = new TextEncoder().encode(env.JWT_SECRET);
                const { payload } = await jwtVerify(token, secret);
                // Allow if path starts with authorized path or if it's a relative .ts chunk in the same dir
                if (payload.episodePath) {
                    const authorizedPath = payload.episodePath;
                    const authorizedDir = authorizedPath.substring(0, authorizedPath.lastIndexOf('/'));
                    if (pathname.startsWith(authorizedPath) || pathname.startsWith(authorizedDir)) {
                        isAuthorized = true;
                    }
                }
            }
            catch (_err) {
                // Token verification failed
            }
        }
        if (!isAuthorized) {
            return new Response('Forbidden: Missing or invalid token', { status: 403 });
        }
        const cleanUrl = new URL(pathname, R2_ORIGIN);
        const originRequest = new Request(cleanUrl, request);
        let response = await fetch(originRequest);
        if (!response.ok) {
            return new Response('File not found', { status: 404 });
        }
        response = new Response(response.body, response);
        if (pathname.endsWith('.ts')) {
            response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        }
        else if (pathname.endsWith('.m3u8')) {
            response.headers.set('Cache-Control', 'public, max-age=60');
        }
        response.headers.set('Access-Control-Allow-Origin', request.headers.get('Origin') || '*');
        response.headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        response.headers.set('Access-Control-Allow-Credentials', 'true'); // Required for cookies
        // Set the token as a cookie so subsequent .ts requests are authorized automatically
        if (token && pathname.endsWith('.m3u8')) {
            response.headers.set('Set-Cookie', `token=${token}; Path=/; HttpOnly; SameSite=None; Secure`);
        }
        return response;
    },
};
