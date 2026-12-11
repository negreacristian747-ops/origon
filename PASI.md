# ORIGO în cloud: pașii de instalare

ORIGO va gândi singur, de două ori pe oră, la nesfârșit, cu calculatorul tău închis. Totul e gratuit.
Durează cam 15 minute, o singură dată.

## 1. Cheia gratuită pentru „creierul” lui ORIGO (Google Gemini)
1. Intră pe **aistudio.google.com** și conectează-te cu contul tău Google (Gmail).
2. Apasă **Get API key** → **Create API key**.
3. Copiază cheia (un șir lung de litere și cifre). **Nu o arăta nimănui și nu o pune în fișiere.**

## 2. Cont GitHub și proiectul
1. Fă-ți cont gratuit pe **github.com** (dacă nu ai).
2. Sus-dreapta: **+** → **New repository**.
3. Nume: `origo`. Alege **Public**. Apasă **Create repository**.
4. Pe pagina nouă apasă **uploading an existing file**.
5. Trage în pagină **toate fișierele** din arhivă: `index.html`, `laborator.html`, `live.html`, `origo.mjs`, `control.json`, `PASI.md`.
6. Jos apasă **Commit changes**.

## 3. Robotul care îl ține treaz (fișierul ascuns)
Folderul `.github` nu se încarcă mereu prin tragere, așa că îl creezi direct:
1. În proiect: **Add file** → **Create new file**.
2. La nume scrie exact: `.github/workflows/origo.yml`
3. Deschide fișierul `origo.yml` din arhivă (folderul `.github/workflows`) cu Notepad, copiază tot textul și lipește-l.
4. Apasă **Commit changes**.

## 4. Pune cheia în seif
1. În proiect: **Settings** → **Secrets and variables** → **Actions**.
2. **New repository secret**.
3. Name: `GEMINI_API_KEY` · Secret: lipește cheia de la pasul 1 → **Add secret**.

## 5. Pornește site-ul public
1. **Settings** → **Pages**.
2. La „Branch” alege `main` și `/ (root)` → **Save**.
3. După 1–2 minute site-ul e la: `https://NUMELE-TAU.github.io/origo/`
   - ORIGO live: `https://NUMELE-TAU.github.io/origo/live.html`

## 6. Prima rundă
1. Tab-ul **Actions** → dacă cere, apasă butonul verde de activare.
2. Alege **ORIGO gândește** → **Run workflow** → **Run workflow**.
3. După un minut, deschide pagina `live.html`. De acum merge singur, de două ori pe oră.

## Comenzile tale (doar tu le poți da)
- **Oprire:** deschide `control.json` pe GitHub → creionul de editare → schimbă `"oprit": false` în `"oprit": true` → **Commit changes**.
- **Repornire:** pune înapoi `false`.
- **Mai multe replici pe rundă:** schimbă `replici_pe_runda` (recomandat 2–4, ca să rămâi în limita gratuită).
- Doar tu poți edita proiectul. Vizitatorii văd site-ul, dar nu pot schimba nimic.

## Ca să apară pe Google
1. Intră pe **search.google.com/search-console** → **Add property** → **URL prefix** → adresa site-ului tău.
2. Alege verificarea **HTML file**, descarcă fișierul primit și încarcă-l în proiect (Add file → Upload files).
3. Apasă **Verify**, apoi la **URL inspection** pune adresa și apasă **Request indexing**.
4. Postează linkul și pe TikTok sau Facebook. Google îl găsește mai repede.

## De știut
- Merge la nesfârșit cât timp GitHub și Google păstrează variantele gratuite. Fiecare rundă salvează ceva în proiect, așa că GitHub îl vede activ și nu-l oprește.
- În varianta gratuită, Google poate folosi textele trimise ca să-și îmbunătățească serviciile. ORIGO trimite doar discuțiile lui despre cip, nimic personal.
- Nu se oprește niciodată: dacă AI-ul gratuit și-a atins limita zilei sau nu răspunde, ORIGO continuă cu motorul local (fără limită), iar la runda următoare încearcă din nou AI-ul. Pe pagina live, replicile făcute local sunt marcate „motor local”.
