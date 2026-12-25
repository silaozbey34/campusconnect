require('dotenv').config({ quiet: true });

const crypto = require('crypto');
const express = require('express');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const SEED_FILE = path.join(__dirname, 'data', 'seed-events.json');
const EVENTS_FILE = path.join(DATA_DIR, 'events.json');
const REGISTRATIONS_FILE = path.join(DATA_DIR, 'registrations.json');

const CATEGORIES = ['Genel', 'Kariyer', 'Sosyal', 'Eğitim', 'Teknoloji'];
const DEFAULT_QUOTA = 50;
const SESSION_MS = 2 * 60 * 60 * 1000; // 2 saat

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Veri okuma ve yazma ---

const readData = (filePath) => {
    if (!fs.existsSync(filePath)) return [];
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
};

const writeData = (filePath, data) => {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

// İlk açılışta örnek etkinlikleri kopyalar
const prepareData = () => {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(EVENTS_FILE)) fs.copyFileSync(SEED_FILE, EVENTS_FILE);
    if (!fs.existsSync(REGISTRATIONS_FILE)) writeData(REGISTRATIONS_FILE, []);
};
prepareData();

// --- Yönetici oturumu ---

const sessions = new Map(); // anahtar -> bitiş zamanı

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest();
const passwordMatches = (value) =>
    Boolean(ADMIN_PASSWORD) && crypto.timingSafeEqual(sha256(value), sha256(ADMIN_PASSWORD));

const checkAdmin = (req, res, next) => {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (sessions.get(token) > Date.now()) return next();
    sessions.delete(token);
    res.status(401).json({ error: 'Oturum bulunamadı, lütfen giriş yapın.' });
};

// --- Yardımcılar ---

const withCount = (event, registrations) => ({
    ...event,
    registeredCount: registrations.filter((r) => r.eventId === event.id).length,
});

const isImageUrl = (value) => /^https?:\/\//.test(value) || /^\/img\/[\w-]+\.\w+$/.test(value);

// Yalnızca bilinen alanları alır; hata varsa { error } döndürür
const parseEvent = (body = {}) => {
    const text = (key) => String(body[key] ?? '').trim();
    const event = {
        title: text('title'),
        category: text('category') || 'Genel',
        date: text('date'),
        location: text('location'),
        description: text('description'),
        image: text('image'),
        quota: body.quota === undefined || body.quota === '' ? DEFAULT_QUOTA : Number(body.quota),
    };
    if (!event.title || !event.location || !event.description) {
        return { error: 'Başlık, konum ve açıklama zorunludur.' };
    }
    if (Number.isNaN(Date.parse(event.date))) return { error: 'Geçerli bir tarih girin.' };
    if (!CATEGORIES.includes(event.category)) return { error: 'Geçersiz kategori.' };
    if (!Number.isInteger(event.quota) || event.quota < 1) {
        return { error: 'Kontenjan en az 1 olmalıdır.' };
    }
    if (event.image && !isImageUrl(event.image)) return { error: 'Geçersiz görsel adresi.' };
    return { event };
};

// --- API: herkese açık ---

app.get('/api/events', (req, res) => {
    const registrations = readData(REGISTRATIONS_FILE);
    res.set('Cache-Control', 'no-store');
    res.json(readData(EVENTS_FILE).map((event) => withCount(event, registrations)));
});

app.get('/api/events/:id', (req, res) => {
    const event = readData(EVENTS_FILE).find((e) => e.id === Number(req.params.id));
    if (!event) return res.status(404).json({ error: 'Etkinlik bulunamadı.' });
    res.set('Cache-Control', 'no-store');
    res.json(withCount(event, readData(REGISTRATIONS_FILE)));
});

app.post('/api/register', (req, res) => {
    const eventId = Number(req.body?.eventId);
    const studentName = String(req.body?.studentName ?? '').trim();
    const studentNumber = String(req.body?.studentNumber ?? '').trim();
    if (!eventId || !studentName || !studentNumber) {
        return res.status(400).json({ error: 'Ad soyad ve öğrenci numarası zorunludur.' });
    }

    const event = readData(EVENTS_FILE).find((e) => e.id === eventId);
    if (!event) return res.status(404).json({ error: 'Etkinlik bulunamadı.' });

    const registrations = readData(REGISTRATIONS_FILE);
    const eventRegistrations = registrations.filter((r) => r.eventId === eventId);
    if (eventRegistrations.some((r) => r.studentNumber === studentNumber)) {
        return res.status(409).json({ error: 'Bu öğrenci numarası etkinliğe zaten kayıtlı.' });
    }
    if (eventRegistrations.length >= event.quota) {
        return res.status(409).json({ error: 'Etkinliğin kontenjanı dolu.' });
    }

    const registration = {
        id: Date.now(),
        eventId,
        studentName,
        studentNumber,
        registeredAt: new Date().toISOString(),
    };
    writeData(REGISTRATIONS_FILE, [...registrations, registration]);
    res.status(201).json(registration);
});

app.post('/api/login', (req, res) => {
    if (!passwordMatches(req.body?.password)) {
        return res.status(401).json({ error: 'Şifre hatalı.' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + SESSION_MS);
    res.json({ token });
});

// --- API: yalnızca yönetici ---

app.post('/api/logout', checkAdmin, (req, res) => {
    sessions.delete(req.headers.authorization.replace('Bearer ', ''));
    res.json({ message: 'Çıkış yapıldı.' });
});

app.post('/api/events', checkAdmin, (req, res) => {
    const { event, error } = parseEvent(req.body);
    if (error) return res.status(400).json({ error });
    const newEvent = { id: Date.now(), ...event };
    writeData(EVENTS_FILE, [...readData(EVENTS_FILE), newEvent]);
    res.status(201).json(newEvent);
});

app.put('/api/events/:id', checkAdmin, (req, res) => {
    const events = readData(EVENTS_FILE);
    const index = events.findIndex((e) => e.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ error: 'Etkinlik bulunamadı.' });
    const { event, error } = parseEvent(req.body);
    if (error) return res.status(400).json({ error });
    events[index] = { id: events[index].id, ...event };
    writeData(EVENTS_FILE, events);
    res.json(events[index]);
});

app.delete('/api/events/:id', checkAdmin, (req, res) => {
    const id = Number(req.params.id);
    const events = readData(EVENTS_FILE);
    if (!events.some((e) => e.id === id)) {
        return res.status(404).json({ error: 'Etkinlik bulunamadı.' });
    }
    writeData(EVENTS_FILE, events.filter((e) => e.id !== id));
    // Silinen etkinliğin kayıtları da silinir
    writeData(REGISTRATIONS_FILE, readData(REGISTRATIONS_FILE).filter((r) => r.eventId !== id));
    res.json({ message: 'Etkinlik silindi.' });
});

app.get('/api/registrations/:eventId', checkAdmin, (req, res) => {
    const eventId = Number(req.params.eventId);
    res.json(readData(REGISTRATIONS_FILE).filter((r) => r.eventId === eventId));
});

if (require.main === module) {
    if (!ADMIN_PASSWORD) {
        console.error('ADMIN_PASSWORD tanımlı değil. .env dosyasına ekleyin (README > Kurulum).');
        process.exit(1);
    }
    app.listen(PORT, () => console.log(`Sunucu çalışıyor: http://localhost:${PORT}`));
}

module.exports = app;
