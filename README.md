# Pagewise

TCF, DELF, IELTS va SAT uchun uch tildagi tayyorgarlik kundaligi. Imtihonni tanlang, natijalarni kiriting va imtihon sanasigacha mashg‘ulot rejasini tuzing. Har bir imtihonning tarixi va rejasi saqlanadi.

## Ishga tushirish

Node.js 24 ishlating.

```sh
npm ci
npm run dev
```

Vite va API bir manzilda ishlaydi. Ishlab chiqarish rejimida saytni yig‘ib, Node serverini ishga tushiring.

```sh
npm run build
npm start
```

Standart port 3000. Server `PORT` va `DATABASE_PATH` muhit o‘zgaruvchilarini qabul qiladi. Mahalliy baza fayli `data/progress.sqlite`. Testlarni `npm test` bilan bajaring.

## Saqlash

`GET /api/workspace` sessiya uchun ma’lumotlarni qaytaradi. `PUT /api/workspace` ma’lumotlar va versiya raqamini qabul qiladi. Ball va vazifa holati bitta operatsiyada saqlanadi. Ikki oynada bir vaqtda tahrir qilinsa, server eskirgan versiyaga 409 qaytaradi.

Brauzerda sessiyani ochish uchun HttpOnly cookie saqlanadi. Shu brauzer va manzil orqali qayta kirganda server bazadagi yozuvlarni yuklaydi. Boshqa qurilmaga o‘tish yoki cookie fayllarini tozalashdan oldin **Ma’lumotlar** bo‘limidan JSON nusxasini oling. Eski manzilda avvalgi TCF yozuvlari ilk kirishda APIga ko‘chiriladi. Eski JSON nusxasini ham import qilish mumkin.

## Reja va hisob

Rejada imtihonning mahalliy sanasi va soati, vaqt mintaqasi, kunlik boshlanish soati hamda mashg‘ulot davomiyligi saqlanadi. Reja bugundan imtihon arafasigacha tuziladi. Eski rejaga soat kiritilmagan bo‘lsa, ko‘chirishda imtihon uchun 09:00 va tayyorgarlik uchun 18:00 qabul qilinadi.

TCF bo‘limlarida 699 yoki 20 ballik shkala qo‘llanadi. DELF uchun to‘rt bo‘lim bo‘yicha jami 100 ball, IELTS uchun to‘rt bandning yaxlitlangan o‘rtachasi, SAT uchun ikki bo‘lim bo‘yicha jami 1600 ball ko‘rsatiladi. Umumiy taxmin har bir bo‘limning so‘nggi shkala bo‘yicha kiritilgan natijasidan hisoblanadi. To‘g‘ri javoblar asosidagi mashqlar foizda ko‘rsatiladi.

- [TCF nomzodlar qo‘llanmasi](https://www.france-education-international.fr/document/manuel-candidat-tcf-en)
- [DELF baholash mezonlari](https://www.france-education-international.fr/en/diplome/delf-tout-public/niveau-b2)
- [IELTS baholash](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail)
- [SAT baholash](https://satsuite.collegeboard.org/scores/what-scores-mean)

## Render’da chiqarish

GitHub repozitoriysini Render’da Blueprint sifatida oching. `render.yaml` Node web-servis va SQLite uchun 1 GB doimiy diskni belgilaydi. Xizmat pulli. Baza `/var/data/progress.sqlite` manzilida saqlanadi. Disk biriktirilgan servisda qayta deploy qilinganda ma’lumotlar saqlanadi. [Render doimiy disklari](https://render.com/docs/disks)
