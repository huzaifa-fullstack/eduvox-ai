// Clerk Error Recovery Service Worker
// This helps recover from chunk loading failures

const CACHE_NAME = 'eduvox-clerk-recovery-v1';
const CLERK_CHUNK_PATTERNS = [
    /\/static\/chunks\/.*\.js$/,
    /\/clerk/,
    /98150de33c239da6\.js/
];

// Install event
self.addEventListener('install', (event) => {
    console.log('[ClerkSW] Service Worker installing...');
    self.skipWaiting();
});

// Activate event
self.addEventListener('activate', (event) => {
    console.log('[ClerkSW] Service Worker activating...');
    event.waitUntil(self.clients.claim());
});

// Fetch event - intercept requests to Clerk chunks
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Check if this is a Clerk-related chunk
    const isClerkChunk = CLERK_CHUNK_PATTERNS.some(pattern =>
        pattern.test(url.pathname)
    );

    if (!isClerkChunk) {
        return; // Let the browser handle non-Clerk requests normally
    }

    console.log('[ClerkSW] Intercepting Clerk chunk request:', url.pathname);

    event.respondWith(
        fetch(event.request)
            .then(response => {
                // If successful, clone and cache the response
                if (response.ok) {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, responseClone);
                    });
                }
                return response;
            })
            .catch(error => {
                console.warn('[ClerkSW] Fetch failed for Clerk chunk, trying cache:', error);

                // If fetch fails, try to serve from cache
                return caches.match(event.request)
                    .then(cachedResponse => {
                        if (cachedResponse) {
                            console.log('[ClerkSW] Serving Clerk chunk from cache');
                            return cachedResponse;
                        }

                        // If no cache, return a basic error response
                        console.error('[ClerkSW] No cache available for Clerk chunk');
                        return new Response(
                            `console.warn('Clerk chunk ${url.pathname} failed to load. App may need refresh.');`,
                            {
                                status: 200,
                                headers: { 'Content-Type': 'application/javascript' }
                            }
                        );
                    });
            })
    );
});

// Message handler for clearing cache
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'CLEAR_CLERK_CACHE') {
        console.log('[ClerkSW] Clearing Clerk cache...');
        caches.delete(CACHE_NAME).then(() => {
            console.log('[ClerkSW] Cache cleared');
        });
    }
});