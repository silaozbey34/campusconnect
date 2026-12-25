const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Testler geçici klasörde çalışır, gerçek kayıtlara dokunmaz
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campusconnect-'));
process.env.DATA_DIR = dataDir;
process.env.ADMIN_PASSWORD = 'test-sifresi';
const app = require('../server');

let server;
let base;
let token;

const call = async (method, url, body, auth) => {
    const res = await fetch(base + url, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(auth && { Authorization: `Bearer ${auth}` }),
        },
        body: body && JSON.stringify(body),
    });
    return { status: res.status, data: await res.json() };
};

const sample = {
    title: 'Deneme Etkinliği',
    category: 'Eğitim',
    date: '2027-03-01T10:00',
    location: 'Derslik 1',
    description: 'Test için oluşturuldu.',
    quota: 1,
};

before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}/api`;
    token = (await call('POST', '/login', { password: 'test-sifresi' })).data.token;
});

after(() => {
    server.close();
    fs.rmSync(dataDir, { recursive: true });
});

test('etkinlikler kayıt sayısıyla listelenir', async () => {
    const { status, data } = await call('GET', '/events');
    assert.equal(status, 200);
    assert.ok(data.length > 0);
    assert.equal(data[0].registeredCount, 0);
});

test('yanlış şifreyle giriş yapılamaz', async () => {
    assert.equal((await call('POST', '/login', { password: 'yanlis' })).status, 401);
});

test('oturum olmadan etkinlik eklenemez ve katılımcılar görülemez', async () => {
    assert.equal((await call('POST', '/events', sample)).status, 401);
    assert.equal((await call('GET', '/registrations/1')).status, 401);
});

test('eksik bilgiyle etkinlik eklenemez', async () => {
    assert.equal((await call('POST', '/events', { ...sample, title: '' }, token)).status, 400);
    assert.equal((await call('POST', '/events', { ...sample, quota: 0 }, token)).status, 400);
});

test('etkinlik eklenir, güncellenir, kayıt alır ve silinir', async () => {
    const created = await call('POST', '/events', sample, token);
    assert.equal(created.status, 201);
    const { id } = created.data;

    const updated = await call('PUT', `/events/${id}`, { ...sample, title: 'Yeni Başlık' }, token);
    assert.equal(updated.data.title, 'Yeni Başlık');

    const student = { eventId: id, studentName: 'Test Öğrenci', studentNumber: '1' };
    assert.equal((await call('POST', '/register', student)).status, 201);
    // Aynı numara ikinci kez, farklı numara dolu kontenjana kaydolamaz
    assert.equal((await call('POST', '/register', student)).status, 409);
    assert.equal((await call('POST', '/register', { ...student, studentNumber: '2' })).status, 409);
    assert.equal((await call('GET', `/registrations/${id}`, null, token)).data.length, 1);

    assert.equal((await call('DELETE', `/events/${id}`, null, token)).status, 200);
    assert.equal((await call('GET', `/events/${id}`)).status, 404);
    assert.equal((await call('GET', `/registrations/${id}`, null, token)).data.length, 0);
});

test('çıkış yapılınca oturum kapanır', async () => {
    assert.equal((await call('POST', '/logout', null, token)).status, 200);
    assert.equal((await call('GET', '/registrations/1', null, token)).status, 401);
});
