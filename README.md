# Ma'lumotnoma (CV) generatori — Next.js

Bitta sahifali veb-sayt: foydalanuvchi formani to'ldiradi, rasm yuklaydi va
davlat standarti bo'yicha tayyorlangan **A4 formatdagi Word (.docx)**
ma'lumotnomani yuklab oladi.

## Ishga tushirish

```bash
npm install
npm run dev
```

Keyin brauzerda **http://localhost:3000** manzilini oching.

## Qanday ishlaydi

- `app/page.js` — asosiy forma (shaxsiy ma'lumotlar, rasm, mehnat faoliyati
  va qarindoshlar — bularning oxirgi ikkitasi "+" tugmasi bilan istalgancha
  qator qo'shish/o'chirish imkoniyatiga ega).
- `app/api/generate/route.js` — forma ma'lumotlarini qabul qilib, `docx`
  kutubxonasi yordamida A4 formatdagi Word hujjatini serverda generatsiya
  qiladi va foydalanuvchiga to'g'ridan-to'g'ri yuklab beradi (fayl serverda
  saqlanmaydi).

Hujjat tuzilishi asl "MA'LUMOTNOMA" andozasiga mos:
1-sahifa — shaxsiy ma'lumotlar (rasm bilan) + mehnat faoliyati
2-sahifa — yaqin qarindoshlar jadvali

## Production uchun yig'ish

```bash
npm run build
npm start
```

## Deploy qilish

Loyihani eng oson [Vercel](https://vercel.com) orqali bepul joylashtirish
mumkin — GitHub'ga push qilib, Vercel'da import qilish kifoya (Next.js'ni
qo'shimcha sozlashsiz taniydi).

## Texnik eslatmalar

- Rasm o'lchamlari (JPG/PNG) hujjat ichida avtomatik nisbatini saqlagan
  holda ID-rasm o'lchamiga moslab kichraytiriladi/kattalashtiriladi —
  cho'zilib ketmaydi.
- Barcha jadval ustunlari A4 sahifa kengligiga (9906 twips, 1 sm chekka
  bilan) aniq mos hisoblangan — Word va Google Docs'da bir xil ko'rinadi.
- Test: `app/api/generate/route.js` mantig'i LibreOffice orqali PDF'ga
  aylantirib tekshirilgan — xatosiz, 2 sahifali chiqadi.
