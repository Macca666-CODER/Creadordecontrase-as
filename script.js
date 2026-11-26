const $ = (id) => document.getElementById(id);

const sets = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{};:,.<>?'
};

function randomIndex(max) {
    if (window.crypto?.getRandomValues) {
        const limit = Math.floor(4294967296 / max) * max;
        const value = new Uint32Array(1);
        do { window.crypto.getRandomValues(value); } while (value[0] >= limit);
        return value[0] % max;
    }
    return Math.floor(Math.random() * max);
}

function randomFrom(value) {
    return value[randomIndex(value.length)];
}

function getPool() {
    let pool = '';
    Object.keys(sets).forEach((key) => {
        if ($(key).checked) pool += sets[key];
    });
    if ($('ambiguous').checked) pool = pool.replace(/[Il1O0o]/g, '');
    return pool;
}

function generatePassword() {
    let pool = getPool();
    if (!pool) {
        $('lowercase').checked = true;
        pool = sets.lowercase;
    }

    const length = Number($('lengthRange').value);
    const selected = Object.keys(sets).filter((key) => $(key).checked);
    let password = '';

    selected.forEach((key) => {
        let chars = sets[key];
        if ($('ambiguous').checked) chars = chars.replace(/[Il1O0o]/g, '');
        if (chars) password += randomFrom(chars);
    });

    while (password.length < length) password += randomFrom(pool);
    password = password.split('').map((char, index) => ({ char, sort: randomIndex(100000) })).sort((a, b) => a.sort - b.sort).map(({ char }) => char).join('').slice(0, length);

    $('passwordOutput').value = password;
    updateStrength(password, pool);
}

function updateStrength(password, pool) {
    const entropy = Math.round(password.length * Math.log2(Math.max(pool.length, 1)));
    $('entropy').textContent = `~ ${entropy} bits`;

    let score = 0;
    if (password.length >= 10) score++;
    if (password.length >= 16) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;

    const labels = ['Débil', 'Regular', 'Fuerte', 'Muy fuerte', 'Máxima'];
    const label = labels[Math.min(score, 4)];
    $('strengthLabel').textContent = label;

    const active = Math.max(1, Math.min(4, score));
    document.querySelectorAll('.strength-bars i').forEach((bar, index) => bar.classList.toggle('active', index < active));

    if (entropy < 45) $('crackTime').textContent = 'Minutos';
    else if (entropy < 65) $('crackTime').textContent = 'Años';
    else if (entropy < 90) $('crackTime').textContent = 'Milenios';
    else $('crackTime').textContent = 'Siglos';
}

function updateRange() {
    const range = $('lengthRange');
    const value = Number(range.value);
    $('lengthOutput').value = value;
    const percent = ((value - Number(range.min)) / (Number(range.max) - Number(range.min))) * 100;
    range.style.background = `linear-gradient(90deg,var(--cyan) 0 ${percent}%,rgba(255,255,255,.09) ${percent}% 100%)`;
}

async function copyPassword() {
    try {
        await navigator.clipboard.writeText($('passwordOutput').value);
    } catch {
        $('passwordOutput').select();
        document.execCommand('copy');
    }
    const toast = $('toast');
    toast.classList.add('show');
    clearTimeout(copyPassword.timer);
    copyPassword.timer = setTimeout(() => toast.classList.remove('show'), 1800);
}

$('lengthRange').addEventListener('input', () => { updateRange(); generatePassword(); });
['uppercase', 'lowercase', 'numbers', 'symbols', 'ambiguous'].forEach((id) => $(id).addEventListener('change', generatePassword));
$('generateButton').addEventListener('click', generatePassword);
$('copyButton').addEventListener('click', copyPassword);

updateRange();
generatePassword();
