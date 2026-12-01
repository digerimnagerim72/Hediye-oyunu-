# Hediye ile para oyunu

İzleyici TikTok'ta hediye atar, oyundaki para artar veya azalır.

Dosyalar:
- `index.html`: oyun (telefon dikey ekran)
- `server.js`: TikTok hediyelerini dinleyip oyuna ileten köprü
- `package.json`: gerekli paketler

## 1. Önce oyunu dene (köprü olmadan)

`index.html` dosyasını telefonda tarayıcıda aç ve adresin sonuna `?test=1` ekle.
Sağ altta test düğmeleri çıkar: +GG para ekler, −TikTok para siler.

## 2. Hediye ayarları

`index.html` içinde en üstteki `CFG` bölümü:
- `rules`: hangi hediye kaç para ekler veya siler. `name` TikTok'taki İngilizce hediye adıdır (GG, TikTok, Rose gibi).
- Listede olmayan hediyeler elmas başına `fallbackPerDiamond` kadar para ekler. 0 yaparsan yok sayılır.
- `start` başlangıç parası, `goal` hedef.

## 3. Gerçek yayınla bağlamak

Köprü bir sunucuda çalışmalı, telefon tek başına yapamaz. En kolay yol ücretsiz bir barındırma (ör. Render.com):

1. Bu üç dosyayı bir GitHub deposuna yükle.
2. Render'da "New > Web Service" ile depoyu seç. Build command: `npm install`, Start command: `npm start`.
3. Environment kısmına `TIKTOK_USER` = TikTok kullanıcı adın (başında @ olmadan) ekle.
4. Render'ın verdiği adresi telefonda Safari veya Chrome'da aç. Oyun gelir ve köprüye kendi bağlanır.
5. TikTok'ta canlı yayını başlat, ekran paylaşımı ile bu sayfayı yayına ver.

Yayın açık değilse köprü 15 saniyede bir yeniden dener, yayını açınca kendisi bağlanır.

Bilgisayarda denemek için: `npm install`, sonra `TIKTOK_USER=kullaniciadi npm start`, sonra `http://localhost:3000`.

## Bilmen gerekenler

- `tiktok-live-connector` resmi değil, TikTok'un kapalı arayüzünü kullanan bir topluluk kütüphanesi. TikTok bir şeyi değiştirirse bozulabilir, `npm install tiktok-live-connector@latest` ile güncellemek çoğu zaman çözer.
- Render'ın ücretsiz planı bir süre kullanılmayınca uyur, ilk açılış ~1 dakika sürebilir. Yayından önce sayfayı bir kez aç.
- İstersen köprüye şifre koy: Render'da `KEY` ortam değişkeni ekle ve oyun adresine `?user=kullaniciadi&key=sifren` ekle.
