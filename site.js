// Menu on small screens
const menuButton = document.querySelector('.mobile-menu-btn');
const menu = document.querySelector('.nav-links');
menuButton.addEventListener('click', () => {
    const open = menu.classList.toggle('active');
    menuButton.setAttribute('aria-expanded', open);
});

// Getting started: choose how to install
const tabs = [...document.querySelectorAll('.install-tab')];
for (const tab of tabs) {
    tab.addEventListener('click', () => {
        for (const other of tabs) {
            const selected = other === tab;
            other.classList.toggle('active', selected);
            other.setAttribute('aria-pressed', selected);
            document.getElementById(`tab-${other.dataset.tab}`).classList.toggle('active', selected);
        }
    });
}

// Landing page: encrypt a login right here, and open it again
const vault = document.getElementById('vault');
if (vault) {
    const byId = (id) => document.getElementById(id);
    const open = byId('vault-open');
    const locked = byId('vault-locked');
    const message = byId('demo-message');
    const key = byId('demo-key');
    const base64 = (bytes) => btoa(String.fromCharCode(...bytes));
    let file = null;

    const deriveKey = async (password, salt) => {
        const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey(
            { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
            material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
        );
    };

    const show = (isLocked) => {
        vault.classList.toggle('is-locked', isLocked);
        open.inert = isLocked;
        locked.inert = !isLocked;
    };

    open.addEventListener('submit', async (event) => {
        event.preventDefault();
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const nonce = crypto.getRandomValues(new Uint8Array(12));
        const login = JSON.stringify([{
            service: byId('demo-service').value,
            username: byId('demo-username').value,
            password: byId('demo-password').value,
        }]);
        const data = new Uint8Array(await crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: nonce }, await deriveKey(byId('demo-master').value, salt), new TextEncoder().encode(login)
        ));
        file = { salt, nonce, data };
        byId('demo-file').textContent = JSON.stringify(
            { salt: base64(salt), nonce: base64(nonce), data: base64(data) }, null, 2
        );
        // Gone from the page as well: only the file is left
        for (const id of ['demo-service', 'demo-username', 'demo-password', 'demo-master']) byId(id).value = '';
        message.textContent = '';
        key.value = '';
        show(true);
        key.focus({ preventScroll: true });
    });

    locked.addEventListener('submit', async (event) => {
        event.preventDefault();
        message.textContent = '';
        const password = key.value;
        try {
            const plain = await crypto.subtle.decrypt(
                { name: 'AES-GCM', iv: file.nonce }, await deriveKey(password, file.salt), file.data
            );
            const [login] = JSON.parse(new TextDecoder().decode(plain));
            byId('demo-service').value = login.service;
            byId('demo-username').value = login.username;
            byId('demo-password').value = login.password;
            byId('demo-master').value = password;
            show(false);
            byId('demo-lock').focus({ preventScroll: true });
        } catch {
            message.textContent = 'Wrong master password. The file stays locked.';
            key.select();
        }
    });

    byId('demo-generate').addEventListener('click', () => {
        const characters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*()-_=+?';
        // Throw away numbers that would make some characters more likely than others
        const limit = 256 - (256 % characters.length);
        let password = '';
        while (password.length < 20) {
            const [number] = crypto.getRandomValues(new Uint8Array(1));
            if (number < limit) password += characters[number % characters.length];
        }
        byId('demo-password').value = password;
    });
}
