# Blogify

React + Vite frontend va Vercel Functions backend bilan blog sayti.

## Kompyuterda ishga tushirish
Node.js 22 kerak.

```bash
npm install
npm run dev     # sayt va API birga ishlaydi
npm test        # API testlari
```
Lokal admin: `admin` / `admin123`. Ma'lumotlar `.data/db.json` faylida saqlanadi.

## GitHub'ga yuklash
github.com/new sahifasida bo'sh `blogify` repozitoriy oching (README qo'shmang), keyin loyiha papkasida:

```bash
git init
git add .
git commit -m "Blogify: frontend va backend"
git branch -M main
git remote add origin https://github.com/USERNAME/blogify.git
git push -u origin main
```

## Vercel'ga chiqarish
1. vercel.com → Add New → Project → `blogify` repozitoriyni import qiling (Framework: Vite) → Deploy.
2. Loyiha → Storage → Upstash Redis (bepul tarif) yarating va loyihaga ulang. `KV_REST_API_URL` va `KV_REST_API_TOKEN` o'zi qo'shiladi (prefiks qo'ymang).
3. Settings → Environment Variables:
   - `ADMIN_PASSWORD` — kamida 8 belgi
   - `AUTH_SECRET` — kamida 32 belgili tasodifiy matn
4. Deployments → oxirgi deploy → Redeploy.

## API
| Metod | Manzil | Kim |
|---|---|---|
| GET | `/api/posts` | hamma (faqat Published) |
| GET | `/api/posts/:id` | hamma; Draft faqat egasi va admin |
| GET | `/api/posts?mine=1` | kirgan foydalanuvchi |
| POST | `/api/posts` | kirgan foydalanuvchi |
| PUT | `/api/posts/:id` | egasi yoki admin |
| DELETE | `/api/posts/:id` | egasi yoki admin |
| POST | `/api/auth?action=signup` / `login` | hamma |
| GET | `/api/auth?action=me` | kirgan foydalanuvchi |

## Himoya
- Parollar scrypt bilan xeshlanadi, sessiya imzolangan token (24 soat).
- Login: 15 daqiqada 10 urinish; signup: 5 urinish.
- Ruxsatlar serverda tekshiriladi, kiritilgan ma'lumot validatsiya qilinadi.
