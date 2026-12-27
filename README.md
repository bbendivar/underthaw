# Underthaw

Buzun altındaki donmuş şehre inip hâlâ yanan bir çekirdeği çalmaya çalıştığın, tek kişilik bir gizlilik ve kaçış oyunu. Tarayıcıda çalışır.

## Oyna

`index.html` dosyasını indirip aç. Kurulum gerekmez. Klavye ve fare gerekir.

## Nasıl oynanır

Salonun kapısı üç ısı kilidiyle kapalı. Kilitleri közünle ısıtıp aç, çekirdeği al, halata dön.

| Tuş | İş |
|---|---|
| WASD, Shift, C, Boşluk | yürü, koş, eğil, atla |
| Sol tık (basılı) | közle ısıt: kapı erit, kilit aç, yere bakarken buzu çökert |
| Sağ tık ya da F | yem at; çekirdeği taşırken yere bırak |
| E | al, oku, ocak yak, ipe tutun |
| M | harita |

Mavi nöbetçiler görür, mor olanlar duyar, beyazlar sen bakmazken yürür. Ocaklar hem ısıtır hem kayıt noktasıdır. Odalardaki dört not sonu değiştirir.

## Geliştirme

```
npm install
npm run build
```

Oyunun kodu `oyun.js`, arayüzü `kabuk.html`. `index.html` bunlardan üretilir, elle değiştirme.

## Kullanılan işler

- İnsan modelleri ve hareketler: Microsoft Rocketbox (MIT)
- El modelleri: WebXR Input Profiles (MIT)
- Çizim: three.js (MIT)

Lisans metinleri `assets/` klasöründe.
