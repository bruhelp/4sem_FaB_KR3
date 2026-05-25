const contentDiv = document.getElementById('app-content');

const homeBtn = document.getElementById('home-btn');

const aboutBtn = document.getElementById('about-btn');


// Socket.IO
const socket = io('https://localhost:3001');


// Активная кнопка
function setActiveButton(activeId) {

    [homeBtn, aboutBtn]
        .forEach(btn => btn.classList.remove('active'));

    document
        .getElementById(activeId)
        .classList.add('active');
}


// Загрузка контента
async function loadContent(page) {

    try {

        const response =
            await fetch(`/content/${page}.html`);

        const html =
            await response.text();

        contentDiv.innerHTML = html;

        if (page === 'home') {

            initTasks();
        }

    } catch (error) {

        contentDiv.innerHTML =
            '<p>Ошибка загрузки страницы</p>';

        console.log(error);
    }
}


// Кнопки
homeBtn.addEventListener('click', () => {

    setActiveButton('home-btn');

    loadContent('home');
});

aboutBtn.addEventListener('click', () => {

    setActiveButton('about-btn');

    loadContent('about');
});


// Главная страница
loadContent('home');


// Работа с задачами
function initTasks() {

    const form =
        document.getElementById('task-form');

    const input =
        document.getElementById('task-input');

    const reminderForm =
        document.getElementById('reminder-form');

    const reminderText =
        document.getElementById('reminder-text');

    const reminderTime =
        document.getElementById('reminder-time');

    const list =
        document.getElementById('task-list');


    function loadTasks() {

        const tasks = JSON.parse(
            localStorage.getItem('tasks') || '[]'
        );

        list.innerHTML = '';

        tasks.forEach(task => {

            const li =
                document.createElement('li');

            let text = task.text;

            if (task.reminder) {

                const date =
                    new Date(task.reminder);

                text +=
                    `<br><small>
                        Напоминание:
                        ${date.toLocaleString()}
                    </small>`;
            }

            li.innerHTML = text;

            list.appendChild(li);
        });
    }


    function addTask(
        text,
        reminderTimestamp = null
    ) {

        const tasks = JSON.parse(
            localStorage.getItem('tasks') || '[]'
        );

        const newTask = {

            id: Date.now(),

            text: text,

            reminder: reminderTimestamp
        };

        tasks.push(newTask);

        localStorage.setItem(
            'tasks',
            JSON.stringify(tasks)
        );

        loadTasks();

        if (reminderTimestamp) {

            socket.emit('newReminder', {

                id: newTask.id,

                text: text,

                reminderTime: reminderTimestamp
            });

        } else {

            socket.emit('newTask', {

                text: text,

                timestamp: Date.now()
            });
        }
    }


    form.addEventListener(
        'submit',
        function(event) {

            event.preventDefault();

            const text =
                input.value.trim();

            if (text !== '') {

                addTask(text);

                input.value = '';
            }
        }
    );


    reminderForm.addEventListener(
        'submit',
        function(event) {

            event.preventDefault();

            const text =
                reminderText.value.trim();

            const datetime =
                reminderTime.value;

            if (text && datetime) {

                const timestamp =
                    new Date(datetime).getTime();

                if (timestamp > Date.now()) {

                    addTask(text, timestamp);

                    reminderText.value = '';

                    reminderTime.value = '';

                } else {

                    alert(
                        'Дата должна быть в будущем'
                    );
                }
            }
        }
    );

    loadTasks();
}


// Всплывающее сообщение
socket.on('taskAdded', task => {

    const notification =
        document.createElement('div');

    notification.textContent =
        `Новая задача: ${task.text}`;

    notification.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        background: #4a90e2;
        color: white;
        padding: 15px;
        border-radius: 5px;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {

        notification.remove();

    }, 3000);
});


// Push helper
function urlBase64ToUint8Array(base64String) {

    const padding =
        '='.repeat((4 - base64String.length % 4) % 4);

    const base64 =
        (base64String + padding)
            .replace(/\-/g, '+')
            .replace(/_/g, '/');

    const rawData = window.atob(base64);

    const outputArray =
        new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {

        outputArray[i] =
            rawData.charCodeAt(i);
    }

    return outputArray;
}


// Подписка
async function subscribeToPush() {

    const registration =
        await navigator.serviceWorker.ready;

    const subscription =
        await registration.pushManager.subscribe({

            userVisibleOnly: true,

            applicationServerKey:
                urlBase64ToUint8Array(
                    'BNXWeR65EW6JlJtuDcXCBKw3qcWBlAHBXpVxiTATYvqOAyvI5zAwkA3eq7b1tysFu3IjQLlJqF6e1vHPFNFqMIg'
                )
        });

    await fetch(
        'https://localhost:3001/subscribe',
        {

            method: 'POST',

            headers: {
                'Content-Type':
                    'application/json'
            },

            body: JSON.stringify(
                subscription
            )
        }
    );
}


// Отписка
async function unsubscribeFromPush() {

    const registration =
        await navigator.serviceWorker.ready;

    const subscription =
        await registration
            .pushManager
            .getSubscription();

    if (subscription) {

        await fetch(
            'https://localhost:3001/unsubscribe',
            {

                method: 'POST',

                headers: {
                    'Content-Type':
                        'application/json'
                },

                body: JSON.stringify({

                    endpoint:
                        subscription.endpoint
                })
            }
        );

        await subscription.unsubscribe();
    }
}


// SW
if ('serviceWorker' in navigator) {

    window.addEventListener(
        'load',
        async () => {

            try {

                await navigator
                    .serviceWorker
                    .register('/sw.js');

                console.log(
                    'SW зарегистрирован'
                );

                const enableBtn =
                    document.getElementById(
                        'enable-push'
                    );

                const disableBtn =
                    document.getElementById(
                        'disable-push'
                    );


                enableBtn.addEventListener(
                    'click',
                    async () => {

                        await Notification
                            .requestPermission();

                        await subscribeToPush();

                        enableBtn.style.display =
                            'none';

                        disableBtn.style.display =
                            'inline-block';
                    }
                );


                disableBtn.addEventListener(
                    'click',
                    async () => {

                        await unsubscribeFromPush();

                        disableBtn.style.display =
                            'none';

                        enableBtn.style.display =
                            'inline-block';
                    }
                );

            } catch (error) {

                console.log(error);
            }
        }
    );
}