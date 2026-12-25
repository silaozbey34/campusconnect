# CampusConnect

Kampüs etkinliklerini listeleyen, öğrencilerden kayıt alan ve yöneticiye etkinlik yönetimi sunan full-stack web uygulaması.

![Ana sayfa](images/ana-sayfa.png)

## Özellikler

**Öğrenci**
- Etkinlikleri kategori, tarih, konum ve doluluk bilgisiyle görür
- Ad soyad ve öğrenci numarasıyla kaydolur
- Aynı etkinliğe ikinci kez ya da dolu kontenjana kaydolamaz

**Yönetici**
- Şifreyle giriş yapar
- Etkinlik ekler, düzenler ve siler
- Her etkinliğin katılımcı listesini görür

![Yönetim paneli](images/yonetim-paneli.png)

## Teknolojiler

Node.js, Express.js, JavaScript, HTML, CSS. Veriler JSON dosyalarında tutulur.

## Kurulum

Node.js 18 veya üzeri gerekir.

```bash
git clone https://github.com/silaozbey34/campusconnect.git
cd campusconnect
npm install
```

Proje klasöründe `.env` adlı bir dosya oluşturup yönetici şifresini belirleyin:

```
ADMIN_PASSWORD=kendi-sifreniz
```

Uygulamayı başlatın ve tarayıcıda `http://localhost:3000` adresini açın:

```bash
npm start
```

## API

| Yöntem | Adres | Açıklama | Yetki |
|---|---|---|---|
| GET | `/api/events` | Etkinlikleri listeler | Herkes |
| GET | `/api/events/:id` | Tek etkinliği getirir | Herkes |
| POST | `/api/register` | Etkinliğe kaydeder | Herkes |
| POST | `/api/login` | Yönetici oturumu açar | Herkes |
| POST | `/api/logout` | Oturumu kapatır | Yönetici |
| POST | `/api/events` | Etkinlik ekler | Yönetici |
| PUT | `/api/events/:id` | Etkinliği günceller | Yönetici |
| DELETE | `/api/events/:id` | Etkinliği ve kayıtlarını siler | Yönetici |
| GET | `/api/registrations/:eventId` | Katılımcıları listeler | Yönetici |

## Güvenlik

- Yönetici şifresi kodda değil, `.env` dosyasında tutulur
- Girişte 2 saat geçerli rastgele bir oturum anahtarı verilir
- Gelen veriler sunucuda doğrulanır, ekrana yazılan metinler HTML olarak çalıştırılmaz
- Öğrenci kayıtları GitHub'a yüklenmez

## Testler

```bash
npm test
```

Giriş, yetki, veri doğrulama, etkinlik işlemleri ve kontenjan kuralları test edilir.

## Not

Web tasarımı dersi için hazırlanmış bir öğrenci projesidir. Üniversitenin resmî sitesi değildir, etkinlikler örnektir.

## Geliştiren

Sıla Özbey
