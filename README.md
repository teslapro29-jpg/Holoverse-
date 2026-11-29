# Holoverse Fluid

`hand-figure` loyihasidan mustaqil modul: mobil uchun WebGL2 GPU suyuqlik simulyatsiyasi. Hech qanday boshqa repo fayliga bog‘liq emas.

## Ishga tushirish
GitHub Pages yoqing (Settings → Pages → `main` / root), keyin `https://<user>.github.io/<repo>/` ni oching. Kamera va service worker uchun HTTPS shart.

## Qurilmada tekshirish (hali bajarilmagan)
1. Sahifa pastidagi HUD'da GPU nomi, FPS va sifat darajasi ko‘rinadi. Agar `rgba16fRenderable` false bo‘lsa, qurilma qo‘llab-quvvatlamaydi va sahifa buni yozadi.
2. Barmoq bilan suring. Sekin bo‘lsa, sifat o‘zi pasayadi (128 → 96 → 64).
3. "Qo‘l kamerasini yoqish" ni bosing. `?delegate=cpu` bilan GPU va CPU kuzatuvini solishtiring.

## Orqaga qaytarish
- Repo'ni o‘chirish yoki `holoverse/fluid/` papkasini olib tashlash yetarli.
- Service worker: DevTools → Application → Service Workers → Unregister (yoki `sw-fluid.js` ichida `V` versiyasini oshiring).

## Hali qilinmagan
RGBA8 zaxira formati, alohida `fluid.css`/`capabilities.js`/`quality.js` bo‘linishi, manifest, offline MediaPipe keshi.
