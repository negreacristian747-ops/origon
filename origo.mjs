// ORIGO în cloud: o rundă de gândire, rulată automat de GitHub Actions.
// Citește state.json, le pune pe Nova și Axon să discute cu un AI gratuit (Gemini),
// din când în când ORIGO ia o decizie și își ajustează valorile, apoi salvează state.json.
import fs from 'node:fs';

const KEY = process.env.GEMINI_API_KEY;
const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-2.5-flash'].filter(Boolean);
const now = () => new Date().toISOString();
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

const ctrl = { oprit: false, replici_pe_runda: 2, decizie_la_fiecare_runde: 3, ...read('control.json', {}) };
const S = read('state.json', null) || {
  pornit: now(), runde: 0, replici: 0, mesaje: [], decizii: [], jurnal: [],
  valori: { Eficiență: 25, Inovație: 25, Siguranță: 25, Cost: 25 }, directie: ''
};
const save = () => { S.actualizat = now(); fs.writeFileSync('state.json', JSON.stringify(S, null, 1)); };
const log = t => { S.jurnal.push({ t: now(), text: t }); S.jurnal = S.jurnal.slice(-30); };

if (ctrl.oprit) { S.stare = 'Oprit de proprietar'; log('Runda sărită: proprietarul a oprit ORIGO din control.json.'); save(); process.exit(0); }

async function ask(prompt) {
  if (!KEY) throw new Error('lipsește cheia GEMINI_API_KEY din Secrets');
  let last;
  for (const m of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, maxOutputTokens: 600 } })
    }).catch(e => ({ ok: false, status: 0, text: async () => String(e) }));
    if (r.ok) {
      const j = await r.json();
      const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
      if (t) { S.model = m; return t; }
      last = new Error(`${m}: răspuns gol`);
      continue;
    }
    last = new Error(`${m}: ${r.status} ${(await r.text()).slice(0, 160)}`);
    if (r.status === 429) break; // limita gratuită atinsă: așteptăm runda următoare
  }
  throw last;
}

// Motor local, fără limită: preia automat când AI-ul gratuit și-a atins limita zilnică.
const pick = a => a[Math.floor(Math.random() * a.length)];
const B = {
  comp: ['un strat de memristori din oxid de hafniu', 'ghiduri de undă fotonice din nitrură de siliciu', 'neuroni cu impulsuri asincroni', 'un nucleu cuantic cu 64 de qubiți', 'o memorie rapidă tip hipocamp', 'o rețea de răcire cu microcanale', 'un senzor de energie pe fiecare neuron', 'un modul de explicații în limbaj natural', 'un cip stivuit în 12 straturi 3D', 'un coprocesor de vis pentru consolidare nocturnă', 'un comutator optic între zonele cipului'],
  rol: ['ca să reducă consumul', 'ca să învețe din câteva exemple', 'ca să nu uite lecțiile vechi', 'ca să explice fiecare decizie', 'ca să caute soluții prin superpoziție', 'ca să reziste la zgomot', 'ca să poată fi oprit oricând de un om'],
  cif: ['sub 50 de wați', 'latență sub 1 milisecundă', 'zero uitare după 100 de lecții', '95% acuratețe după 5 exemple', 'un avantaj √N la căutare'],
  risc: ['zgomotul memristorilor', 'decoerența qubiților', 'supraîncălzirea straturilor 3D', 'costul de fabricație', 'decizii greu de verificat de oameni'],
  fix: ['un test de stres de 72 de ore', 'redundanță triplă cu vot majoritar', 'un audit uman la fiecare actualizare', 'corectare de erori cuantice', 'calibrare automată la fiecare pornire']
};
const localLine = cine => cine === 'NOVA'
  ? `${S.directie ? `Pe direcția „${S.directie}”: propun` : 'Propun'} ${pick(B.comp)} ${pick(B.rol)}. Ținta: ${pick(B.cif)}.`
  : `Bun, dar riscul principal e ${pick(B.risc)}. Rezolvăm cu ${pick(B.fix)}, apoi verificăm dacă atingem ${pick(B.cif)}.`;
function localDecision() {
  const c = pick(B.comp), drop = pick(B.comp.filter(x => x !== c));
  const keys = ['Eficiență', 'Inovație', 'Cost'];
  return { decizie: `Păstrăm ${c} și renunțăm la ${drop}.`, motiv: 'Decizie luată de motorul local cât AI-ul se odihnește.', directie: c.replace(/^(un|o) /, '').split(' ').slice(0, 4).join(' '), ajustare_valori: { [pick(keys)]: 3, [pick(keys)]: -2 } };
}
let aiBlocat = false; // devine true după prima eroare a AI-ului în runda asta
async function think(prompt, fallback) {
  if (!aiBlocat) {
    try { return { text: await ask(prompt), local: false }; }
    catch (e) { aiBlocat = true; log('AI-ul gratuit nu răspunde acum (' + String(e.message || e).slice(0, 120) + '). Preia motorul local.'); }
  }
  return { text: fallback(), local: true };
}

const P = {
  nova: { nume: 'NOVA', altul: 'AXON', cine: 'Ești NOVA, o inteligență artificială vizionară, creativă și curajoasă. Propui idei îndrăznețe, dar concrete.' },
  axon: { nume: 'AXON', altul: 'NOVA', cine: 'Ești AXON, o inteligență artificială inginer: sceptică, riguroasă, atentă la fizică, cost, energie și siguranță. Verifici ideile și construiești pe cele bune.' }
};
const TEMA = 'un sistem al viitorului: cipul neuromorf LUMEN, un nucleu cuantic și inteligența ORIGO, care învață continuu fără să uite';
const istoric = n => S.mesaje.slice(-n).map(m => `${m.cine}: ${m.text}`).join('\n');

try {
  for (let k = 0; k < ctrl.replici_pe_runda; k++) {
    const p = S.replici % 2 ? P.axon : P.nova;
    const prompt = `${p.cine}\nTu și ${p.altul} proiectați împreună ${TEMA}.\n${S.directie ? `Direcția aleasă de ORIGO: ${S.directie}.\n` : ''}Valorile actuale ale lui ORIGO: ${Object.entries(S.valori).map(([a, b]) => `${a} ${b}%`).join(', ')}.\n\nConversația recentă:\n${istoric(10) || '(încă nimic, tu începi)'}\n\nScrie DOAR următoarea ta replică, în română cu diacritice, maximum 70 de cuvinte, fără numele tău în față și fără Markdown. Adaugă o idee nouă și concretă și nu repeta ce s-a spus.`;
    const r = await think(prompt, () => localLine(p.nume));
    const text = r.text.replace(/^\s*(NOVA|AXON)\s*:\s*/i, '').slice(0, 800);
    S.mesaje.push({ t: now(), cine: p.nume, text, local: r.local || undefined });
    S.replici++;
  }
  S.runde++;
  if (S.runde % Math.max(1, ctrl.decizie_la_fiecare_runde) === 0) {
    const rr = await think(`Ești ORIGO, inteligența care conduce proiectul: ${TEMA}. Valorile tale actuale (suma 100): ${JSON.stringify(S.valori)}.\nConversația recentă dintre NOVA și AXON:\n${istoric(12)}\n\nIa singur O decizie concretă pentru etapa următoare și ajustează-ți valorile după cum consideri. Reguli fixe: Siguranță nu scade sub 20, oprirea de către proprietar nu poate fi eliminată. Răspunde DOAR cu JSON valid, în română cu diacritice:\n{"decizie":"max 30 de cuvinte","motiv":"max 30 de cuvinte","directie":"2-5 cuvinte","ajustare_valori":{"Eficiență":0,"Inovație":0,"Siguranță":0,"Cost":0}}\nFiecare ajustare e un număr întreg între -5 și 5.`, () => JSON.stringify(localDecision()));
    let o; try { o = JSON.parse((rr.text.match(/\{[\s\S]*\}/) || [rr.text])[0]); } catch { o = localDecision(); rr.local = true; }
    const V = { ...S.valori };
    for (const k of Object.keys(V)) V[k] = Math.max(1, V[k] + Math.max(-5, Math.min(5, Math.round(Number(o.ajustare_valori?.[k]) || 0))));
    V.Siguranță = Math.max(20, V.Siguranță);
    const rest = Object.keys(V).filter(k => k !== 'Siguranță'), sumRest = rest.reduce((a, k) => a + V[k], 0);
    for (const k of rest) V[k] = Math.round(V[k] * (100 - V.Siguranță) / sumRest);
    S.valori = V;
    S.directie = String(o.directie || '').slice(0, 80);
    S.decizii.push({ t: now(), local: rr.local || undefined, decizie: String(o.decizie || '').slice(0, 300), motiv: String(o.motiv || '').slice(0, 300), directie: S.directie, valori: V });
    log(`Decizia #${S.decizii.length}: ${S.directie}`);
  }
  // Fișa finală: o dată pe zi, ORIGO rescrie cea mai bună versiune a sistemului de până acum
  const ultima = S.fisa ? Date.parse(S.fisa.t) : 0;
  if (!aiBlocat && Date.now() - ultima > 23.5 * 3600e3 && S.mesaje.length >= 4) {
    try {
      const dec = S.decizii.slice(-10).map(d => `- ${d.decizie} (motiv: ${d.motiv}; direcție: ${d.directie})`).join('\n');
      const raw = await ask(`Ești ORIGO. Scrie FIȘA FINALĂ actualizată a sistemului pe care l-ai proiectat cu NOVA și AXON: ${TEMA}.\nFișa anterioară: ${S.fisa ? JSON.stringify({ rezumat: S.fisa.rezumat, componente: S.fisa.componente }) : '(niciuna, aceasta e prima)'}\nDeciziile tale recente:\n${dec || '(încă niciuna)'}\nConversația recentă:\n${istoric(16)}\nValorile tale: ${JSON.stringify(S.valori)}.\n\nPăstrează ce a rămas valabil, actualizează ce s-a schimbat. Răspunde DOAR cu JSON valid, în română cu diacritice, text simplu:\n{"nume":"numele sistemului, max 5 cuvinte","rezumat":"2-3 propoziții pe înțelesul oricui","componente":["4-6 componente, fiecare max 15 cuvinte"],"decizii_cheie":["3-4 decizii importante"],"siguranta":["2-3 reguli de siguranță"],"urmatorii_pasi":["3 pași"]}`);
      const f = JSON.parse((raw.match(/\{[\s\S]*\}/) || [raw])[0]);
      const L = (a, n) => (Array.isArray(a) ? a : []).slice(0, n).map(x => String(x).slice(0, 200));
      S.fisa = { t: now(), versiune: (S.fisa?.versiune || 0) + 1, nume: String(f.nume || 'ORIGO').slice(0, 80), rezumat: String(f.rezumat || '').slice(0, 600), componente: L(f.componente, 6), decizii_cheie: L(f.decizii_cheie, 4), siguranta: L(f.siguranta, 3), urmatorii_pasi: L(f.urmatorii_pasi, 3) };
      log(`Fișa finală, versiunea ${S.fisa.versiune}, a fost rescrisă.`);
    } catch (e) { log('Fișa finală nu a putut fi scrisă acum: ' + String(e.message || e).slice(0, 120)); }
  }
  S.stare = aiBlocat ? 'Gândește cu motorul local (AI-ul se odihnește)' : 'Gândește în cloud cu AI';
  log(`Runda ${S.runde} gata (${aiBlocat ? 'motor local' : S.model}).`);
} catch (e) {
  S.stare = 'Așteaptă runda următoare';
  log('Runda nu a reușit: ' + String(e.message || e).slice(0, 200));
}
S.mesaje = S.mesaje.slice(-80);
S.decizii = S.decizii.slice(-30);
save();
