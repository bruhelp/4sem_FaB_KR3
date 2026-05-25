const CACHE_NAME = 'app-shell-v1';

const DYNAMIC_CACHE = 'dynamic-v1';


const ASSETS = [

    '/',
    '/index.html',
    '/style.css',
    '/app.js',
    '/manifest.json',
    '/socket.io/socket.io.js',

    '/content/home.html',
    '/content/about.html',

    '/icons/favicon-16x16.png',
    '/icons/favicon-32x32.png',
    '/icons/favicon-64x64.png',
    '/icons/favicon-192x192.png',
    '/icons/favicon-512x512.png'
];


self.addEventListener('install', event => {

    event.waitUntil(

        caches.open(CACHE_NAME)
            .then(cache => {

                return cache.addAll(ASSETS);

            })
            .then(() => self.skipWaiting())
    );
});


self.addEventListener('activate', event => {

    event.waitUntil(

        caches.keys().then(keys => {

            return Promise.all(

                keys
                    .filter(key => {

                        return key !== CACHE_NAME
                            && key !== DYNAMIC_CACHE;
                    })

                    .map(key => caches.delete(key))
            );
        })
    );
});


self.addEventListener('fetch', event => {

    event.respondWith(

        caches.match(event.request)
            .then(response => {

                return response
                    || fetch(event.request);
            })
    );
});


self.addEventListener('push', event => {

    let data = {

        title: 'Новое уведомление',

        body: '',

        reminderId: null
    };

    if (event.data) {

        data = event.data.json();
    }

    const options = {

        body: data.body,

        icon: '/icons/favicon-192x192.png',

        data: {

            reminderId: data.reminderId
        }
    };

    if (data.reminderId) {

        options.actions = [

            {

                action: 'snooze',

                title: 'Отложить на 5 минут'
            }
        ];
    }

    event.waitUntil(

        self.registration.showNotification(
            data.title,
            options
        )
    );
});


self.addEventListener(
    'notificationclick',
    event => {

        const notification =
            event.notification;

        const action =
            event.action;

        if (action === 'snooze') {

            const reminderId =
                notification.data.reminderId;

            event.waitUntil(

                fetch(
                    `/snooze?reminderId=${reminderId}`,
                    {
                        method: 'POST'
                    }
                )
                    .then(() => {

                        notification.close();
                    })
            );

        } else {

            notification.close();
        }
    }
);