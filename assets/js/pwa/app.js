---
layout: compress
permalink: '/app.js'
---

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('{{ "/sw.js" | relative_url }}');
}
