# ORIGO pe un calculator cuantic real (IBM Quantum).
# 1) ORIGO (AI-ul Gemini) alege un experiment dintr-un meniu sigur: grover, bell, ghz, superpozitie.
# 2) Robotul construiește circuitul și îl rulează pe simulator (gratuit, nelimitat).
# 3) O dată pe zi, dacă există cheia IBM, trimite circuitul pe un procesor cuantic IBM real.
#    Jobul poate sta la coadă ore întregi, așa că rezultatul e cules la o rundă următoare.
# Codul scris de AI NU se execută niciodată: AI-ul alege doar parametri, validați strict.
import json, math, os, random, re, datetime, urllib.request

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")

def read(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default

S = read("state.json", {})
ctrl = {"oprit": False, "cuantic_real": True, "max_rulari_reale_pe_luna": 20, **read("control.json", {})}
Q = S.setdefault("cuantic", {"experimente": [], "job_activ": None, "rulari_reale": [], "jurnal": []})
Q.setdefault("jurnal", [])
Q.setdefault("rulari_reale", [])

def log(t):
    Q["jurnal"].append({"t": now(), "text": t[:300]})
    Q["jurnal"] = Q["jurnal"][-20:]

def save():
    S["cuantic"] = Q
    with open("state.json", "w", encoding="utf-8") as f:
        json.dump(S, f, ensure_ascii=False, indent=1)

if ctrl.get("oprit"):
    log("Laborator cuantic oprit de proprietar.")
    save()
    raise SystemExit(0)

# ---------- 1. ORIGO alege experimentul ----------
MENIU = ["grover", "bell", "ghz", "superpozitie"]

def gemini(prompt):
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        return None
    for model in [os.environ.get("GEMINI_MODEL"), "gemini-3.1-flash-lite", "gemini-flash-lite-latest", "gemini-flash-latest", "gemini-2.5-flash"]:
        if not model:
            continue
        try:
            req = urllib.request.Request(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                data=json.dumps({"contents": [{"role": "user", "parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.8, "maxOutputTokens": 300}}).encode(),
                headers={"content-type": "application/json", "x-goog-api-key": key})
            with urllib.request.urlopen(req, timeout=40) as r:
                j = json.load(r)
            return "".join(p.get("text", "") for p in j["candidates"][0]["content"]["parts"])
        except urllib.error.HTTPError as e:
            if e.code == 429:
                return None
        except Exception:
            pass
    return None

def alege():
    rec = Q["experimente"][-5:]
    istoric = "\n".join(f"- {e['tip']} pe {e['qubiti']} qubiți, scor {e.get('scor_sim')}" for e in rec) or "(niciunul)"
    raw = gemini(
        "Ești ORIGO, o inteligență care proiectează experimente pe un calculator cuantic real. "
        f"Direcția ta actuală: {S.get('directie') or 'nealeasă'}. Experimentele tale recente:\n{istoric}\n\n"
        "Alege URMĂTORUL experiment din meniul: grover (găsește o soluție ascunsă), bell (doi qubiți încâlciți), "
        "ghz (mai mulți qubiți încâlciți), superpozitie (toate stările deodată). "
        "Răspunde DOAR cu JSON: {\"tip\":\"grover|bell|ghz|superpozitie\",\"qubiti\":2,\"tinta\":\"10\",\"motiv\":\"max 25 de cuvinte, în română\"} "
        "unde qubiti e 2 sau 3, iar tinta (doar pentru grover) e un șir de 0 și 1 cu exact atâtea cifre câți qubiți.")
    try:
        o = json.loads(re.search(r"\{[\s\S]*\}", raw or "").group(0))
    except Exception:
        o = {}
    tip = o.get("tip") if o.get("tip") in MENIU else random.choice(MENIU)
    n = o.get("qubiti") if o.get("qubiti") in (2, 3) else random.choice((2, 3))
    if tip == "bell":
        n = 2
    tinta = str(o.get("tinta", ""))
    if tip == "grover" and not re.fullmatch(r"[01]{%d}" % n, tinta):
        tinta = format(random.randrange(2 ** n), f"0{n}b")
    motiv = str(o.get("motiv") or "Ales de motorul local cât AI-ul se odihnește.")[:200]
    return {"tip": tip, "qubiti": n, "tinta": tinta if tip == "grover" else None, "motiv": motiv, "ales_de": "AI" if raw else "motor local"}

# ---------- 2. Circuitul ----------
from qiskit import QuantumCircuit

def mcz(qc, n):
    qc.h(n - 1)
    qc.mcx(list(range(n - 1)), n - 1)
    qc.h(n - 1)

def circuit(e):
    n, tip = e["qubiti"], e["tip"]
    qc = QuantumCircuit(n)
    if tip == "grover":
        t = e["tinta"]
        qc.h(range(n))
        for _ in range(max(1, int(math.pi / 4 * math.sqrt(2 ** n)))):
            for i in range(n):          # oracolul: inversează faza stării țintă
                if t[n - 1 - i] == "0":
                    qc.x(i)
            mcz(qc, n)
            for i in range(n):
                if t[n - 1 - i] == "0":
                    qc.x(i)
            qc.h(range(n)); qc.x(range(n)); mcz(qc, n); qc.x(range(n)); qc.h(range(n))  # difuzia
    elif tip in ("bell", "ghz"):
        qc.h(0)
        for i in range(n - 1):
            qc.cx(i, i + 1)
    else:
        qc.h(range(n))
    qc.measure_all()
    return qc

def scor(e, counts):
    tot = sum(counts.values()) or 1
    n = e["qubiti"]
    if e["tip"] == "grover":
        return round(counts.get(e["tinta"], 0) / tot, 3)
    if e["tip"] in ("bell", "ghz"):
        return round((counts.get("0" * n, 0) + counts.get("1" * n, 0)) / tot, 3)
    ideal = 1 / 2 ** n
    tv = 0.5 * sum(abs(counts.get(format(k, f"0{n}b"), 0) / tot - ideal) for k in range(2 ** n))
    return round(1 - tv, 3)

ASTEPTAT = {"grover": "soluția ascunsă iese de cele mai multe ori", "bell": "iese doar 00 sau 11", "ghz": "iese doar 000 sau 111", "superpozitie": "toate rezultatele au aceeași șansă"}

# ---------- 3. Culege rezultatul jobului real trimis anterior ----------
TOKEN = os.environ.get("IBM_QUANTUM_TOKEN")
svc = None
def service():
    global svc
    if svc is None:
        from qiskit_ibm_runtime import QiskitRuntimeService
        svc = QiskitRuntimeService(channel="ibm_quantum_platform", token=TOKEN, instance=os.environ.get("IBM_QUANTUM_INSTANCE") or None)
    return svc

job = Q.get("job_activ")
if job and TOKEN:
    try:
        j = service().job(job["id"])
        st = str(j.status()).upper()
        if "DONE" in st:
            counts = j.result()[0].data.meas.get_counts()
            e = next((x for x in Q["experimente"] if x["id"] == job["exp"]), None)
            if e:
                e["real"] = {"backend": job["backend"], "counts": counts, "scor": scor(e, counts), "terminat": now()}
                log(f"Rezultat REAL de pe {job['backend']}: experimentul #{e['id']} ({e['tip']}) a obținut scorul {e['real']['scor']}.")
            Q["job_activ"] = None
        elif any(k in st for k in ("ERROR", "CANCEL", "FAIL")):
            log(f"Jobul de pe {job['backend']} nu a reușit ({st}).")
            Q["job_activ"] = None
        else:
            log(f"Jobul de pe {job['backend']} încă așteaptă la coadă ({st}).")
    except Exception as ex:
        log("Nu am putut verifica jobul real: " + str(ex)[:160])

# ---------- 4. Experiment nou: simulator mereu ----------
from qiskit.primitives import StatevectorSampler
e = alege()
e["id"] = (Q["experimente"][-1]["id"] + 1) if Q["experimente"] else 1
e["t"] = now()
qc = circuit(e)
e["adancime"] = qc.depth()
counts = StatevectorSampler().run([qc], shots=1024).result()[0].data.meas.get_counts()
e["sim"] = counts
e["scor_sim"] = scor(e, counts)
e["asteptat"] = ASTEPTAT[e["tip"]]
Q["experimente"].append(e)
log(f"Experimentul #{e['id']} ({e['tip']}, {e['qubiti']} qubiți) pe simulator: scor {e['scor_sim']}.")

# ---------- 5. O dată pe zi, pe procesorul cuantic real ----------
luna = [r for r in Q["rulari_reale"] if (datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(r.replace("Z", "+00:00"))).days < 28]
Q["rulari_reale"] = luna
ultima = max(luna) if luna else None
ore = (datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(ultima.replace("Z", "+00:00"))).total_seconds() / 3600 if ultima else 999
if not TOKEN:
    Q["stare_real"] = "Fără cheie IBM: rulează doar pe simulator"
elif not ctrl.get("cuantic_real", True):
    Q["stare_real"] = "Rulările reale sunt oprite din control.json"
elif Q.get("job_activ"):
    Q["stare_real"] = "Un experiment așteaptă la coadă pe calculatorul cuantic real"
elif len(luna) >= int(ctrl.get("max_rulari_reale_pe_luna", 20)):
    Q["stare_real"] = "Limita lunară de rulări reale a fost atinsă"
elif ore < 20:
    Q["stare_real"] = "Următoarea rulare reală vine mâine"
else:
    try:
        from qiskit_ibm_runtime import SamplerV2
        from qiskit.transpiler import generate_preset_pass_manager
        backend = service().least_busy(operational=True, simulator=False)
        isa = generate_preset_pass_manager(backend=backend, optimization_level=1).run(qc)
        rj = SamplerV2(mode=backend).run([isa], shots=1024)
        Q["job_activ"] = {"id": rj.job_id(), "backend": backend.name, "exp": e["id"], "trimis": now()}
        Q["rulari_reale"].append(now())
        e["trimis_real"] = backend.name
        Q["stare_real"] = f"Experimentul #{e['id']} a fost trimis pe {backend.name}"
        log(f"Experimentul #{e['id']} a fost trimis pe calculatorul cuantic REAL {backend.name}.")
    except Exception as ex:
        Q["stare_real"] = "Rularea reală nu a mers acum"
        log("Trimiterea pe calculatorul cuantic real nu a reușit: " + str(ex)[:200])

Q["experimente"] = Q["experimente"][-25:]
save()
