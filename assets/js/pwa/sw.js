---
layout: compress
permalink: '/sw.js'
# PWA service worker
---

self.importScripts('{{ "/assets/js/data/swcache.js" | relative_url }}');

const cacheName = 'chirpy-{{ "now" | date: "%Y%m%d.%H%M%S" }}';

function verifyDomain(url) {
    for (const domain of allowedDomains) {
        const regex = RegExp(`^http(s)?:\/\/${domain}\/`);
        if (regex.test(url)) {
            return true;
        }
    }

    return false;
}

function isExcluded(url) {
    for (const item of denyUrls) {
        if (url === item) {
            return true;
        }
    }
    return false;
}

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(cacheName).then(cache => {
            return cache.addAll(resource.map(url => new Request(url, { cache: 'reload' })));
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keyList => {
            return Promise.all(
                keyList.map(key => {
                    if (key !== cacheName) {
                        return caches.delete(key);
                    }
                })
            );
        })
    );
});

/* The files that a page needs for its first picture come from the cache, so that it is drawn at once. After that they
   are refreshed for the next time. The styles and the scripts get new addresses (`?v=`) with each deployment. */
const lasting = ['fonts', 'img/favicons', 'img/festival'].map(name => `{{ "/assets/" | relative_url }}${name}/`);

function isLasting(url) {
    return /^\?v=\d+$/.test(url.search) || lasting.some(path => url.pathname.startsWith(path));
}

async function cacheFirst(event) {
    const cached = await caches.match(event.request);
    const answer = networkFirst(event.request);
    if (!cached) {
        return answer;
    }
    event.waitUntil(answer.catch(() => null));
    return cached;
}

/* Pages that `_includes/glide.html` has asked for while the pointer was on their link: the visit takes the same answer */
const ahead = new Map();

function fetchAhead(url) {
    const answer = networkFirst(new Request(url));
    ahead.set(url, { answer, time: Date.now() });
    return answer.then(response => response.clone());
}

async function visit(request) {
    const url = request.url.split('#')[0], early = ahead.get(url);
    ahead.delete(url);
    if (early && Date.now() - early.time < 15000) {
        const response = await early.answer.catch(() => null);
        if (response && response.ok && !response.redirected) {
            return response;
        }
    }
    return networkFirst(request);
}

/* Own pages: network first, so that a new deployment shows up at once */
async function networkFirst(request) {
    try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response.ok) {
            const cache = await caches.open(cacheName);
            await cache.put(request, response.clone());
        }
        return response;
    } catch (error) {
        const cached = await caches.match(request);
        if (cached) {
            return cached;
        }
        throw error;
    }
}

self.addEventListener('fetch', event => {
    const request = event.request, url = new URL(request.url);

    if (request.method === 'GET' && url.origin === self.location.origin) {
        if (isLasting(url)) {
            event.respondWith(cacheFirst(event));
        } else if (request.headers.has('X-Ahead')) {
            event.respondWith(fetchAhead(request.url));
        } else if (request.mode === 'navigate') {
            event.respondWith(visit(request));
        } else {
            event.respondWith(networkFirst(request));
        }
        return;
    }

    event.respondWith(
        caches.match(event.request).then(response => {
            if (response) {
                return response;
            }

            return fetch(event.request).then(response => {
                const url = event.request.url;

                if (event.request.method !== 'GET' ||
                    !verifyDomain(url) ||
                    isExcluded(url)) {
                    return response;
                }

                /*
                  see: <https://developers.google.com/web/fundamentals/primers/service-workers#cache_and_return_requests>
                */
                let responseToCache = response.clone();

                caches.open(cacheName).then(cache => {
                    /* console.log('[sw] Caching new resource: ' + event.request.url); */
                    cache.put(event.request, responseToCache);
                });

                return response;
            });
        })
    );
});

