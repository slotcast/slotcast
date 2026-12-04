import { createClient } from './supabase.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { LANDING, POLICY, GUIDE } from './content.js';

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// ---------- Grunddata ----------
const REGIONS = {
  'Stockholm': {'Stockholm Innerstaden':[59.33,18.07],'Stockholm Norr':[59.40,17.95],'Stockholm Söder':[59.25,18.02],'Södertälje':[59.20,17.63],'Norrtälje':[59.76,18.70],'Nykvarn':[59.18,17.43],'Upplands-Bro':[59.52,17.64],'Märsta':[59.62,17.86],'Vallentuna':[59.53,18.08],'Värmdö':[59.32,18.40],'Nynäshamn':[58.90,17.95]},
  'Uppsala och Mälardalen': {'Uppsala':[59.86,17.64],'Enköping':[59.64,17.08],'Västerås':[59.61,16.55],'Eskilstuna':[59.37,16.51],'Strängnäs':[59.38,17.03],'Köping':[59.51,15.99],'Sala':[59.92,16.61],'Fagersta':[60.00,15.79],'Nyköping':[58.75,17.01],'Katrineholm':[58.99,16.21],'Örebro':[59.27,15.21],'Karlskoga':[59.33,14.52],'Kumla':[59.13,15.14]},
  'Östergötland': {'Linköping':[58.41,15.62],'Norrköping':[58.59,16.19],'Motala':[58.54,15.04],'Mjölby':[58.33,15.13],'Finspång':[58.71,15.77],'Vadstena':[58.45,14.89]},
  'Västsverige': {'Göteborg':[57.71,11.97],'Kungälv':[57.87,11.98],'Borås':[57.72,12.94],'Alingsås':[57.93,12.53],'Trollhättan':[58.28,12.29],'Uddevalla':[58.35,11.94],'Skövde':[58.39,13.85],'Lidköping':[58.51,13.16],'Varberg':[57.11,12.25],'Kungsbacka':[57.49,12.08],'Halmstad':[56.67,12.86]},
  'Småland och öarna': {'Jönköping':[57.78,14.16],'Värnamo':[57.19,14.04],'Växjö':[56.88,14.81],'Kalmar':[56.66,16.36],'Västervik':[57.76,16.64],'Vetlanda':[57.43,15.08],'Nässjö':[57.65,14.70],'Nybro':[56.74,15.91],'Vinninga':[58.43,13.06],'Visby':[57.64,18.29]},
  'Skåne och Blekinge': {'Malmö':[55.60,13.00],'Lund':[55.70,13.19],'Helsingborg':[56.05,12.69],'Landskrona':[55.87,12.83],'Trelleborg':[55.38,13.16],'Ystad':[55.43,13.82],'Kristianstad':[56.03,14.16],'Hässleholm':[56.16,13.77],'Höör':[55.94,13.54],'Karlskrona':[56.16,15.59],'Karlshamn':[56.17,14.86]},
  'Värmland och Dalarna': {'Karlstad':[59.40,13.51],'Arvika':[59.65,12.59],'Kristinehamn':[59.31,14.11],'Falun':[60.61,15.63],'Borlänge':[60.48,15.43],'Ludvika':[60.15,15.19],'Mora':[61.01,14.54],'Avesta':[60.14,16.17]},
  'Norrland': {'Gävle':[60.67,17.14],'Sandviken':[60.62,16.78],'Hudiksvall':[61.73,17.10],'Söderhamn':[61.30,17.06],'Sundsvall':[62.39,17.31],'Härnösand':[62.63,17.94],'Örnsköldsvik':[63.29,18.72],'Östersund':[63.18,14.64],'Umeå':[63.83,20.26],'Skellefteå':[64.75,20.95],'Luleå':[65.58,22.15],'Piteå':[65.32,21.48],'Kiruna':[67.86,20.23]},
  'Utland (fabriker)': {'Oslo (NO)':[59.91,10.75],'Köpenhamn (DK)':[55.68,12.57],'Helsingfors (FI)':[60.17,24.94],'Tallinn (EE)':[59.44,24.75],'Riga (LV)':[56.95,24.11],'Vilnius (LT)':[54.69,25.28],'Gdańsk (PL)':[54.35,18.65],'Szczecin (PL)':[53.43,14.55]}
};
const CITIES = Object.assign({}, ...Object.values(REGIONS));
const PRODUCTS = ['Sandwichvägg','Massiv vägg','Sockel','Plattbärlag','Håldäck','Balkong','Trappa'];
// Betong i mm för vikt och omräkning av EPD per m²; sandwichvägg = innerskiva 150 + ytterskiva 80, sockel = 100 + 50. Isolering ingår inte.
const MM = {'Sandwichvägg':230,'Massiv vägg':200,'Sockel':150,'Plattbärlag':50,'Håldäck':130,'Balkong':220};
const SPECIAL = ['Balkong','Trappa'];
const SUBS = {'Plattbärlag':['Filigran','Massiv (RD-platta)']};
const SUBMM = {'Filigran':50,'Massiv (RD-platta)':200};
const subOf = l => SUBS[l.product] ? (SUBS[l.product].find(x => (l.spec || '').startsWith(x)) || SUBS[l.product][0]) : null;
// Transportens CO2 enligt Boverkets klimatdatabas: lastbil 1 MJ per tonkm inklusive tom retur, gånger bränslets klimatdata (kg CO2e/MJ)
// Valet i svaret: Diesel eller Fossilfri transport, och för fossilfri även typ (behövs för CO2)
const VEH = { diesel: { t: 'Diesel', f: 0.0899 }, hvo: { t: 'Fossilfri transport', s: 'HVO100', f: 0.016 }, biogas: { t: 'Fossilfri transport', s: 'Biogas', f: 0.0007 }, el: { t: 'Fossilfri transport', s: 'El', f: 0.037 / 3.6 } };
const MJ_PER_TONKM = 1;
const trCO2 = (kmv, ton, v) => kmv ? Math.round(kmv * ton * MJ_PER_TONKM * (VEH[v] || VEH.diesel).f / 100) / 10 : null;
const vehOpt = (k, sel) => `<option value="${k}" ${(sel || 'diesel') === k ? 'selected' : ''}>${VEH[k].s || VEH[k].t}</option>`;
const vehOpts = sel => vehOpt('diesel', sel) + `<optgroup label="Fossilfri transport">${['hvo', 'biogas', 'el'].map(k => vehOpt(k, sel)).join('')}</optgroup>`;
// Karttjänst (OpenRouteService) via Supabase-funktionen "karta"; utan svar används fågelvägen gånger 1,3
const kmCache = {};
async function geocode(text) { if (!text) return null; try { const { data } = await sb.functions.invoke('karta', { body: { action: 'geocode', text } }); return data?.found ? data : null; } catch { return null; } }
async function roadKm(a, b) { if (!a?.lat || !b?.lat) return null; const k = [a.lat, a.lng, b.lat, b.lng].join(','); if (k in kmCache) return kmCache[k]; try { const { data } = await sb.functions.invoke('karta', { body: { action: 'route', from: { lat: a.lat, lng: a.lng }, to: { lat: b.lat, lng: b.lng } } }); kmCache[k] = data?.found ? data.km : null; } catch { kmCache[k] = null; } return kmCache[k]; }
const STAIRS_PER_LOAD = 5, LOAD_TON = 20; // trappor tar plats snarare än vikt: räkna hela lass om cirka 20 ton
const LAYERED = ['Sandwichvägg','Sockel'], WALLS = ['Sandwichvägg','Massiv vägg','Sockel'];
// Sandwichvägg och sockel: innerskiva, isolering och ytterskiva väljs i listor (mm), med "Annat mått" för undantag
const SKIKT = { l1: [60, 70, 80, 100, 120, 150, 180, 200, 250], l2: [50, 80, 100, 120, 150, 170, 200, 220, 250, 300], l3: [50, 60, 70, 80, 100] };
const skiktField = (c, lbl) => `<div><label>${lbl} (mm)</label><select class="${c}s"><option value="">Välj</option>${SKIKT[c].map(x => `<option value="${x}">${x}</option>`).join('')}<option value="x">Annat mått</option></select><input class="${c}" type="number" min="0" placeholder="mm" style="margin-top:6px;display:none"></div>`;
const skiktSet = (d, c, v) => { const s = d.querySelector('.' + c + 's'), i = d.querySelector('.' + c); if (!s || v == null || v === '') return; if (SKIKT[c].includes(+v)) s.value = String(+v); else { s.value = 'x'; i.value = v; i.style.display = ''; } };
const skiktVal = (d, c) => { const s = d.querySelector('.' + c + 's'); const v = !s ? +d.querySelector('.' + c)?.value : +(s.value === 'x' ? d.querySelector('.' + c).value : s.value); return v > 0 ? Math.round(v) : null; };
// Organisationsnummer: Sverige (Luhn), Danmark (CVR) och Polen (NIP). Samma kontroll som i databasen.
const COUNTRIES = { SE: 'Sverige', DK: 'Danmark', PL: 'Polen' };
const ORGNR_HINT = { SE: '10 siffror, t.ex. 556123-4567', DK: 'CVR, 8 siffror', PL: 'NIP, 10 siffror' };
const orgnrClean = (c, nr) => { let d = String(nr || '').replace(/\D/g, ''); if (c === 'SE' && d.length === 12 && ['16', '19', '20'].includes(d.slice(0, 2))) d = d.slice(2); return d; };
function orgnrValid(c, nr) {
  const d = orgnrClean(c, nr), n = [...d].map(Number);
  if (c === 'SE') return d.length === 10 && n.reduce((s, x, i) => { const y = x * (i % 2 ? 1 : 2); return s + (y > 9 ? y - 9 : y); }, 0) % 10 === 0;
  if (c === 'DK') return d.length === 8 && n.reduce((s, x, i) => s + x * [2, 7, 6, 5, 4, 3, 2, 1][i], 0) % 11 === 0;
  if (c === 'PL') { if (d.length !== 10) return false; const m = n.slice(0, 9).reduce((s, x, i) => s + x * [6, 5, 7, 2, 3, 4, 5, 6, 7][i], 0) % 11; return m !== 10 && m === n[9]; }
  return false;
}
const orgnrShow = (c, nr) => !nr ? '' : c === 'SE' && nr.length === 10 ? nr.slice(0, 6) + '-' + nr.slice(6) : nr;
const REG = { ok: ['ok', 'Finns i registret'], inaktiv: ['dev', 'Inte verksamt enligt registret'], ej_hittad: ['dev', 'Hittades inte i registret'], ej_svar: ['', 'Registret har inte svarat än'] };
const regLine = o => !o.org_nr ? '' : !o.registry_status ? '<span class="sub">Kontrolleras mot registret inom tio minuter.</span>' : `<span class="tag ${REG[o.registry_status][0]}">${REG[o.registry_status][1]}</span>${o.registry_name ? ' ' + esc(o.registry_name) : ''}${o.registry_address ? '<div class="sub">Officiell adress: ' + esc(o.registry_address) + '</div>' : ''}<div class="sub">${esc(o.registry_source || '')}${o.registry_checked_at ? ', ' + day(o.registry_checked_at) : ''}</div>`;
const ROLES = {fabrik:'Fabrik', kopare:'Köpare', bada:'Fabrik och köpare'};
const STATUS = {ny:'Ny', verifierad:'Verifierad', avstangd:'Avstängd'};
// Klimat: nivå 1–4 följer Svensk Betongs vägledning (10, 20, 30 resp. 40 % eller mer under typvärdet). Nivå 5 (50 %) och nivå 6 (60 %) finns inte i vägledningen men används av branschen; Slotcast har lagt till dem.
// Nivån räknas fram ur fabrikens EPD-värde; utan EPD finns ingen nivå.
const LVL = [['', 'Ej angivet'], ['0', 'Typvärde, ingen klimatförbättring'], ['1', 'Nivå 1 (−10 %)'], ['2', 'Nivå 2 (−20 %)'], ['3', 'Nivå 3 (−30 %)'], ['4', 'Nivå 4 (−40 %)'], ['5', 'Nivå 5 (−50 %)'], ['6', 'Nivå 6 (−60 %)']];
const lvlOpts = (sel, max) => LVL.filter(([v]) => v === '' || max == null || +v <= max).map(([v, t]) => `<option value="${v}" ${String(sel ?? '') === v ? 'selected' : ''}>${t}</option>`).join('');
const lvlTxt = v => v === '' || v == null ? 'Ej angivet' : (+v ? 'Nivå ' + v : 'Typvärde');
const reqOpts = sel => [['0', 'Inget krav'], ['1', 'Nivå 1 eller bättre'], ['2', 'Nivå 2 eller bättre'], ['3', 'Nivå 3 eller bättre'], ['4', 'Nivå 4 eller bättre'], ['5', 'Nivå 5 eller bättre'], ['6', 'Nivå 6']].map(([v, t]) => `<option value="${v}" ${String(+sel || 0) === v ? 'selected' : ''}>${t}</option>`).join('');
const GWPU = { ton: 'per ton', m3: 'per m³', m2: 'per m²' };
// Typvärden per produkt, kg CO2e per ton A1–A3 (Svensk Betong, Vägledning klimatförbättrad betong utg. 2, tabell 3).
// Massiv vägg = Väggar (RV), sockel räknas som sandwichvägg, plattbärlag (filigran och RD-platta) = 185.
const TYP = { 'Sandwichvägg': 235, 'Massiv vägg': 155, 'Sockel': 235, 'Plattbärlag': 185, 'Håldäck': 135, 'Balkong': 210, 'Trappa': 210 };
// Generiskt värde utan EPD: typvärdet gånger 1,25. Boverkets konservativa värden ligger cirka 25 % över genomsnitt; Boverkets egna värden per produkt kan avvika något.
const GEN = Object.fromEntries(Object.entries(TYP).map(([p, v]) => [p, Math.round(v * 1.25)]));
const ISO = ['9001', '14001', '45001'];
const ISOT = { '9001': 'ISO 9001 kvalitet', '14001': 'ISO 14001 miljö', '45001': 'ISO 45001 arbetsmiljö' };
// EPD-värde omräknat till kg CO2e per ton (betong cirka 2,4 ton per m³)
const perTonEPD = (p, v, u) => !(v > 0) ? null : u === 'ton' ? v : u === 'm3' ? v / 2.4 : p === 'Trappa' ? null : v / ((MM[p] || 200) / 1000 * 2.4);
// Nivå ur EPD: andel under typvärdet, avrundat nedåt till hela tiotal procent (0 = typvärde, max 6); null utan EPD
const calcLvl = (p, v, u) => { const t = perTonEPD(p, v, u); if (t == null || !TYP[p]) return null; const r = 1 - t / TYP[p]; return r < 0.1 ? 0 : Math.min(6, Math.floor(r * 10 + 1e-9)); };
const concMm = l => LAYERED.includes(l.product) ? ((+l.t1 || 0) + (+l.t3 || 0)) || MM[l.product] : (+l.concrete_mm || MM[l.product] || 200);
// Elementens CO2 i ton för en mängd q, ur svarets EPD-värde eller Boverkets generiska värde
function elCO2(a, l, q) {
  const v = +a.gwp_value, u = a.gwp_unit;
  let kg = null, src = 'generiskt';
  if (v > 0) { src = 'EPD'; kg = u === 'ton' ? v * tons(l, q) : l.product === 'Trappa' ? null : u === 'm3' ? v * area(l, q) * concMm(l) / 1000 : v * area(l, q); }
  else if (GEN[l.product]) kg = GEN[l.product] * tons(l, q);
  return { t: kg == null ? null : Math.round(kg / 100) / 10, src };
}

// ---------- Hjälpare ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Math.round(+n || 0).toLocaleString('sv-SE');
const $ = id => document.getElementById(id);
const val = id => ($(id)?.value ?? '').trim();
const day = t => t ? new Date(t).toLocaleDateString('sv-SE') : '–';
// Sista svarsdag: sju arbetsdagar (måndag–fredag) från att förfrågan skickades eller godkändes. Databasen ger start + 7 dagar.
const workDays = (t, n) => { const d = new Date(t); while (n > 0) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w && w < 6) n--; } return d; };
const answerBy = t => t ? workDays(new Date(t) - 7 * 864e5, 7) : null;
function km(a, b) { if (!a || !b) return null; const R = 6371, t = x => x * Math.PI / 180, dl = t(b[0]-a[0]), dn = t(b[1]-a[1]); const h = Math.sin(dl/2)**2 + Math.cos(t(a[0]))*Math.cos(t(b[0]))*Math.sin(dn/2)**2; return Math.max(5, Math.round(2*R*Math.asin(Math.sqrt(h))*1.3)); }
function isoWeek(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const dd = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dd); const y = t.getUTCFullYear(); return y*100 + Math.ceil(((t - Date.UTC(y,0,1))/864e5 + 1)/7); }
const WEEKS = (() => { const o = [], d = new Date(); for (let i = 0; i < 80; i++) { const w = isoWeek(d); if (!o.includes(w)) o.push(w); d.setDate(d.getDate() + 7); } return o; })();
const NOW = WEEKS[0];
const wl = w => w ? 'v' + (w % 100) + ' ' + Math.floor(w / 100) : '–';
const weekOpts = sel => WEEKS.map(w => `<option value="${w}" ${+sel === w ? 'selected' : ''}>${wl(w)}</option>`).join('');
const cityOpts = (sel, foreign) => '<option value="">Välj ort</option>' + Object.entries(REGIONS).filter(([r]) => foreign || !r.startsWith('Utland')).map(([r, cs]) => `<optgroup label="${esc(r)}">${Object.keys(cs).map(c => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('')}</optgroup>`).join('');
const U = l => l.unit === 'lm' ? 'lm' : l.unit === 'st' ? 'st' : 'm²';
const hM = l => l.height_mm ? l.height_mm / 1000 : 0;
const area = (l, q) => l.unit === 'lm' ? q * hM(l) : q;
const tons = (l, q) => { if (l.product === 'Trappa') return Math.ceil(q / STAIRS_PER_LOAD) * LOAD_TON; const a = area(l, q), arm = +l.arm || 0; const mm = LAYERED.includes(l.product) ? ((+l.t1||0) + (+l.t3||0)) || MM[l.product] : (+l.concrete_mm || MM[l.product] || 200); return a * mm / 1000 * (arm ? 2.3 : 2.4) + a * arm / 1000; };
const perTon = (o, d) => { const a = +o.t30 || 120, b = +o.t300 || 342; return d <= 30 ? a : a + (d - 30) * (b - a) / 270; };
function transport(org, l, q, city, road) { const d = road || km(CITIES[org.city], CITIES[city]); if (d == null) return null; const t = tons(l, q); return { km: d, ton: t, kr: Math.round(t * perTon(org, d) / 100) * 100 }; }
const trInfo = (o, l, t) => (l.product === 'Trappa' ? `Grått exempel: ${fmt(t.ton / LOAD_TON)} lass à cirka ${STAIRS_PER_LOAD} trappor, ${fmt(LOAD_TON * perTon({}, t.km))} kr per lass (${fmt(t.km)} km)` : `Grått exempel: ${fmt(t.ton)} ton × ${fmt(perTon({}, t.km))} kr/ton (${fmt(t.km)} km)`) + ', exempeltaxa från 2020. Över sex år gammal, så ange er egen kostnad.';
const upd = r => [r.edited_at, ...(r.request_lines || []).filter(l => !l.removed).map(l => l.edited_at)].filter(Boolean).sort().pop() || null;
const isFactory = o => o && (o.role === 'fabrik' || o.role === 'bada');
const isBuyer = o => o && (o.role === 'kopare' || o.role === 'bada');
const lineText = l => `${esc(l.product)}${l.spec ? ' · ' + esc(l.spec) : ''}, cirka ${fmt(l.qty)} ${U(l)}`;
const lineSub = l => l.product === 'Trappa' ? `${fmt(l.elements)} trappor · höjd ${fmt(l.height_mm)} mm per trappa · cirka ${fmt(Math.ceil(l.qty / STAIRS_PER_LOAD))} lass` : l.product === 'Balkong' ? `${fmt(l.elements)} balkonger · cirka ${fmt(tons(l, l.qty))} ton` : `Cirka ${fmt(l.elements)} element${l.height_mm ? ' · elementhöjd ' + fmt(l.height_mm) + ' mm' : ''}${l.arm ? ' · armering ' + (+l.arm).toLocaleString('sv-SE') + ' kg/m²' : ''} · cirka ${fmt(tons(l, l.qty))} ton`;
const isStale = (a, edited) => !!(a && edited && new Date(a.updated_at) < new Date(edited));
// Avgift per kvartal (beslut 42): nivån räknas på det bolaget vann via Slotcast föregående kvartal
const FEE = { start: ['Start', 995, 'under 375 000 kr'], aktiv: ['Aktiv', 2495, '375 000–750 000 kr'], etablerad: ['Etablerad', 4995, '750 000–1 500 000 kr'], partner: ['Partner', 9995, 'över 1 500 000 kr'] };
const FREE_UNTIL = '2027-04-01';
const qName = d => { const t = new Date(d); return `Kvartal ${Math.floor(t.getMonth() / 3) + 1} ${t.getFullYear()}`; };
const nextQ = () => { const t = new Date(); return new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3 + 3, 1); };
const num = v => v == null || v === '' ? '' : (+v).toLocaleString('sv-SE');
const csv = rows => rows.map(r => r.map(v => { const x = String(v ?? ''); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(';')).join('\r\n');
const download = (name, text) => { const b = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
const errText = e => { const m = e?.message || String(e); if (/Invalid login/i.test(m)) return 'Fel e-post eller lösenord.'; if (/Email not confirmed/i.test(m)) return 'Bekräfta din e-post först. Kolla inkorgen och skräpposten.'; if (/already registered/i.test(m)) return 'Det finns redan ett konto med den e-postadressen.'; if (/Password should be/i.test(m)) return 'Lösenordet måste vara minst 8 tecken.'; return m; };

// ---------- Tillstånd ----------
const S = { session: null, profile: null, org: null, view: null, flash: '', recovery: false, authTab: 'login' };
const app = $('app');

function flash(msg) { S.flash = msg; render(); }

// ---------- Inloggning ----------
sb.auth.onAuthStateChange(async (event, session) => {
  if (event === 'PASSWORD_RECOVERY') { S.recovery = true; S.session = session; render(); return; }
  S.session = session;
  if (session) await loadMe(); else { S.profile = null; S.org = null; }
  render();
});

async function loadMe() {
  const uid = S.session.user.id;
  const { data: p } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
  S.profile = p;
  if (p?.org_id) { const { data: o } = await sb.from('organizations').select('*').eq('id', p.org_id).maybeSingle(); S.org = o; }
  await loadFactories();
}
// Fler fabriker per bolag: profilens uppgifter är huvudfabriken, övriga ligger i tabellen factories
async function loadFactories() { if (!S.org) { S.factories = []; return; } const { data, error } = await sb.from('factories').select('*').eq('org_id', S.org.id).order('created_at'); S.factories = error ? [] : (data || []); }
const sites = o => [{ ...o, id: null, siteName: (S.factories || []).length ? (o.name + ' (huvudfabrik)') : o.name }, ...(S.factories || []).map(f => ({ ...f, siteName: f.name, t30: o.t30, t300: o.t300 }))];
const allProducts = o => [...new Set([...(o.products || []), ...(S.factories || []).flatMap(f => f.products || [])])];

function vAuth() {
  $('nav').innerHTML = '';
  $('who').innerHTML = '<button id="hlogin">Logga in</button>';
  $('hlogin').onclick = () => openAuth('login');
  app.classList.add('full');
  app.innerHTML = LANDING;
  app.querySelectorAll('[data-reg]').forEach(b => b.onclick = () => openAuth('reg', b.dataset.reg));
  authCard();
}

function openAuth(tab, role) {
  S.authTab = tab; if (role) S.regRole = role;
  if (!$('authwrap')) { location.hash = ''; render(); }
  authCard();
  $('authwrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function authCard() {
  const w = $('authwrap'); if (!w) return;
  const t = S.authTab;
  w.innerHTML = `<div class="card" style="margin:0"><div class="tabs"><button data-t="login" class="${t==='login'?'on':''}">Logga in</button><button data-t="reg" class="${t==='reg'?'on':''}">Registrera företag</button></div><div id="authbox"></div></div>`;
  w.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.authTab = b.dataset.t; authCard(); });
  const box = $('authbox');
  if (t === 'login') {
    box.innerHTML = `<label for="le">E-post</label><input id="le" type="email" autocomplete="email">
    <label for="lp" style="margin-top:10px">Lösenord</label><input id="lp" type="password" autocomplete="current-password">
    <div id="lerr" class="err"></div>
    <p><button class="btn" id="lgo">Logga in</button> <button class="lnk" id="forgot">Glömt lösenord?</button></p>`;
    $('lgo').onclick = async () => { $('lerr').textContent = ''; const { error } = await sb.auth.signInWithPassword({ email: val('le'), password: $('lp').value }); if (error) $('lerr').textContent = errText(error); };
    $('lp').onkeydown = e => { if (e.key === 'Enter') $('lgo').click(); };
    $('forgot').onclick = async () => { const e = val('le'); if (!e) { $('lerr').textContent = 'Skriv din e-post först, så skickar vi en länk.'; return; } const { error } = await sb.auth.resetPasswordForEmail(e, { redirectTo: location.origin + location.pathname }); $('lerr').className = error ? 'err' : 'ok'; $('lerr').textContent = error ? errText(error) : 'Om adressen finns skickar vi en länk för att välja nytt lösenord.'; };
  } else {
    box.innerHTML = `<label>Roll</label><div>${Object.entries(ROLES).map(([k, v]) => `<label class="chk"><input type="radio" name="rr" value="${k}" ${k===(S.regRole||'kopare')?'checked':''}>${v}</label>`).join('')}</div>
    <div class="row" style="margin-top:8px"><div><label for="rc">Företag</label><input id="rc" autocomplete="organization"></div><div><label for="rn">Kontaktperson</label><input id="rn" autocomplete="name"></div></div>
    <div class="row" style="margin-top:8px"><div><label for="rco">Land</label><select id="rco">${Object.entries(COUNTRIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div><div><label for="ron">Organisationsnummer</label><input id="ron" inputmode="numeric" placeholder="${ORGNR_HINT.SE}"></div></div>
    <div class="row" style="margin-top:8px"><div><label for="rph">Telefon</label><input id="rph" autocomplete="tel"></div><div><label for="rcy">Ort <span class="sub" id="rcyl">(valfri)</span></label><select id="rcy">${cityOpts('', true)}</select></div></div>
    <div id="rprod" style="margin-top:8px;display:none"><label>Produkter ni tillverkar</label>${PRODUCTS.map(x => `<label class="chk"><input type="checkbox" class="rp" value="${esc(x)}">${esc(x)}</label>`).join('')}</div>
    <div class="row" style="margin-top:8px"><div><label for="re">E-post</label><input id="re" type="email" autocomplete="email"></div><div><label for="rpw">Lösenord (minst 8 tecken)</label><input id="rpw" type="password" autocomplete="new-password"></div></div>
    <label class="chk" style="margin-top:10px"><input type="checkbox" id="rterms">Jag godkänner att uppgifterna sparas för att använda Slotcast enligt <a href="#integritet" target="_blank" rel="noopener">integritetspolicyn</a>.</label>
    <div id="rerr" class="err"></div><p><button class="btn" id="rgo">Registrera</button></p>`;
    const tog = () => { const r = box.querySelector('input[name=rr]:checked').value; const f = r !== 'kopare'; $('rprod').style.display = f ? '' : 'none'; $('rcyl').textContent = f ? '(fabrikens ort, för avstånd)' : '(valfri)'; };
    box.querySelectorAll('input[name=rr]').forEach(r => r.onchange = tog); tog();
    $('rco').onchange = () => { $('ron').placeholder = ORGNR_HINT[$('rco').value]; };
    $('rgo').onclick = async () => {
      const e = $('rerr'); e.className = 'err'; e.textContent = '';
      const role = box.querySelector('input[name=rr]:checked').value;
      const products = [...box.querySelectorAll('.rp:checked')].map(x => x.value);
      const meta = { role, company: val('rc'), contact: val('rn'), phone: val('rph'), city: val('rcy'), products, country: val('rco'), org_nr: orgnrClean(val('rco'), val('ron')) };
      if (!meta.company || !meta.contact) { e.textContent = 'Skriv företag och kontaktperson.'; return; }
      if (!orgnrValid(meta.country, meta.org_nr)) { e.textContent = `Skriv ett giltigt organisationsnummer för ${COUNTRIES[meta.country]} (${ORGNR_HINT[meta.country]}).`; return; }
      if (role !== 'kopare' && !meta.city) { e.textContent = 'Välj fabrikens ort; den behövs för att räkna avstånd och transport.'; return; }
      if (role !== 'kopare' && !products.length) { e.textContent = 'Kryssa i minst en produkt som fabriken tillverkar.'; return; }
      if ($('rpw').value.length < 8) { e.textContent = 'Lösenordet måste vara minst 8 tecken.'; return; }
      if (!$('rterms').checked) { e.textContent = 'Kryssa i att du godkänner att uppgifterna sparas.'; return; }
      $('rgo').disabled = true;
      const { data, error } = await sb.auth.signUp({ email: val('re'), password: $('rpw').value, options: { data: meta, emailRedirectTo: location.origin + location.pathname } });
      $('rgo').disabled = false;
      if (error) { e.textContent = /database error|saving new user/i.test(error.message || '') ? 'Kontot kunde inte skapas. Bolaget kan redan finnas hos Slotcast; det är ett konto per bolag. Be en kollega bjuda in dig under Företagsprofil, Användare, eller kontakta Slotcast.' : errText(error); return; }
      if (!data.session) { e.className = 'ok'; e.textContent = 'Klart. Vi har skickat ett mejl till ' + val('re') + '. Klicka på länken i mejlet för att bekräfta adressen och logga sedan in.'; }
    };
  }
}

function vPolicy() {
  if (!S.session) { $('nav').innerHTML = ''; $('who').innerHTML = ''; }
  app.innerHTML = location.hash === '#vagledning' ? GUIDE : POLICY; window.scrollTo(0, 0);
}

// "Blev det affär?": sidan som mejlets knappar leder till. Ingen inloggning; köparen bekräftar med ett klick
// (så att länkskannrar i e-post inte svarar åt köparen). Funktionen "affar" sparar svaret.
function vAffar() {
  if (!S.session) { $('nav').innerHTML = ''; $('who').innerHTML = ''; }
  const q = new URLSearchParams(location.hash.slice(location.hash.indexOf('?') + 1)), t = q.get('t') || '', o = q.get('o') === 'ingen' ? 'ingen' : 'affar';
  const done = txt => { app.innerHTML = `<div class="narrow"><div class="card"><h2>Tack</h2><p>${txt}</p><p><a href="#" id="ahome">Till Slotcast</a></p></div></div>`; $('ahome').onclick = e => { e.preventDefault(); location.hash = ''; render(); }; };
  app.innerHTML = `<div class="narrow"><div class="card"><h2>Blev det affär?</h2><p>Bekräfta ert svar med ett klick. Vi frågar inget mer.</p>
  <p><button class="btn${o === 'affar' ? '' : '2'}" data-a="affar">Ja, det blev affär</button> <button class="btn${o === 'ingen' ? '' : '2'}" data-a="ingen">Nej</button></p><div class="err" id="aerr"></div></div></div>`;
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    app.querySelectorAll('[data-a]').forEach(x => x.disabled = true);
    const { data, error } = await sb.functions.invoke('affar', { body: { action: 'answer', t, o: b.dataset.a } });
    if (error || !data?.ok) { $('aerr').textContent = 'Svaret kunde inte sparas. Länken kan vara för gammal; logga in och svara under Mina förfrågningar.'; app.querySelectorAll('[data-a]').forEach(x => x.disabled = false); return; }
    done(data.already ? `Ni har redan svarat: <b>${data.already === 'affar' ? 'Affär' : 'Ingen affär'}</b>.` : 'Ert svar är sparat.');
  });
}

// Månadsfrågan per mejl: sidan som mejlets knappar leder till. Ingen inloggning; fabriken bekräftar med ett klick.
function vLuft() {
  if (!S.session) { $('nav').innerHTML = ''; $('who').innerHTML = ''; }
  const q = new URLSearchParams(location.hash.slice(location.hash.indexOf('?') + 1)), t = q.get('t') || '', a = ['ja', 'lite', 'nej'].includes(q.get('a')) ? q.get('a') : '';
  const done = txt => { app.innerHTML = `<div class="narrow"><div class="card"><h2>Tack</h2><p>${txt}</p><p><a href="#" id="ahome">Till Slotcast</a></p></div></div>`; $('ahome').onclick = e => { e.preventDefault(); location.hash = ''; render(); }; };
  app.innerHTML = `<div class="narrow"><div class="card"><h2>Har ni luft de närmaste 4–12 veckorna?</h2><p>Bekräfta ert svar med ett klick. Svaret gäller i en månad.</p>
  <p>${[['ja', 'Ja'], ['lite', 'Lite'], ['nej', 'Nej']].map(([k, x]) => `<button class="btn${a === k ? '' : '2'}" data-a="${k}">${x}</button>`).join(' ')}</p><div class="err" id="aerr"></div></div></div>`;
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    app.querySelectorAll('[data-a]').forEach(x => x.disabled = true);
    const { data, error } = await sb.functions.invoke('luckor', { body: { action: 'air', t, a: b.dataset.a } });
    if (error || !data?.ok) { $('aerr').textContent = 'Svaret kunde inte sparas. Logga in och svara under Förfrågningar.'; app.querySelectorAll('[data-a]').forEach(x => x.disabled = false); return; }
    done(b.dataset.a === 'ja' ? 'Ert svar är sparat. Era svar på förfrågningar märks Bekräftad lucka den närmaste månaden.' : 'Ert svar är sparat.');
  });
}

// ---------- Fler fabriker i bolaget ----------
function factoriesCard() {
  const box = $('facs'); if (!box) return;
  const F = S.factories || [], ed = S.facEdit, f = ed === 'new' ? { products: [], iso: [], climate: {} } : F.find(x => x.id === ed);
  const list = F.map(x => `<div class="line" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span><b>${esc(x.name)}</b> <span class="sub">${esc(x.city || 'ort saknas')}${x.lat ? ', på kartan' : ''} · ${esc((x.products || []).join(', ').toLowerCase() || 'inga produkter')}${x.capacity_week ? ' · cirka ' + fmt(x.capacity_week) + ' m² per vecka' : ''}</span></span><span><button class="lnk" data-fed="${x.id}">Ändra</button> <button class="lnk" data-fdel="${x.id}" data-name="${esc(x.name)}">Ta bort</button></span></div>`).join('');
  const form = !f ? '' : `<div class="line"><h3 style="margin-top:6px">${ed === 'new' ? 'Ny fabrik' : 'Ändra ' + esc(f.name)}</h3>
    <div class="row"><div><label for="fn">Namn</label><input id="fn" value="${esc(f.name || '')}" placeholder="t.ex. Fabriken i Borås"></div><div><label for="fcy">Ort</label><select id="fcy">${cityOpts(f.city || '', true)}</select></div><div><label for="fadr">Adress (gata, ort)</label><input id="fadr" value="${esc(f.address || '')}"><div class="sub">${f.lat ? 'Hittad på kartan' : 'Utan adress räknas avståndet från orten'}</div></div></div>
    <label style="margin-top:8px">Produkter fabriken tillverkar</label><div>${PRODUCTS.map(x => `<label class="chk"><input type="checkbox" class="fpr" value="${esc(x)}" ${(f.products || []).includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('')}</div>
    <div class="row" style="margin-top:8px"><div><label for="fcap">Kapacitet, m² per vecka (ungefär)</label><input id="fcap" type="number" min="0" step="10" value="${esc(f.capacity_week ?? '')}"></div></div>
    <label style="margin-top:8px">Certifiering</label><div>${ISO.map(x => `<label class="chk"><input type="checkbox" class="fiso" value="${x}" ${(f.iso || []).includes(x) ? 'checked' : ''}>${ISOT[x]}</label>`).join('')}</div>
    <label style="margin-top:8px">EPD per produkt (frivilligt)</label>
    <div class="scroll"><table><thead><tr><th>Produkt</th><th>Kg CO2e A1–A3</th><th>Enhet</th><th>Registreringsnummer</th><th>Länk</th></tr></thead><tbody>${PRODUCTS.map(x => { const g = (f.climate || {})[x] || {}; return `<tr class="fgw" data-p="${esc(x)}"><td>${esc(x)}</td><td><input class="fgv" type="number" min="0" step="0.1" value="${esc(g.v ?? '')}" placeholder="tomt = generiskt"></td><td><select class="fgu">${Object.entries(GWPU).map(([k, t]) => `<option value="${k}" ${(g.u || 'ton') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></td><td><input class="fgr" value="${esc(g.reg || '')}"></td><td><input class="fgl" value="${esc(g.link || '')}" placeholder="https://"></td></tr>`; }).join('')}</tbody></table></div>
    <div class="err" id="ferr"></div><p><button class="btn2" id="fsave">Spara fabriken</button> <button class="lnk" id="fcancel">Avbryt</button></p></div>`;
  box.innerHTML = `<h3>Fler fabriker</h3><p class="sub" style="margin-top:0">Uppgifterna ovan gäller huvudfabriken. Har bolaget fler fabriker lägger ni till dem här. En förfrågan når er om någon av fabrikerna har produkten inom radien, och i svaret väljer ni vilken fabrik som levererar. Avstånd, transport och klimatnivå räknas från den fabriken. Kontrollerad EPD gäller än så länge bara huvudfabriken.</p>
  ${list}${form}${f ? '' : '<p><button class="btn2" id="fnew">Lägg till fabrik</button></p>'}`;
  if ($('fnew')) $('fnew').onclick = () => { S.facEdit = 'new'; factoriesCard(); };
  if ($('fcancel')) $('fcancel').onclick = () => { S.facEdit = null; factoriesCard(); };
  box.querySelectorAll('[data-fed]').forEach(b => b.onclick = () => { S.facEdit = b.dataset.fed; factoriesCard(); });
  box.querySelectorAll('[data-fdel]').forEach(b => b.onclick = async () => { if (!confirm(`Ta bort ${b.dataset.name}? Svar som redan lämnats från fabriken står kvar.`)) return; const { error } = await sb.from('factories').delete().eq('id', b.dataset.fdel); if (error) return flash(errText(error)); await loadFactories(); factoriesCard(); });
  if ($('fsave')) $('fsave').onclick = async () => {
    const e = $('ferr'), climate = {};
    box.querySelectorAll('.fgw').forEach(r => { const q = c => r.querySelector(c); const v = +String(q('.fgv').value).replace(',', '.'), u = q('.fgu').value, lv = calcLvl(r.dataset.p, v, u); const g = { lvl: lv == null ? '' : String(lv), v: v > 0 ? v : null, u, reg: q('.fgr').value.trim(), link: q('.fgl').value.trim() }; if (g.v || g.reg || g.link) climate[r.dataset.p] = g; });
    const d = { org_id: S.org.id, name: val('fn'), city: val('fcy') || null, address: val('fadr') || null, products: [...box.querySelectorAll('.fpr:checked')].map(x => x.value), capacity_week: +val('fcap') > 0 ? Math.round(+val('fcap')) : null, iso: [...box.querySelectorAll('.fiso:checked')].map(x => x.value), climate };
    if (!d.name) { e.textContent = 'Skriv fabrikens namn.'; return; }
    if (!d.city) { e.textContent = 'Välj fabrikens ort; den behövs för avstånd och transport.'; return; }
    if (!d.products.length) { e.textContent = 'Kryssa i minst en produkt.'; return; }
    if (d.address !== (f.address || null) || (d.address && !f.lat)) { const g = await geocode(d.address); d.lat = g?.lat ?? null; d.lng = g?.lng ?? null; }
    const { error } = ed === 'new' ? await sb.from('factories').insert(d) : await sb.from('factories').update(d).eq('id', ed);
    if (error) { e.textContent = errText(error); return; }
    S.facEdit = null; await loadFactories(); factoriesCard();
  };
}

// ---------- Fler användare i bolaget ----------
async function usersCard() {
  const box = $('users'); if (!box) return;
  const [{ data: M, error }, { data: I }] = await Promise.all([sb.rpc('org_members'), sb.from('org_invites').select('*').eq('org_id', S.org.id).is('accepted_at', null).order('created_at')]);
  if (error) { box.innerHTML = '<h3>Användare</h3><p class="sub">Användarna kan inte visas just nu.</p>'; return; }
  const link = t => location.origin + location.pathname + '#inbjudan?t=' + t;
  const open = (I || []).filter(i => new Date(i.expires_at) > new Date());
  box.innerHTML = `<h3>Användare</h3><p class="sub" style="margin-top:0">Alla användare i bolaget ser och gör samma saker: förfrågningar, svar, luckor och profilen.</p>
  ${(M || []).map(m => `<div class="line" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span><b>${esc(m.full_name || m.email)}</b> <span class="sub">${esc(m.email)}${m.me ? ' (du)' : ''}</span></span>${m.me ? '' : `<button class="lnk" data-rm="${m.id}" data-name="${esc(m.full_name || m.email)}">Ta bort</button>`}</div>`).join('')}
  ${open.map(i => `<div class="line" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${esc(i.email)} <span class="tag">Inbjuden</span> <span class="sub">gäller till ${day(i.expires_at)}</span></span><span><button class="btn2" data-copy="${esc(link(i.token))}">Kopiera länk</button> <button class="lnk" data-idel="${i.id}">Ta bort</button></span></div>`).join('')}
  <div class="row line"><div><label for="ivem">Bjud in en kollega (e-post)</label><input id="ivem" type="email" placeholder="namn@foretag.se"></div></div>
  <div class="err" id="iverr"></div><p><button class="btn2" id="ivgo">Skapa inbjudan</button></p>
  <p class="sub">Skicka länken till kollegan. Den gäller i 14 dagar och bara för den e-postadressen.</p>`;
  $('ivgo').onclick = async () => {
    const em = val('ivem').toLowerCase(), e = $('iverr'); e.className = 'err'; e.textContent = '';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { e.textContent = 'Skriv en giltig e-postadress.'; return; }
    const { data, error } = await sb.from('org_invites').insert({ org_id: S.org.id, email: em }).select().single();
    if (error) { e.textContent = /duplicate|unique/i.test(error.message) ? 'Det finns redan en inbjudan till den adressen.' : errText(error); return; }
    await usersCard(); const c = $('iverr'); c.className = 'ok'; c.innerHTML = `Inbjudan skapad. Skicka länken till ${esc(em)}: <code style="word-break:break-all">${esc(link(data.token))}</code>`;
  };
  box.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Kopierad'; } catch { prompt('Kopiera länken:', b.dataset.copy); } });
  box.querySelectorAll('[data-idel]').forEach(b => b.onclick = async () => { const { error } = await sb.from('org_invites').delete().eq('id', b.dataset.idel); if (error) return flash(errText(error)); usersCard(); });
  box.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm(`Ta bort ${b.dataset.name} från bolaget? Personen kan då inte längre se bolagets förfrågningar.`)) return; const { error } = await sb.rpc('remove_member', { uid: b.dataset.rm }); if (error) return flash(errText(error)); usersCard(); });
}

// Inbjudan: kollegan skapar sitt konto och hamnar i samma bolag, utan organisationsnummer
async function vInvite() {
  if (!S.session) { $('nav').innerHTML = ''; $('who').innerHTML = ''; }
  const t = new URLSearchParams(location.hash.slice(location.hash.indexOf('?') + 1)).get('t') || '';
  const { data } = /^[0-9a-f-]{36}$/i.test(t) ? await sb.rpc('invite_info', { t }) : { data: null };
  const inv = (data || [])[0];
  if (!inv) { app.innerHTML = '<div class="narrow"><div class="card"><h2>Inbjudan</h2><p>Inbjudan gäller inte längre. Be din kollega skapa en ny under Företagsprofil, Användare.</p></div></div>'; return; }
  if (S.session) { app.innerHTML = `<div class="narrow"><div class="card"><h2>Inbjudan till ${esc(inv.company)}</h2><p>Du är inloggad med ett annat konto. Logga ut och öppna länken igen för att skapa kontot för ${esc(inv.email)}.</p></div></div>`; return; }
  app.innerHTML = `<div class="narrow"><div class="card"><h2>Inbjudan till ${esc(inv.company)}</h2><p>Skapa ditt konto för att arbeta i bolagets Slotcast.</p>
  <label for="ie">E-post</label><input id="ie" type="email" value="${esc(inv.email)}" disabled>
  <label for="in" style="margin-top:10px">Ditt namn</label><input id="in" autocomplete="name">
  <label for="ip" style="margin-top:10px">Lösenord (minst 8 tecken)</label><input id="ip" type="password" autocomplete="new-password">
  <label class="chk" style="margin-top:10px"><input type="checkbox" id="iterms">Jag godkänner att uppgifterna sparas för att använda Slotcast enligt <a href="#integritet" target="_blank" rel="noopener">integritetspolicyn</a>.</label>
  <div id="ierr" class="err"></div><p><button class="btn" id="igo">Skapa konto</button></p></div></div>`;
  $('igo').onclick = async () => {
    const e = $('ierr'); e.className = 'err'; e.textContent = '';
    if (!val('in')) { e.textContent = 'Skriv ditt namn.'; return; }
    if ($('ip').value.length < 8) { e.textContent = 'Lösenordet måste vara minst 8 tecken.'; return; }
    if (!$('iterms').checked) { e.textContent = 'Kryssa i att du godkänner att uppgifterna sparas.'; return; }
    $('igo').disabled = true;
    const { data: d, error } = await sb.auth.signUp({ email: inv.email, password: $('ip').value, options: { data: { invite: t, contact: val('in') }, emailRedirectTo: location.origin + location.pathname } });
    $('igo').disabled = false;
    if (error) { e.textContent = /database error|saving new user/i.test(error.message || '') ? 'Kontot kunde inte skapas. Inbjudan kan ha gått ut eller adressen redan ha ett konto. Be din kollega om en ny inbjudan.' : errText(error); return; }
    if (!d.session) { e.className = 'ok'; e.textContent = `Klart. Vi har skickat ett mejl till ${inv.email}. Klicka på länken i mejlet för att bekräfta adressen och logga sedan in.`; }
    else { history.replaceState(null, '', location.pathname); }
  };
}

function vRecovery() {
  $('nav').innerHTML = '';
  app.innerHTML = `<div class="narrow"><div class="card"><h2>Välj nytt lösenord</h2>
  <label for="np" style="margin-top:12px">Nytt lösenord (minst 8 tecken)</label><input id="np" type="password" autocomplete="new-password">
  <div id="nerr" class="err"></div><p><button class="btn" id="ngo">Spara lösenord</button></p></div></div>`;
  $('ngo').onclick = async () => { if ($('np').value.length < 8) { $('nerr').textContent = 'Lösenordet måste vara minst 8 tecken.'; return; } const { error } = await sb.auth.updateUser({ password: $('np').value }); if (error) { $('nerr').textContent = errText(error); return; } S.recovery = false; history.replaceState(null, '', location.pathname); await loadMe(); S.flash = 'Lösenordet är ändrat.'; render(); };
}

// ---------- Navigering ----------
function views() {
  const o = S.org, v = [];
  if (isBuyer(o)) { v.push(['ny', 'Ny förfrågan']); v.push(['mina', 'Mina förfrågningar']); v.push(['luckor', 'Lediga luckor']); }
  if (isFactory(o)) { v.push(['inkorg', 'Förfrågningar']); }
  v.push(['profil', 'Företagsprofil']);
  if (S.profile?.is_admin) v.push(['admin', 'Admin']);
  if (S.profile?.is_admin && S.editReq?._admin && !v.some(x => x[0] === 'ny')) v.push(['ny', 'Rätta förfrågan']);
  return v;
}
function go(v, keep) { if (!keep) S.editReq = null; S.view = v; S.flash = ''; location.hash = v; render(); }

window.addEventListener('hashchange', () => { if (location.hash === '#integritet' || location.hash === '#vagledning' || location.hash.startsWith('#affar') || location.hash.startsWith('#luft') || location.hash.startsWith('#inbjudan') || S.policy) render(); });

function render() {
  app.classList.remove('full');
  S.policy = location.hash === '#integritet' || location.hash === '#vagledning';
  if (S.policy) return vPolicy();
  if (location.hash.startsWith('#affar?')) return vAffar();
  if (location.hash.startsWith('#luft?')) return vLuft();
  if (location.hash.startsWith('#inbjudan?')) return vInvite();
  if (S.recovery) return vRecovery();
  if (!S.session) return vAuth();
  if (!S.profile || !S.org) { app.innerHTML = '<div class="card">Kontot saknar företagsprofil. Kontakta Slotcast.</div>'; return; }
  const vs = views();
  if (!S.view) S.view = (location.hash.slice(1) && vs.some(x => x[0] === location.hash.slice(1))) ? location.hash.slice(1) : vs[0][0];
  if (!vs.some(x => x[0] === S.view)) S.view = vs[0][0];
  $('nav').innerHTML = vs.map(([k, t]) => `<button data-go="${k}" class="${S.view === k ? 'on' : ''}">${esc(t)}<span class="n" id="n-${k}" style="display:none"></span></button>`).join('');
  $('nav').querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  $('who').innerHTML = `<span>${esc(S.org.name)} · ${ROLES[S.org.role]}${S.profile.is_admin ? ' · admin' : ''}</span><button id="out">Logga ut</button>`;
  $('out').onclick = async () => { await sb.auth.signOut(); S.view = null; };
  let top = '';
  if (S.org.status === 'avstangd') top += '<div class="banner"><span>Företaget är avstängt från Slotcast. Kontakta oss om det är fel.</span></div>';
  if (S.flash) top += `<div class="banner"><span>${esc(S.flash)}</span><button class="lnk" id="fx">Stäng</button></div>`;
  app.innerHTML = top + '<div id="v"><div class="card">Laddar…</div></div>';
  if ($('fx')) $('fx').onclick = () => { S.flash = ''; render(); };
  const V = { ny: vNew, mina: vMine, luckor: vGaps, inkorg: vInbox, profil: vProfile, admin: vAdmin }[S.view];
  V($('v')).catch(e => { $('v').innerHTML = `<div class="card err">Något gick fel: ${esc(errText(e))}</div>`; });
}

// ---------- Profil ----------
async function vProfile(el) {
  const o = S.org;
  const [{ data: EC }, { data: FS }] = isFactory(o) ? await Promise.all([sb.from('epd_checks').select('*').eq('org_id', o.id), sb.rpc('my_fee_status')]) : [{ data: [] }, { data: [] }];
  const chk = (p, g) => { const c = (EC || []).find(c => c.product === p); if (!c) return ''; const same = (c.reg || '') === (g.reg || '') && +c.value === +g.v && (c.unit || 'ton') === (g.u || 'ton') && (!c.valid_until || c.valid_until >= new Date().toISOString().slice(0, 10)); return same ? '<span class="tag ok">Kontrollerad</span>' : '<span class="tag dev">Ändrad efter kontroll</span>'; };
  const fs = (FS || [])[0] || {}, nq = nextQ();
  const feeCard = isFactory(o) ? `<div class="card"><h3>Avgift</h3>${Date.now() < Date.parse(FREE_UNTIL) ? '<p>Gratis till och med 31 mars 2027.</p>' : fs.level ? `<p>${qName(fs.quarter)}: <b>${FEE[fs.level][0]}</b>, ${fmt(fs.monthly_fee)} kr i månaden. Vunnet föregående kvartal: ${fmt(fs.won_prev)} kr.</p>` : '<p>Nivån för kvartalet är inte räknad än.</p>'}
  <p>Vunnet sedan senaste omräkningen: <b>${fmt(fs.won_now)} kr</b> (${fmt(fs.deals_now)} ${+fs.deals_now === 1 ? 'affär' : 'affärer'}). ${nq < new Date(FREE_UNTIL) ? 'Avgiften börjar 1 april 2027 och räknas då på det ni vinner januari–mars 2027.' : `Det ger ${qName(nq).toLowerCase()} nivån <b>${FEE[fs.next_level || 'start'][0]}</b>, ${fmt(fs.next_fee || 995)} kr i månaden.`}</p>
  <div class="scroll"><table><thead><tr><th>Steg</th><th>Vunnet föregående kvartal</th><th class="num">Pris per månad</th></tr></thead><tbody>${Object.values(FEE).map(([n, p, r]) => `<tr><td>${n}</td><td>${r}</td><td class="num">${fmt(p)} kr</td></tr>`).join('')}</tbody></table></div>
  <p class="sub">Vunnet värde är mängd gånger riktpris på förfrågningar där köparen har valt er och svarat Ja på Blev det affär?. Affären räknas till kvartalet då köparen valde er. Nivån räknas om den 1 januari, april, juli och oktober och gäller hela kvartalet. Från steg Aktiv blir avgiften aldrig mer än 2 % av det ni har vunnit. Ett pris per bolag.</p></div>` : '';
  el.innerHTML = `<h1>Företagsprofil</h1><div class="card">
  <p class="sub" style="margin-top:0">Status: <span class="tag ${o.status==='verifierad'?'ok':''}">${STATUS[o.status]}</span> · inloggad som ${esc(S.profile.email)}</p>
  <label>Roll</label><div>${Object.entries(ROLES).map(([k, t]) => `<label class="chk"><input type="radio" name="role" value="${k}" ${o.role === k ? 'checked' : ''}>${t}</label>`).join('')}</div>
  <div class="row" style="margin-top:10px"><div><label>Organisationsnummer</label>${o.org_nr ? `<p style="margin:6px 0">${esc(orgnrShow(o.country, o.org_nr))} (${COUNTRIES[o.country] || ''})</p><div>${regLine(o)}</div><div class="sub">Numret ändras av Slotcast.</div>` : `<div style="display:flex;gap:6px"><select id="pco" style="width:auto">${Object.entries(COUNTRIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input id="pon" inputmode="numeric" placeholder="${ORGNR_HINT.SE}"></div><div class="sub">Fyll i bolagets organisationsnummer. Ett konto per bolag.</div>`}</div></div>
  <div class="row" style="margin-top:10px"><div><label for="co">Företag</label><input id="co" value="${esc(o.name)}"></div><div><label for="ct">Kontaktperson</label><input id="ct" value="${esc(o.contact_name)}"></div></div>
  <div class="row" style="margin-top:10px"><div><label for="ph">Telefon</label><input id="ph" value="${esc(o.phone)}"></div><div><label for="em">E-post för kontakt</label><input id="em" type="email" value="${esc(o.email)}"></div><div><label for="cy">Ort</label><select id="cy">${cityOpts(o.city, true)}</select></div></div>
  <div class="row" style="margin-top:10px"><div><label for="adr" id="adrl">Adress</label><input id="adr" value="${esc(o.address || '')}" placeholder="Gata, ort"><div class="sub" id="adrs">${o.lat ? 'Hittad på kartan' : o.address ? 'Inte hittad på kartan än; avstånd räknas från orten' : 'Utan adress räknas avståndet från orten'}</div></div></div>
  <div id="fx2" class="line"><h3>Fabrik</h3><label style="margin-top:8px">Produkter ni tillverkar</label>
  <div>${PRODUCTS.map(x => `<label class="chk"><input type="checkbox" class="pr" value="${esc(x)}" ${(o.products || []).includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('')}</div>
  <div class="row" style="margin-top:12px"><div><label for="cap">Kapacitet, m² per vecka (ungefär)</label><input id="cap" type="number" min="0" step="10" value="${esc(o.capacity_week ?? '')}" placeholder="t.ex. 400"><div class="sub">Fabrikens normala produktion, inte ledig kapacitet. Visas för köparen i era svar.</div></div></div>
  <h3 style="margin-top:16px">Certifiering</h3>
  <div>${ISO.map(x => `<label class="chk"><input type="checkbox" class="iso" value="${x}" ${(o.iso || []).includes(x) ? 'checked' : ''}>${ISOT[x]}</label>`).join('')}</div>
  <p class="sub" style="margin:4px 0 0">Visas för köparen i era svar.</p>
  <h3 style="margin-top:16px">Klimat (frivilligt)</h3>
  <p class="sub" style="margin:4px 0 8px">Har ni en EPD? Fyll i klimatpåverkan för tillverkningen (A1–A3, raden GWP-GHG, annars GWP-total), helst per ton. Slotcast räknar fram er klimatnivå enligt Svensk Betongs vägledning (nivå 1–4, samt nivå 5–6 som Slotcast har lagt till) och kontrollerar EPD:n mot registret. En kontrollerad EPD märks Kontrollerad EPD i era svar; ändrar ni värde eller nummer kontrolleras den igen. Har ni ingen EPD kan ni lämna raden tom; då visas ett generiskt värde för produkten. <a href="#vagledning" target="_blank" rel="noopener">Hur får vi en EPD? Läs vägledningen.</a></p>
  <div class="scroll"><table><thead><tr><th>Produkt</th><th>Klimatpåverkan A1–A3, kg CO2e</th><th>Enhet</th><th>Klimatnivå</th><th class="num">Typvärde / generiskt, kg per ton</th><th>EPD-registreringsnummer</th><th>Länk till EPD</th><th>Kontroll</th></tr></thead><tbody>
  ${PRODUCTS.map(x => { const g = (o.climate || {})[x] || {}; return `<tr class="gw" data-p="${esc(x)}"><td>${esc(x)}</td><td><input class="gv" type="number" min="0" step="0.1" value="${esc(g.v ?? '')}" placeholder="tomt = generiskt"></td><td><select class="gu" style="min-width:110px">${Object.entries(GWPU).map(([k, t]) => `<option value="${k}" ${(g.u || 'ton') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></td><td class="cl"></td><td class="num sub">${TYP[x]} / ${GEN[x]}</td><td><input class="gr" value="${esc(g.reg || '')}" placeholder="t.ex. EPD-IES-0012345"></td><td><input class="gl" value="${esc(g.link || '')}" placeholder="https://"></td><td>${chk(x, g)}</td></tr>`; }).join('')}
  </tbody></table></div>
  <p class="sub" style="margin:6px 0 0">Typvärdet är vad en vanlig betong av produkten brukar ha. Generiskt värde är typvärdet plus 25 % (Boverkets påslag för konservativa värden) och används när EPD saknas. Per m² räknar Slotcast om till per ton med en typisk elementtjocklek (sandwichvägg 150 + 80 mm betong, sockel 100 + 50 mm), så ange helst per ton. Per m³ gäller färdigt element inklusive armering, inte enbart betongmassan. Länken till er EPD visas för köparen när ni har valts.</p>
  <div style="display:none"><input id="t30" type="number" value="${esc(o.t30)}"><input id="t300" type="number" value="${esc(o.t300)}"></div></div>
  <div id="perr" class="err"></div><p><button class="btn" id="psave">Spara profil</button></p></div>
  ${feeCard}
  ${isFactory(o) ? '<div class="card" id="facs"></div>' : ''}
  <div class="card" id="users"><h3>Användare</h3><p class="sub">Laddar…</p></div>
  <div class="card"><h3>Lösenord</h3><div class="row" style="margin-top:8px"><div><label for="np2">Nytt lösenord</label><input id="np2" type="password" autocomplete="new-password"></div></div><div id="pwerr" class="err"></div><p><button class="btn2" id="pwsave">Byt lösenord</button></p></div>`;
  const tog = () => { const r = el.querySelector('input[name=role]:checked').value; $('fx2').style.display = r !== 'kopare' ? '' : 'none'; $('adrl').textContent = r !== 'kopare' ? 'Fabrikens adress (gata, ort), för vägavstånd' : 'Adress'; $('adrs').style.display = r !== 'kopare' ? '' : 'none'; };
  el.querySelectorAll('input[name=role]').forEach(r => r.onchange = tog); tog();
  usersCard(); factoriesCard();
  const showLvl = r => { const v = +String(r.querySelector('.gv').value).replace(',', '.'), lv = calcLvl(r.dataset.p, v, r.querySelector('.gu').value); r.querySelector('.cl').innerHTML = lv == null ? '<span class="sub">Generiskt</span>' : `<b>${esc(lvlTxt(lv))}</b>`; };
  el.querySelectorAll('.gw').forEach(r => { showLvl(r); r.querySelector('.gv').oninput = () => showLvl(r); r.querySelector('.gu').onchange = () => showLvl(r); });
  $('psave').onclick = async () => {
    const role = el.querySelector('input[name=role]:checked').value, products = [...el.querySelectorAll('.pr:checked')].map(x => x.value), e = $('perr');
    const climate = {}; el.querySelectorAll('.gw').forEach(r => { const q = c => r.querySelector(c); const v = +String(q('.gv').value).replace(',', '.'); const u = q('.gu').value, lv = calcLvl(r.dataset.p, v, u); const g = { lvl: lv == null ? '' : String(lv), v: v > 0 ? v : null, u, reg: q('.gr').value.trim(), link: q('.gl').value.trim() }; if (g.v || g.reg || g.link) climate[r.dataset.p] = g; });
    const iso = [...el.querySelectorAll('.iso:checked')].map(x => x.value);
    if (!o.org_nr && val('pon') && !orgnrValid(val('pco'), val('pon'))) { e.textContent = `Organisationsnumret är inte giltigt för ${COUNTRIES[val('pco')]} (${ORGNR_HINT[val('pco')]}).`; return; }
    const d = { ...(!o.org_nr && val('pon') ? { country: val('pco'), org_nr: orgnrClean(val('pco'), val('pon')) } : {}), role, name: val('co'), contact_name: val('ct'), phone: val('ph'), email: val('em'), city: val('cy') || null, products, t30: +val('t30') || 120, t300: +val('t300') || 342, climate, iso, capacity_week: +val('cap') > 0 ? Math.round(+val('cap')) : null };
    if (!d.name) { e.textContent = 'Skriv företagets namn.'; return; }
    d.address = val('adr') || null;
    if (d.address !== (o.address || null) || (d.address && !o.lat)) { const g = await geocode(d.address); d.lat = g?.lat ?? null; d.lng = g?.lng ?? null; }
    if (role !== 'kopare' && !d.city) { e.textContent = 'Välj fabrikens ort.'; return; }
    if (role !== 'kopare' && !products.length) { e.textContent = 'Kryssa i minst en produkt.'; return; }
    const { data, error } = await sb.from('organizations').update(d).eq('id', o.id).select().single();
    if (error) { e.textContent = errText(error); return; }
    S.org = data; flash('Profilen är sparad.');
  };
  $('pwsave').onclick = async () => { const p = $('np2').value, e = $('pwerr'); if (p.length < 8) { e.textContent = 'Minst 8 tecken.'; return; } const { error } = await sb.auth.updateUser({ password: p }); e.className = error ? 'err' : 'ok'; e.textContent = error ? errText(error) : 'Lösenordet är bytt.'; };
}

// ---------- Volymkontroll ----------
// Under 100 m² eller 4 000 m² och uppåt på någon produktrad: förfrågan väntar på granskning innan fabrikerna ser den.
// Databasen sätter flaggan; här ber vi bara funktionen "granskning" mejla admin. Köparen får inget besked.
const REVIEW_MIN = 100, REVIEW_MAX = 4000;
const lineM2 = l => l.unit === 'lm' ? (l.height_mm > 0 ? l.qty * l.height_mm / 1000 : null) : l.unit === 'st' ? null : +l.qty;
const outside = l => { const a = lineM2(l); return a != null && (a < REVIEW_MIN || a >= REVIEW_MAX); };
const review = id => { sb.functions.invoke('granskning', { body: { request_id: id } }).catch(() => {}); };
const REVIEW = { ok: '', granskas: 'Granskas', godkand: 'Godkänd', avbojd: 'Avböjd' };

// ---------- Köpare: ny förfrågan ----------
async function vNew(el) {
  const R0 = S.editReq || null;
  el.innerHTML = `<h1>${R0 ? (R0._admin ? 'Rätta förfrågan' : 'Ändra förfrågan') : 'Ny förfrågan'}</h1><div class="card">${R0?._admin ? '<div class="note"><b>Admin:</b> ni rättar köparens förfrågan. Den publiceras inte förrän ni godkänner den under Admin. Köparen får inget besked.</div>' : ''}${R0 && !R0._admin ? '<div class="note">Fabriker som redan har svarat ser att förfrågan är uppdaterad och ombeds kontrollera sitt svar. Rader där ni har valt fabrik är låsta.</div>' : ''}
  <p class="sub" style="margin-top:0">En grov uppskattning räcker. Förfrågan går anonymt till fabriker nära projektet som tillverkar produkterna. De svarar inom sju arbetsdagar med riktpris, leveransveckor, transport och klimatnivå. När ni valt fabrik ser ni varandras namn och fabriken lämnar fast offert.</p>
  <div id="lines"></div><button class="lnk" id="addl">+ Lägg till produktrad</button>
  <div class="row" style="margin-top:12px"><div><label for="addr">Projektets adress</label><input id="addr" placeholder="Gata, ort"></div><div><label for="dc">Närmaste ort i listan (för avstånd)</label><select id="dc">${cityOpts(S.org.city && CITIES[S.org.city] && !S.org.city.includes('(') ? S.org.city : '', false)}</select></div></div>
  <div class="row" style="margin-top:12px"><div><label for="w1">Första leveransvecka</label><select id="w1">${weekOpts(WEEKS[8])}</select></div><div><label for="w2">Sista leveransvecka</label><select id="w2">${weekOpts(WEEKS[10])}</select></div>
  <div><label for="all">Leverantörer</label><select id="all"><option value="1">Allt från en fabrik</option><option value="0">Delar ok</option></select></div>
  <div><label for="draw">Tillverkningsritningar</label><select id="draw"><option>Finns</option><option>Tas fram av oss</option><option>Ska tas fram av fabriken</option></select></div></div>
  <div class="row" style="margin-top:12px"><div><label for="clim">Klimatkrav (valfritt)</label><select id="clim">${reqOpts(R0?.min_climate_level)}</select></div><div><label for="epdr">EPD</label><select id="epdr"><option value="">Krävs inte</option><option value="1" ${R0?.epd_required ? 'selected' : ''}>Krävs</option></select></div><div style="flex:2 1 320px"><p class="sub" style="margin:22px 0 0">Klimatnivå, EPD och CO2 visas för alla svar ändå. Ställer ni krav kommer svar som uppfyller kraven först.</p></div></div>
  <div class="row" style="margin-top:12px"><div><label class="chk"><input type="checkbox" id="urg" ${R0?.urgent ? 'checked' : ''}>Brådskande</label><div class="sub">Förfrågan når då också fabriker i Sverige och Danmark upp till 500 km bort som har en lucka i era leveransveckor. Fabriker behöver oftast tillverkningsritningar 6–8 veckor före produktion.</div></div></div>
  <div class="soon" style="margin-top:14px">Ladda upp ritningar och underlag · <b>kommer snart</b>. Tills vidare skickar ni underlaget direkt till fabriken när ni har valt den.</div>
  <div id="nerr" class="err"></div><p><button class="btn" id="send">${R0 ? 'Spara ändringar' : 'Skicka förfrågan'}</button>${R0 ? ' <button class="lnk" id="cancel">Avbryt</button>' : ''}</p></div>`;
  const removedIds = [];
  const lines = $('lines');
  lines.addEventListener('change', ev => { if (!ev.target.matches('.l1s, .l2s, .l3s')) return; const i = ev.target.nextElementSibling; i.style.display = ev.target.value === 'x' ? '' : 'none'; if (ev.target.value === 'x') i.focus(); });
  const kb = p => p === 'Balkong' ? `<div class="row"><div><label>Yta per balkong (m²)</label><input class="lba" type="number" min="0.5" step="0.1"></div><div><label>Antal balkonger</label><input class="lbn" type="number" min="1"></div><div><label>Plattjocklek (mm), för vikt</label><input class="lbt" type="number" min="50" value="220"></div></div>`
    : p === 'Trappa' ? `<div class="row"><div><label>Antal trappor</label><input class="ltn" type="number" min="1"></div><div><label>Höjd per trappa (mm)</label><input class="lth" type="number" min="500" step="10" placeholder="t.ex. 2800"></div><div><label>Kravställning (valfri)</label><input class="lk" placeholder="t.ex. rak, 1 200 mm bred"></div></div>`
    : LAYERED.includes(p) ? `<div class="row">${skiktField('l1', 'Innerskiva')}${skiktField('l2', 'Isolering')}${skiktField('l3', 'Ytterskiva')}</div>`
    : SUBS[p] ? `<div class="row"><div style="flex:0 1 220px"><label>Typ</label><select class="ls">${SUBS[p].map(o => `<option>${esc(o)}</option>`).join('')}</select></div><div><label>Kravställning (mm)</label><input class="lk" placeholder="t.ex. 50"></div></div>`
    : `<label>Kravställning (mm)</label><input class="lk" placeholder="t.ex. 200">`;
  const add = pre => {
    if (pre && pre.chosen_org_id) { const d = document.createElement('div'); d.className = 'line'; d.innerHTML = `<h3>${lineText(pre)}</h3><p class="sub">${lineSub(pre)} · <span class="tag acc">Fabrik vald, raden är låst</span></p>`; lines.appendChild(d); return; }
    const d = document.createElement('div'); d.className = 'ln line'; const p0 = pre?.product || PRODUCTS[0]; if (pre) d.dataset.id = pre.id;
    d.innerHTML = `<div class="row"><div style="flex:0 1 220px"><label>Produkt</label><select class="lp">${PRODUCTS.map(x => `<option ${x === p0 ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div><div class="kb" style="flex:1 1 360px">${kb(p0)}</div></div>
    <div class="row r2" style="margin-top:8px"><div style="flex:0 1 110px"><label>Enhet</label><select class="lu"><option value="m2">m²</option><option value="lm">lm</option></select></div><div><label>Mängd</label><input class="lm" type="number" min="1"></div><div><label>Elementhöjd (mm) <span class="sub lhr">valfri</span></label><input class="lh" type="number" min="100" step="10"></div><div><label>Antal element, cirka</label><input class="le" type="number" min="1"></div><div class="ltw"><label>Betong (mm), för vikt</label><input class="lt" type="number" min="20" value="${MM[p0]}"></div><div class="law"><label>Armering, kg per m²</label><input class="la" type="number" min="0" step="0.5"></div></div>
    ${(lines.querySelectorAll('.ln').length || pre) ? '<button class="lnk rm">Ta bort raden</button>' : ''}`;
    lines.appendChild(d);
    // Undertyp för plattbärlag styr betongtjockleken för vikten
    const exu = () => { const p = d.querySelector('.lp').value, ls = d.querySelector('.ls'); if (ls) ls.onchange = () => { d.querySelector('.lt').value = SUBMM[ls.value] || MM[p]; }; };
    const tog = p => { d.querySelector('.r2').style.display = SPECIAL.includes(p) ? 'none' : ''; d.querySelector('.ltw').style.display = LAYERED.includes(p) ? 'none' : ''; d.querySelector('.law').style.display = WALLS.includes(p) ? '' : 'none'; }; tog(p0);
    d.querySelector('.lu').onchange = e => { d.querySelector('.lhr').textContent = e.target.value === 'lm' ? 'krävs vid lm' : 'valfri'; };
    d.querySelector('.lp').onchange = e => { const p = e.target.value; d.querySelector('.kb').innerHTML = kb(p); d.querySelector('.lt').value = SUBS[p] ? SUBMM[SUBS[p][0]] : MM[p]; tog(p); exu(); };
    if (SUBS[p0] && !pre) d.querySelector('.lt').value = SUBMM[SUBS[p0][0]];
    d.querySelector('.rm')?.addEventListener('click', () => { if (lines.querySelectorAll('.ln').length < 2) return; if (d.dataset.id) removedIds.push(d.dataset.id); d.remove(); });
    // Kravställning i mm följer med till "Betong (mm), för vikt"
    d.addEventListener('input', ev => { if (!ev.target.classList.contains('lk') || SPECIAL.includes(d.querySelector('.lp').value)) return; const m = ev.target.value.match(/\d+/); if (m) d.querySelector('.lt').value = m[0]; });
    if (pre) {
      const q = c => d.querySelector(c), set = (c, v) => { if (q(c) && v != null) q(c).value = v; };
      set('.lu', pre.unit === 'st' ? 'm2' : pre.unit); set('.lm', pre.qty); set('.lh', pre.height_mm); set('.le', pre.elements); set('.la', pre.arm);
      if (pre.product === 'Balkong') { set('.lba', pre.elements ? Math.round(pre.qty / pre.elements * 10) / 10 : ''); set('.lbn', pre.elements); set('.lbt', pre.concrete_mm); }
      else if (pre.product === 'Trappa') { set('.ltn', pre.qty); set('.lth', pre.height_mm); set('.lk', pre.spec); }
      else if (LAYERED.includes(pre.product)) { skiktSet(d, 'l1', pre.t1); skiktSet(d, 'l2', pre.t2); skiktSet(d, 'l3', pre.t3); }
      else if (SUBS[pre.product]) { const sub = subOf(pre); set('.ls', sub); set('.lk', (pre.spec || '').slice(sub.length).replace(/^\s*·\s*/, '').replace(/\s*mm$/, '')); set('.lt', pre.concrete_mm); }
      else { set('.lk', (pre.spec || '').replace(/\s*mm$/, '')); set('.lt', pre.concrete_mm); }
      if (pre.unit === 'lm') q('.lhr').textContent = 'krävs vid lm';
    }
    exu();
  };
  if (R0) {
    (R0.request_lines || []).filter(l => !l.removed).sort((a, b) => a.created_at.localeCompare(b.created_at)).forEach(add);
    if (!lines.querySelector('.ln') && !lines.children.length) add();
    if (R0.addr) $('addr').value = R0.addr; if (R0.city) $('dc').value = R0.city;
    if (WEEKS.includes(R0.first_week)) $('w1').value = R0.first_week; if (WEEKS.includes(R0.last_week)) $('w2').value = R0.last_week;
    $('all').value = R0.all_from_one ? '1' : '0'; if (R0.drawings) $('draw').value = R0.drawings;
    $('cancel').onclick = () => go(R0._admin ? 'admin' : 'mina');
  } else add();
  $('addl').onclick = () => add();
  $('send').onclick = async () => {
    const e = $('nerr'); e.textContent = '';
    const out = [...lines.querySelectorAll('.ln')].map(d => { const q = c => d.querySelector(c); const p = q('.lp').value; const n = { _id: d.dataset.id || null, product: p, unit: q('.lu').value, qty: +q('.lm').value, height_mm: +q('.lh').value || null, elements: +q('.le').value || null, arm: WALLS.includes(p) ? (+String(q('.la').value).replace(',', '.') || null) : null };
      if (p === 'Balkong') { const a = +String(q('.lba').value).replace(',', '.') || 0, c = +q('.lbn').value || 0; Object.assign(n, { unit: 'm2', qty: Math.round(a * c * 10) / 10, elements: c || null, height_mm: null, arm: null, concrete_mm: +q('.lbt').value || MM[p], spec: a ? a.toLocaleString('sv-SE') + ' m² per balkong' : null }); return n; }
      if (p === 'Trappa') { const c = +q('.ltn').value || 0; Object.assign(n, { unit: 'st', qty: c, elements: c || null, height_mm: +q('.lth').value || null, arm: null, spec: q('.lk').value.trim() || null }); return n; }
      if (LAYERED.includes(p)) { n.t1 = skiktVal(d, 'l1'); n.t2 = skiktVal(d, 'l2'); n.t3 = skiktVal(d, 'l3'); n.spec = `${n.t1 || 0} + ${n.t2 || 0} + ${n.t3 || 0} mm`; }
      else { n.spec = q('.lk').value.trim() || null; if (n.spec && /^[\d\s+,.]+$/.test(n.spec)) n.spec += ' mm'; if (SUBS[p]) n.spec = q('.ls').value + (n.spec ? ' · ' + n.spec : ''); n.concrete_mm = +q('.lt').value || MM[p]; }
      return n; });
    if (!out.length && !(R0 && lines.children.length)) { e.textContent = 'Lägg till minst en produktrad.'; return; }
    if (out.some(l => !(l.qty > 0) || !(l.elements > 0))) { e.textContent = 'Ange mängd och antal på varje rad (yta och antal för balkonger, antal för trappor).'; return; }
    if (out.some(l => LAYERED.includes(l.product) && !(l.t1 > 0 && l.t2 > 0 && l.t3 > 0))) { e.textContent = 'Välj innerskiva, isolering och ytterskiva (mm) på sandwich- och sockelrader.'; return; }
    if (out.some(l => l.product === 'Trappa' && !(l.height_mm > 0))) { e.textContent = 'Ange höjd per trappa i mm.'; return; }
    if (out.some(l => l.unit === 'lm' && !(l.height_mm > 0))) { e.textContent = 'Ange elementhöjd på rader där mängden är i lm.'; return; }
    if (!val('dc')) { e.textContent = 'Välj närmaste ort i listan.'; return; }
    if (+val('w2') < +val('w1')) { e.textContent = 'Sista leveransveckan kan inte vara före den första.'; return; }
    $('send').disabled = true;
    const g = val('addr') && (!R0 || val('addr') !== (R0.addr || '') || !R0.lat) ? await geocode(val('addr')) : null;
    const head = { kind: 'offert', ...(g || !val('addr') ? { lat: g?.lat ?? null, lng: g?.lng ?? null } : {}), addr: val('addr') || null, city: val('dc'), first_week: +val('w1'), last_week: +val('w2'), all_from_one: val('all') === '1', drawings: val('draw'), min_climate_level: +val('clim') || 0, epd_required: !!val('epdr'), ...($('urg')?.checked || R0?.urgent ? { urgent: !!$('urg')?.checked } : {}) };
    if (R0) {
      const fail = err => { $('send').disabled = false; e.textContent = errText(err); };
      const { error: h } = await sb.from('requests').update(head).eq('id', R0.id); if (h) return fail(h);
      for (const l of out) { const { _id, ...row } = l; const { error: x } = _id ? await sb.from('request_lines').update(row).eq('id', _id) : await sb.from('request_lines').insert({ ...row, request_id: R0.id }); if (x) return fail(x); }
      for (const id of removedIds) { const { error: x } = await sb.from('request_lines').update({ removed: true }).eq('id', id); if (x) return fail(x); }
      if (R0._admin) { S.editReq = null; S.view = 'admin'; location.hash = 'admin'; flash('Förfrågan är rättad. Godkänn den under Väntar på granskning när den är klar.'); return; }
      review(R0.id); S.editReq = null; S.view = 'mina'; location.hash = 'mina'; flash('Förfrågan är uppdaterad. Fabrikerna ser att den är ändrad.'); return;
    }
    out.forEach(l => delete l._id);
    const { data: r, error } = await sb.from('requests').insert({ buyer_org_id: S.org.id, created_by: S.session.user.id, ...head }).select().single();
    if (error) { $('send').disabled = false; e.textContent = errText(error); return; }
    const { error: e2 } = await sb.from('request_lines').insert(out.map(l => ({ ...l, request_id: r.id })));
    if (e2) { $('send').disabled = false; await sb.from('requests').delete().eq('id', r.id); e.textContent = errText(e2); return; }
    review(r.id); S.view = 'mina'; flash('Förfrågan är skickad. Svaren dyker upp under Mina förfrågningar.');
  };
}

// ---------- Köpare: mina förfrågningar ----------
async function vMine(el) {
  const { data: R, error } = await sb.from('requests').select('*, request_lines(*)').eq('buyer_org_id', S.org.id).is('deleted_at', null).order('created_at', { ascending: false });
  if (error) throw error;
  if (!R.length) { el.innerHTML = '<h1>Mina förfrågningar</h1><div class="card"><p>Inga förfrågningar än.</p><button class="btn" id="g">Skapa en förfrågan</button></div>'; $('g').onclick = () => go('ny'); return; }
  const lineIds = R.flatMap(r => r.request_lines.map(l => l.id));
  const { data: A } = await sb.from('answers').select('*, offers(*)').in('line_id', lineIds).order('created_at');
  const chosenIds = [...new Set(R.flatMap(r => r.request_lines.map(l => l.chosen_org_id)).filter(Boolean))];
  const { data: O } = chosenIds.length ? await sb.from('organizations').select('id,name,city,contact_name,phone,email,climate').in('id', chosenIds) : { data: [] };
  const org = id => O.find(o => o.id === id) || {};
  const { data: ST } = await sb.rpc('stalled_lines');
  const stalled = new Set((ST || []).map(x => x.line_id));
  let h = '<h1>Mina förfrågningar</h1>';
  for (const r of R) {
    h += `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><h2>${esc(r.addr || r.city)}</h2><span class="sub">skickad ${day(r.created_at)}${upd(r) ? ` · <span class="tag dev">Uppdaterad ${day(upd(r))}</span>` : ''}</span></div>
    <p class="sub">leverans ${wl(r.first_week)}–${wl(r.last_week)} till ${esc(r.city)} · ${r.all_from_one ? 'allt från en fabrik' : 'delar ok'} · ritningar: ${esc((r.drawings || '').toLowerCase())}${r.min_climate_level ? ' · klimatkrav nivå ' + r.min_climate_level + ' eller bättre' : ''}${r.epd_required ? ' · EPD krävs' : ''}${r.urgent ? ' · <b>brådskande</b>' : ''}</p>`;
    for (const l of r.request_lines.filter(l => !l.removed).sort((a, b) => a.created_at.localeCompare(b.created_at))) {
      const ans = (A || []).filter(a => a.line_id === l.id), yes = ans.filter(a => a.status !== 'nej'), no = ans.length - yes.length;
      const rows = yes.map((a, i) => { const share = a.status === 'delvis' ? +a.qty : +l.qty; const hasT = a.transport != null; const tm2 = hasT ? a.transport / share : null; const del = +a.price + (tm2 || 0); const dev = []; if (r.min_climate_level && !((+a.climate_level || 0) >= r.min_climate_level)) dev.push('klimatnivå under krav'); if (r.epd_required && !a.has_epd) dev.push('EPD saknas'); const co2 = trCO2(a.km, tons(l, share), a.vehicle); const el = elCO2(a, l, share); const tot = el.t != null && co2 != null ? Math.round((el.t + co2) * 10) / 10 : null; return { a, i, dev, del, tm2, hasT, share, co2, el, tot }; }).sort((x, y) => ((x.dev.length > 0) - (y.dev.length > 0)) || (x.del - y.del) || ((x.tot ?? 1e9) - (y.tot ?? 1e9)) || ((+y.a.climate_level || 0) - (+x.a.climate_level || 0)));
      const label = (a, i) => l.chosen_org_id === a.factory_org_id ? esc(org(a.factory_org_id).name || 'Fabrik') : 'Fabrik ' + String.fromCharCode(65 + i);
      h += `<div class="line"><h3>${lineText(l)}</h3><p class="sub" style="margin:4px 0">${lineSub(l)} · ${yes.length} svar med pris, ${no} nej.</p>`;
      if (yes.length) {
        const ok = x => x.a.week_from >= r.first_week && x.a.week_to <= r.last_week;
        const row = x => { const a = x.a, isC = l.chosen_org_id === a.factory_org_id, did = 'd' + a.id;
          return `<tr><td><b>${label(a, x.i)}</b> <span class="sub">${isC ? esc(a.site_city || org(a.factory_org_id).city || '') : 'anonym'}</span>${a.status === 'delvis' ? `<div class="sub">${fmt(a.qty)} av ${fmt(l.qty)} ${U(l)}</div>` : ''}${a.confirmed_gap || a.epd_verified ? `<div>${a.confirmed_gap ? '<span class="tag ok">Bekräftad lucka</span> ' : ''}${a.epd_verified ? '<span class="tag ok">Kontrollerad EPD</span>' : ''}</div>` : ''}${x.dev.length ? `<div><span class="tag dev">${esc(x.dev.join(', '))}</span></div>` : ''}${isStale(a, l.edited_at || r.edited_at) ? '<div><span class="tag dev">Svar före er ändring</span></div>' : ''}</td>
          <td class="num big2">${fmt(x.del)}<div class="sub">${x.hasT ? 'estimat' : 'exkl. transport'}</div></td>
          <td class="num big2">${fmt(x.del * x.share)}<div class="sub">${x.hasT ? 'estimat' : 'exkl. transport'}</div></td>
          <td class="num">${x.tot != null ? '<b>' + x.tot.toLocaleString('sv-SE') + '</b>' : '–'}<div class="sub">${esc(lvlTxt(a.climate_level))}</div></td>
          <td>${ok(x) ? '<span class="tag ok">Ja</span>' : `<span class="tag dev">${wl(a.week_from)}–${wl(a.week_to)}</span>`}</td>
          <td style="white-space:nowrap">${l.chosen_org_id ? (isC ? '<span class="tag acc">Vald</span>' : '') : `<button class="btn2" data-pick="${l.id}|${a.factory_org_id}" data-name="${label(a, x.i)}">Välj</button>`} <button class="lnk" data-det="${did}">Detaljer</button></td></tr>
          <tr id="${did}" class="det" hidden><td colspan="6"><div class="detg">
            <div><span>Pris LOK</span>${fmt(a.price)} kr/${U(l)}</div>
            <div><span>Transport</span>${x.hasT ? fmt(x.tm2) + ' kr/' + U(l) + ' (estimat)' : 'ej angiven'}</div>
            <div><span>Avstånd</span>${a.km != null ? fmt(a.km) + ' km' : '–'}</div>
            <div><span>Leveransveckor</span>${wl(a.week_from)}–${wl(a.week_to)}</div>
            <div><span>CO2 element* (A1–A3)</span>${x.el.t != null ? x.el.t.toLocaleString('sv-SE') + ' ton, ' + (x.el.src === 'EPD' ? 'EPD' : 'generiskt (typvärde + 25 %)') : '–'}</div>
            <div><span>CO2 transport* (A4)</span>${x.co2 != null ? x.co2.toLocaleString('sv-SE') + ' ton, ' + esc((VEH[a.vehicle] || VEH.diesel).t) : '–'}</div>
            <div><span>Klimatnivå*</span>${esc(lvlTxt(a.climate_level))}</div>
            <div><span>EPD</span>${a.has_epd ? (a.epd_verified ? 'Kontrollerad EPD' : 'Ja, inte kontrollerad av Slotcast') : 'Generiskt värde'}</div>
            ${a.capacity_week ? `<div><span>Kapacitet</span>cirka ${fmt(a.capacity_week)} m² per vecka</div>` : ''}
            ${(a.iso || []).length ? `<div><span>ISO</span>${a.iso.map(i => esc(i)).join(', ')}</div>` : ''}
            ${a.note ? `<div style="grid-column:1/-1"><span>Kommentar</span>”${esc(a.note)}”</div>` : ''}
          </div></td></tr>`; };
        const full = rows.filter(x => x.a.status !== 'delvis'), part = rows.filter(x => x.a.status === 'delvis');
        h += `<div class="scroll"><table class="eval"><thead><tr><th>Fabrik</th><th class="num">Kr/${U(l)} levererat</th><th class="num">Totalt kr</th><th class="num">CO2 totalt, ton*</th><th>Leverans enligt önskemål</th><th></th></tr></thead><tbody>
        ${full.length ? `<tr class="grp"><td colspan="6">Hela leveransen</td></tr>` + full.map(row).join('') : ''}
        ${part.length ? `<tr class="grp"><td colspan="6">Delleverans</td></tr>` + part.map(row).join('') : ''}
        </tbody></table></div><p class="sub" style="margin-top:6px">* CO2 och klimatnivå är beräkningar utifrån fabrikernas egna uppgifter, Svensk Betongs typvärden och generiska värden (typvärdet plus 25 %, som Boverkets konservativa värden). EPD:er märkta Kontrollerad EPD har Slotcast stämt av mot registret där de är publicerade. Övriga uppgifter har Slotcast inte kontrollerat, och varje fabrik ansvarar för det den har lagt in. I klimatdeklarationen gäller fabrikens EPD; använd Hämta klimatdata när ni har valt fabrik. <a href="#vagledning" target="_blank" rel="noopener">Om värdena</a></p>`;
      }
      else h += '<p class="sub">Inga svar ännu.</p>';
      if (!l.chosen_org_id && stalled.has(l.id)) h += '<div class="note">Vi följer upp den här raden personligen och hör av oss till er.</div>';
      if (l.chosen_org_id) {
        const f = org(l.chosen_org_id), a = ans.find(x => x.factory_org_id === l.chosen_org_id), of = a?.offers;
        h += `<div class="note"><b>Ni har valt ${esc(f.name || 'fabriken')}.</b> Kontakt: ${esc(f.contact_name || '')}${f.phone ? ', ' + esc(f.phone) : ''}${f.email ? ', ' + esc(f.email) : ''}. ${a?.factory_id && a.site_name ? ` Levereras från ${esc(a.site_name)}${a.site_city ? ', ' + esc(a.site_city) : ''}.` : ''} Skicka ritningar och underlag direkt till dem.${(() => { const g = a?.factory_id ? { reg: a.epd_reg, link: a.epd_link } : (f.climate || {})[l.product] || {}; return g.reg || g.link ? ` EPD${g.reg ? ' ' + esc(g.reg) : ''}${g.link ? `: <a href="${esc(/^https?:\/\//.test(g.link) ? g.link : '#')}" target="_blank" rel="noopener">${esc(g.link)}</a>` : ''}` : ''; })()}${a ? ` <button class="lnk" data-clim="${l.id}">Hämta klimatdata</button>` : ''}</div>`;
        if (of) h += `<div class="card" style="background:#F7F8F6;margin:8px 0"><h3>Fast offert</h3><p>${fmt(of.price)} kr/${U(l)} LOK · transport ${fmt(of.transport)} kr (estimat) · giltig till ${esc(of.valid_until || '–')}${of.note ? '<br>Villkor: ' + esc(of.note) : ''}</p>
</div>`;
        else h += '<p class="sub">Väntar på fast offert från fabriken.</p>';
        h += `<p>${l.outcome ? `Ni har markerat: <b>${l.outcome === 'affar' ? 'Affär' : 'Ingen affär'}</b>.` : `Blev det affär? <button class="btn2" data-out="${l.id}|affar">Ja</button> <button class="lnk" data-out="${l.id}|ingen">Nej</button>`}</p>`;
      }
      h += '</div>';
    }
    h += `<p>${r.request_lines.some(l => !l.removed && !l.chosen_org_id) ? `<button class="btn2" data-editreq="${r.id}">Ändra förfrågan</button> ` : ''}<button class="lnk" data-del="${r.id}">Ta bort förfrågan</button></p></div>`;
  }
  el.innerHTML = h;
  el.querySelectorAll('[data-editreq]').forEach(b => b.onclick = () => { S.editReq = R.find(r => r.id === b.dataset.editreq); go('ny', true); });
  el.querySelectorAll('[data-det]').forEach(b => b.onclick = () => { const t = $(b.dataset.det); t.hidden = !t.hidden; b.textContent = t.hidden ? 'Detaljer' : 'Dölj'; });
  el.querySelectorAll('[data-pick]').forEach(b => b.onclick = async () => { const [lid, fid] = b.dataset.pick.split('|'); if (!confirm(`Välja ${b.dataset.name}? Namn och kontaktuppgifter visas då för båda och fabriken lämnar fast offert. Valet går inte att ändra.`)) return; const { error } = await sb.from('request_lines').update({ chosen_org_id: fid }).eq('id', lid); if (error) return flash(errText(error)); flash('Fabriken är vald. Kontaktuppgifterna syns nu för er båda.'); });
  el.querySelectorAll('[data-out]').forEach(b => b.onclick = async () => { const [lid, o] = b.dataset.out.split('|'); const { error } = await sb.from('request_lines').update({ outcome: o }).eq('id', lid); if (error) return flash(errText(error)); render(); });
  el.querySelectorAll('[data-clim]').forEach(b => b.onclick = () => {
    const r = R.find(x => x.request_lines.some(l => l.id === b.dataset.clim)), l = r.request_lines.find(x => x.id === b.dataset.clim), f = org(l.chosen_org_id), a = (A || []).find(x => x.line_id === l.id && x.factory_org_id === l.chosen_org_id);
    if (!a) return;
    const share = a.status === 'delvis' ? +a.qty : +l.qty, g = a.factory_id ? { reg: a.epd_reg, link: a.epd_link, v: a.gwp_value, u: a.gwp_unit } : (f.climate || {})[l.product] || {}, e = elCO2(a, l, share), co2 = trCO2(a.km, tons(l, share), a.vehicle);
    const rows = [['Klimatdata från Slotcast', ''], ['Hämtad', new Date().toLocaleDateString('sv-SE')], ['Projekt', r.addr || r.city], ['Fabrik', (f.name || '') + (a.factory_id && a.site_name ? ', ' + a.site_name + (a.site_city ? ' (' + a.site_city + ')' : '') : '')], ['Produkt', l.product + (l.spec ? ' · ' + l.spec : '')], ['Mängd', num(share) + ' ' + U(l)], ['Vikt, ton (ungefär)', num(Math.round(tons(l, share) * 10) / 10)],
      ['EPD-registreringsnummer', g.reg || ''], ['Länk till EPD', g.link || ''], ['Klimatpåverkan A1–A3 enligt EPD, kg CO2e', g.v ? num(g.v) + ' ' + (GWPU[g.u || 'ton'] || '') : 'Ingen EPD, generiskt värde'], ['Kontrollerad av Slotcast', a.epd_verified ? 'Ja, mot registret' : 'Nej'], ['Klimatnivå', lvlTxt(a.climate_level)],
      ['CO2 element A1–A3, ton (beräknat)', num(e.t)], ['Underlag element', e.src === 'EPD' ? 'Fabrikens EPD' : 'Generiskt värde (typvärde + 25 %)'], ['Avstånd, km', num(a.km)], ['Transport', (VEH[a.vehicle] || VEH.diesel).t], ['CO2 transport A4, ton (beräknat)', num(co2)], ['Underlag transport', 'Boverkets klimatdatabas: 1 MJ per tonkm för lastbil inklusive retur'],
      ['Obs', 'Beräkningarna är förenklade. Använd fabrikens EPD och Boverkets regler i klimatdeklarationen.']];
    download(`Klimatdata ${(f.name || 'fabrik').replace(/[^\wåäöÅÄÖ -]/g, '')} ${l.product}.csv`, csv(rows));
  });
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!confirm('Ta bort förfrågan? Fabrikerna ser den inte längre.')) return; const { error } = await sb.from('requests').update({ deleted_at: new Date().toISOString() }).eq('id', b.dataset.del); if (error) return flash(errText(error)); flash('Förfrågan är borttagen.'); });
}

// ---------- Köpare: lediga luckor ----------
async function vGaps(el) {
  const [{ data: G, error }, { data: WR, error: we }] = await Promise.all([sb.rpc('open_gaps'), sb.from('gap_watch').select('region').eq('org_id', S.org.id)]);
  const W = we ? null : (WR || []).map(x => x.region);
  if (error) { el.innerHTML = '<h1>Lediga luckor</h1><div class="card"><p>Lediga luckor visas här inom kort.</p></div>'; return; }
  const regs = [...new Set((G || []).map(g => g.region).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sv'));
  const f = S.gapRegion && regs.includes(S.gapRegion) ? S.gapRegion : '';
  const list = (G || []).filter(g => !f || g.region === f);
  const left = g => { const d = Math.max(1, Math.ceil((new Date(g.expires_at) - Date.now()) / 864e5)); return d >= 7 ? Math.floor(d / 7) + (d >= 14 ? ' veckor' : ' vecka') + ' kvar' : d + (d > 1 ? ' dagar' : ' dag') + ' kvar'; };
  el.innerHTML = `<h1>Lediga luckor</h1><div class="card"><p class="sub" style="margin-top:0">Fabriker anmäler en lucka när de får luft i produktionen. Luckorna visas utan fabrikens namn. Skicka en förfrågan som vanligt och kryssa i <b>Brådskande</b>, så når den även fabriker i Sverige och Danmark med lucka i era veckor upp till 500 km bort.</p>
  ${regs.length > 1 ? `<label for="greg">Region</label><select id="greg" style="width:auto;margin-bottom:8px"><option value="">Alla regioner</option>${regs.map(r => `<option ${r === f ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>` : ''}
  ${list.length ? list.map(g => `<div class="line" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(g.region || 'Okänd region')}</b>${g.m2 ? ' · cirka ' + fmt(g.m2) + ' m²' : ''}<div class="sub">${wl(g.week_from)}–${wl(g.week_to)}</div></div><div>${g.price_note ? '<span class="tag dev">Luckpris: ' + esc(g.price_note) + '</span> ' : ''}<span class="sub">${left(g)}</span></div></div>`).join('') : '<p>Inga lediga luckor just nu.</p>'}
  <p style="margin-top:12px"><button class="btn" id="gnew">Ny förfrågan</button></p></div>
  ${W ? `<div class="card"><h2>Bevaka luckor</h2><p class="sub" style="margin-top:0">Få ett mejl när en fabrik anmäler en lucka i regionen. Mejlet visar veckor och mängd, inte fabrikens namn.</p>
  <div style="display:flex;flex-wrap:wrap;gap:4px 18px">${WATCH_REGIONS.map(r => `<label style="font-weight:normal"><input type="checkbox" data-watch="${esc(r)}" ${W.includes(r) ? 'checked' : ''}> ${esc(r)}</label>`).join('')}</div></div>` : ''}`;
  if ($('greg')) $('greg').onchange = e => { S.gapRegion = e.target.value; render(); };
  $('gnew').onclick = () => go('ny');
  el.querySelectorAll('[data-watch]').forEach(c => c.onchange = async () => {
    const r = c.dataset.watch;
    const { error } = c.checked ? await sb.from('gap_watch').insert({ org_id: S.org.id, region: r }) : await sb.from('gap_watch').delete().eq('org_id', S.org.id).eq('region', r);
    if (error) { c.checked = !c.checked; return flash(errText(error)); }
    flash(c.checked ? `Ni får mejl om nya luckor i ${r}.` : `Bevakningen av ${r} är borttagen.`);
  });
}
const WATCH_REGIONS = [...Object.keys(REGIONS).filter(r => !r.startsWith('Utland')), 'Sverige'];

// ---------- Fabrik: luckor och månadsfrågan ----------
const AIR = { ja: 'Ja', lite: 'Lite', nej: 'Nej' };
async function gapPanel(o) {
  const { data: G, error } = await sb.from('gaps').select('*').eq('org_id', o.id).eq('removed', false).gt('expires_at', new Date().toISOString()).order('week_from');
  if (error) return '';
  const fresh = o.air_at && Date.now() - new Date(o.air_at) < 30 * 864e5;
  return `<div class="card"><h2>Luckor i produktionen</h2>
  <p class="sub" style="margin-top:0">Anmäl en lucka när den uppstår, till exempel när en order flyttas. Den gäller i fyra veckor och försvinner sedan av sig själv. Era svar på förfrågningar i luckans veckor märks <b>Bekräftad lucka</b>, och brådskande förfrågningar når er även upp till 500 km bort (i Sverige och Danmark). Köparna ser luckan utan ert namn, med region, mängd, veckor och ert luckpris om ni anger ett.</p>
  ${!fresh || S.airEdit ? `<div class="banner"><span><b>Har ni luft de närmaste 4–12 veckorna?</b> Svaret gäller i en månad.</span><span>${Object.entries(AIR).map(([k, t]) => `<button class="btn2" data-air="${k}">${t}</button>`).join(' ')}</span></div>` : `<p>Luft de närmaste 4–12 veckorna: <b>${AIR[o.air] || '–'}</b>, svarat ${day(o.air_at)}. <button class="lnk" id="airedit">Ändra</button></p>`}
  ${(G || []).map(g => `<div class="line" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span><b>${wl(g.week_from)}–${wl(g.week_to)}</b>${g.m2 ? ' · cirka ' + fmt(g.m2) + ' m²' : ''}${g.price_note ? ' · luckpris: ' + esc(g.price_note) : ''} <span class="sub">gäller till ${day(g.expires_at)}</span></span><button class="lnk" data-gdel="${g.id}">Ta bort</button></div>`).join('')}
  <div class="row line"><div><label for="gw1">Första vecka</label><select id="gw1">${weekOpts(WEEKS[2])}</select></div><div><label for="gw2">Sista vecka</label><select id="gw2">${weekOpts(WEEKS[4])}</select></div><div><label for="gm2">Ungefär m² (valfritt)</label><input id="gm2" type="number" min="1" step="10"></div><div style="flex:2 1 260px"><label for="gpn">Luckpris (valfritt)</label><input id="gpn" placeholder="t.ex. 10 % under ordinarie pris"></div></div>
  <div class="err" id="gerr"></div><p><button class="btn2" id="gadd">Anmäl lucka</button></p></div>`;
}
function gapWire(el, o) {
  el.querySelectorAll('[data-air]').forEach(b => b.onclick = async () => { const { data, error } = await sb.from('organizations').update({ air: b.dataset.air, air_at: new Date().toISOString() }).eq('id', o.id).select().single(); if (error) return flash(errText(error)); S.org = data; S.airEdit = false; flash('Tack. Svaret gäller i en månad.'); });
  if ($('airedit')) $('airedit').onclick = () => { S.airEdit = true; render(); };
  el.querySelectorAll('[data-gdel]').forEach(b => b.onclick = async () => { const { error } = await sb.from('gaps').update({ removed: true }).eq('id', b.dataset.gdel); if (error) return flash(errText(error)); flash('Luckan är borttagen.'); });
  if ($('gadd')) $('gadd').onclick = async () => { const w1 = +val('gw1'), w2 = +val('gw2'), e = $('gerr'); if (w2 < w1) { e.textContent = 'Sista veckan kan inte vara före den första.'; return; } $('gadd').disabled = true; const { error } = await sb.from('gaps').insert({ org_id: o.id, week_from: w1, week_to: w2, m2: +val('gm2') > 0 ? Math.round(+val('gm2')) : null, price_note: val('gpn') || null }); if (error) { $('gadd').disabled = false; e.textContent = errText(error); return; } flash('Luckan är anmäld och gäller i fyra veckor.'); };
}

// ---------- Fabrik: inkorg ----------
async function vInbox(el) {
  const o = S.org;
  const { data: X, error } = await sb.rpc('factory_inbox'); if (error) throw error;
  // Vägavstånd från karttjänsten när både fabrikens och projektets läge finns
  S.siteSel = S.siteSel || {}; S.draft = S.draft || {};
  const cands = x => sites(o).filter(st => (st.products || []).includes(x.product));
  const siteOf = x => { const c = cands(x); const want = x.line_id in S.siteSel ? (S.siteSel[x.line_id] || null) : ans(x.line_id) ? (ans(x.line_id).factory_id || null) : undefined; const sel = want !== undefined && c.find(st => (st.id || null) === want); if (sel) return sel; let best = c[0] || sites(o)[0], bk = Infinity; for (const st of c) { const t = transport(st, x, x.qty, x.city); if (t && t.km < bk) { bk = t.km; best = st; } } return best; };
  const { data: A } = await sb.from('answers').select('*, offers(*)').eq('factory_org_id', o.id);
  const ans = id => (A || []).find(a => a.line_id === id);
  const road = {}; await Promise.all(X.map(async x => { const v = await roadKm(siteOf(x), x); if (v) road[x.line_id] = v; }));
  const edited = x => [x.line_edited_at, x.request_edited_at].filter(Boolean).sort().pop();
  const isOpen = x => !x.chosen_me && !x.chosen_other && (!ans(x.line_id) || isStale(ans(x.line_id), edited(x)));
  const open = X.filter(isOpen), rest = X.filter(x => !isOpen(x));
  let h = '<h1>Förfrågningar</h1>' + await gapPanel(o);
  if (!X.length) { el.innerHTML = h + `<div class="card"><p>Inga förfrågningar på era produkter ännu (${esc(allProducts(o).join(', ').toLowerCase())}).</p><p class="sub">Förfrågningar inom ert närområde dyker upp här.</p></div>`; gapWire(el, o); return; }
  const card = x => {
    const a = ans(x.line_id), l = x, st0 = siteOf(x), multi = cands(x).length > 1, tr = transport(st0, l, l.qty, x.city, road[x.line_id]), stale = isStale(a, edited(x));
    let c = `<div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><h3>${lineText(l)}</h3><span class="sub">${x.urgent ? '<span class="tag dev">Brådskande</span> ' : ''}${x.gap_match && !x.chosen_me && !x.chosen_other ? '<span class="tag ok">Er lucka passar</span> ' : ''}${x.chosen_me ? esc(x.buyer_name) : 'Anonym köpare'} · ${day(x.request_created_at)}${edited(x) ? ` · <span class="tag dev">Uppdaterad ${day(edited(x))}</span>` : ''}</span></div>
    <p class="sub" style="margin:6px 0">${lineSub(l)} · leverans ${wl(x.first_week)}–${wl(x.last_week)} till ${esc(x.city)}${tr ? ` (cirka ${fmt(tr.km)} km från ${multi ? esc(st0.siteName) : 'er'}${road[x.line_id] ? ', väg' : ''})` : ''} · ${!x.chosen_me && !x.chosen_other ? `<b>Svara senast ${day(answerBy(x.answer_by))}</b> · ` : ''}${x.all_from_one ? 'allt från en fabrik' : 'delar ok'} · ritningar: ${esc((x.drawings || '').toLowerCase())}${x.min_climate_level ? ' · <b>klimatkrav nivå ' + x.min_climate_level + ' eller bättre</b>' : ''}${x.epd_required ? ' · <b>EPD krävs</b>' : ''}</p>
    ${stale ? '<div class="note"><b>Köparen har ändrat förfrågan efter ert svar.</b> Kontrollera och uppdatera svaret.</div>' : ''}`;
    if (x.chosen_me) {
      const of = a?.offers;
      c += `<div class="note"><b>Köparen har valt er.</b> ${esc(x.buyer_name)}: ${esc(x.buyer_contact || '')}${x.buyer_phone ? ', ' + esc(x.buyer_phone) : ''}${x.buyer_email ? ', ' + esc(x.buyer_email) : ''}${x.addr ? ' · projekt: ' + esc(x.addr) : ''}. Begär ritningar av köparen och lämna fast offert här.</div>`;
      if (of && S.edit !== 'o' + x.line_id) c += `<p>Er fasta offert: ${fmt(of.price)} kr/${U(l)} LOK, transport ${fmt(of.transport)} kr (estimat), giltig till ${esc(of.valid_until || '–')}. ${x.outcome ? `Köparen har markerat: <b>${x.outcome === 'affar' ? 'Affär' : 'Ingen affär'}</b>.` : ''} <button class="lnk" data-edit="o${x.line_id}">Ändra offerten</button></p>`;
      else { const d = of || {}; c += `<div class="row"><div><label>Fast pris, kr/${U(l)} LOK</label><input id="op${x.line_id}" type="number" value="${esc(d.price ?? a.price)}"></div><div><label>Transport, kr totalt (estimat)</label><input id="ot${x.line_id}" type="number" value="${esc(d.transport ?? a.transport ?? '')}"></div><div><label>Giltig till</label><input id="ov${x.line_id}" type="date" value="${esc(d.valid_until || '')}"></div></div>
        <div style="margin-top:10px"><label>Villkor och kommentar</label><textarea id="on${x.line_id}" rows="2">${esc(d.note || '')}</textarea></div><div class="err" id="oe${x.line_id}"></div><p><button class="btn" data-offer="${x.line_id}">Skicka fast offert</button></p>`; }
    } else if (x.chosen_other) c += '<p class="sub">Köparen valde en annan fabrik för den här raden.</p>';
    else if (a && !stale && S.edit !== x.line_id) c += `<p>Ert svar: ${a.status === 'nej' ? '<b>Nej</b>' : `<b>${a.status === 'delvis' ? fmt(a.qty) + ' ' + U(l) : 'Hela mängden'}</b>${(S.factories || []).length && a.site_name ? ' från ' + esc(a.site_name) : ''}, cirka ${fmt(a.price)} kr/${U(l)} LOK, transport ${a.transport != null ? fmt(a.transport) + ' kr (estimat)' : 'ej angiven'}, ${esc(lvlTxt(a.climate_level))}, ${wl(a.week_from)}–${wl(a.week_to)}`}. <button class="lnk" data-edit="${x.line_id}">Ändra svar</button></p>`;
    else {
      const myC = (st0.climate || {})[l.product] || {}, myMax = calcLvl(l.product, +myC.v, myC.u || 'ton');
      const d = S.draft[x.line_id] ? { ...S.draft[x.line_id] } : a ? { ...a } : { status: 'helt', qty: l.qty, price: '', transport: '', week_from: x.first_week, week_to: x.last_week, note: '', climate_level: myMax ?? '' };
      const k = x.line_id;
      c += `${multi ? `<div class="row" style="margin-top:8px"><div><label for="si${k}">Levereras från</label><select id="si${k}" data-k="${k}" class="sisel">${cands(x).map(st => `<option value="${st.id ?? ''}" ${String(st.id) === String(st0.id) ? 'selected' : ''}>${esc(st.siteName)}${st.city ? ', ' + esc(st.city) : ''}</option>`).join('')}</select><div class="sub">Avstånd, transport och klimatnivå räknas från den fabriken. Närmaste är förvald.</div></div></div>` : ''}<div class="row" style="margin-top:8px"><div><label>Svar</label><select id="st${k}" data-k="${k}" class="stsel"><option value="helt" ${d.status === 'helt' ? 'selected' : ''}>Kan hela mängden</option><option value="delvis" ${d.status === 'delvis' ? 'selected' : ''}>Kan delvis</option><option value="nej" ${d.status === 'nej' ? 'selected' : ''}>Nej</option></select></div>
      <div><label>Mängd vid delvis, ${U(l)}</label><input id="m2${k}" data-k="${k}" class="m2in" type="number" value="${esc(d.qty ?? l.qty)}"></div>
      <div><label>Riktpris, kr/${U(l)} LOK</label><input id="pr${k}" type="number" min="1" value="${esc(d.price)}"></div>
      <div><label>Transport, kr totalt (estimat)</label><input id="tr${k}" type="number" min="0" placeholder="${tr ? 't.ex. ' + fmt(tr.kr) : ''}" value="${esc(d.transport ?? '')}"><div class="sub" id="tri${k}">${tr ? trInfo(st0, l, tr) : 'Välj fabrikens ort i profilen för att se avstånd och ett exempel'}</div></div>
      <div><label>Transport med</label><select id="ve${k}">${vehOpts(d.vehicle)}</select><div class="sub">För transportens CO2 (Boverket)</div></div>
      <div><label>Klimatnivå i svaret</label><select id="lv${k}">${lvlOpts(d.climate_level, myMax ?? 0)}</select><div class="sub">${myC.v ? 'EPD: ' + fmt(myC.v) + ' kg CO2e ' + GWPU[myC.u || 'ton'] + ', högst ' + lvlTxt(myMax).toLowerCase() : 'Ingen EPD i profilen, så elementens CO2 visas med generiskt värde'}</div></div></div>
      <div class="row" style="margin-top:10px"><div><label>Första leveransvecka</label><select id="wf${k}">${weekOpts(d.week_from)}</select></div><div><label>Sista leveransvecka</label><select id="wt${k}">${weekOpts(d.week_to)}</select></div><div style="flex-basis:300px"><label>Kommentar till köparen (valfri)</label><input id="no${k}" value="${esc(d.note || '')}"></div></div>
      <div class="err" id="ae${k}"></div><p><button class="btn" data-ans="${k}">Skicka svar</button>${a ? ' <button class="lnk" data-edit="">Avbryt</button>' : ''}</p>`;
    }
    return c + '</div>';
  };
  if (open.length) h += `<h2 style="margin-top:14px">Att svara på (${open.length})</h2>` + open.map(card).join('');
  if (rest.length) h += '<h2 style="margin-top:20px">Besvarade och avslutade</h2>' + rest.map(card).join('');
  el.innerHTML = h;
  gapWire(el, o);
  const nb = $('n-inkorg'); if (nb && open.length) { nb.textContent = open.length; nb.style.display = ''; }
  const find = k => X.find(x => x.line_id === k);
  el.querySelectorAll('.m2in').forEach(i => i.oninput = () => { const x = find(i.dataset.k), st = siteOf(x); const q = $('st' + i.dataset.k).value === 'delvis' ? (+i.value || 0) : x.qty; const t = transport(st, x, q, x.city, road[x.line_id]); if (t) { $('tr' + i.dataset.k).placeholder = 't.ex. ' + fmt(t.kr); $('tri' + i.dataset.k).textContent = trInfo(st, x, t); } });
  el.querySelectorAll('.sisel').forEach(sel => sel.onchange = () => { const k = sel.dataset.k; S.draft[k] = { status: val('st' + k), qty: val('m2' + k), price: val('pr' + k), transport: val('tr' + k), vehicle: val('ve' + k), week_from: +val('wf' + k), week_to: +val('wt' + k), note: val('no' + k) }; S.siteSel[k] = sel.value; render(); });
  el.querySelectorAll('.stsel').forEach(s => s.onchange = () => { const i = $('m2' + s.dataset.k); if (s.value !== 'delvis') i.value = find(s.dataset.k).qty; i.oninput(); });
  el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { S.edit = b.dataset.edit || null; render(); });
  el.querySelectorAll('[data-ans]').forEach(b => b.onclick = async () => {
    const k = b.dataset.ans, x = find(k), e = $('ae' + k), st = val('st' + k), site = siteOf(x);
    const myC = (site.climate || {})[x.product] || {};
    const d = { line_id: k, factory_org_id: o.id, factory_id: site.id || null, epd_reg: myC.reg || null, epd_link: myC.link || null, status: st, qty: st === 'delvis' ? +val('m2' + k) : null, price: st === 'nej' ? null : +val('pr' + k), transport: st === 'nej' || val('tr' + k) === '' ? null : +val('tr' + k), climate_level: val('lv' + k) === '' ? null : Math.min(+val('lv' + k), calcLvl(x.product, +myC.v, myC.u || 'ton') ?? 0), iso: site.iso || [], capacity_week: site.capacity_week ?? null, has_epd: !!(myC.v || myC.reg), gwp_value: myC.v || null, gwp_unit: myC.v ? (myC.u || 'ton') : null, vehicle: val('ve' + k) || 'diesel', week_from: st === 'nej' ? null : +val('wf' + k), week_to: st === 'nej' ? null : +val('wt' + k), note: val('no' + k) || null, km: transport(site, x, x.qty, x.city, road[x.line_id])?.km ?? null };
    if (st !== 'nej') { if (!(d.price > 0)) { e.textContent = 'Ange riktpris.'; return; } if (d.transport != null && !(d.transport >= 0)) { e.textContent = 'Transporten kan inte vara negativ.'; return; } if (d.week_to < d.week_from) { e.textContent = 'Sista leveransveckan kan inte vara före den första.'; return; } }
    if (st === 'delvis' && !(d.qty > 0 && d.qty < x.qty)) { e.textContent = 'Ange en mängd som är mindre än hela.'; return; }
    b.disabled = true;
    const { error } = await sb.from('answers').upsert(d, { onConflict: 'line_id,factory_org_id' });
    if (error) { b.disabled = false; e.textContent = errText(error); return; }
    S.edit = null; delete S.draft[k]; delete S.siteSel[k]; flash('Svaret är skickat. Köparen ser det utan ert namn.');
  });
  el.querySelectorAll('[data-offer]').forEach(b => b.onclick = async () => {
    const k = b.dataset.offer, a = ans(k), e = $('oe' + k);
    const d = { answer_id: a.id, price: +val('op' + k), transport: +val('ot' + k), valid_until: val('ov' + k) || null, note: val('on' + k) || null };
    if (!(d.price > 0) || !(d.transport >= 0)) { e.textContent = 'Ange pris och transport.'; return; }
    const { error } = await sb.from('offers').upsert(d, { onConflict: 'answer_id' });
    if (error) { e.textContent = errText(error); return; }
    S.edit = null; flash('Den fasta offerten är skickad till köparen.');
  });
}

// ---------- Admin ----------
async function vAdmin(el) {
  const [{ data: O }, { data: P }, { data: R }, { data: A }, { data: L }] = await Promise.all([
    sb.from('organizations').select('*').order('created_at', { ascending: false }),
    sb.from('profiles').select('id,org_id,email,full_name,created_at'),
    sb.from('requests').select('*, request_lines(*)'),
    sb.from('answers').select('id,line_id,status'),
    sb.from('request_lines').select('id,request_id,product,qty,unit,chosen_org_id,outcome,outcome_at,removed')
  ]);
  const f = S.adminFilter || 'alla';
  const list = O.filter(o => f === 'alla' || o.status === f);
  const nNew = O.filter(o => o.status === 'ny').length;
  const live = (R || []).filter(r => !r.deleted_at);
  const deals30 = (L || []).filter(l => l.outcome === 'affar' && l.outcome_at && Date.now() - new Date(l.outcome_at) < 30 * 864e5).length;
  const [{ data: ST }, { data: EC }, { data: FO }] = await Promise.all([sb.rpc('stalled_lines'), sb.from('epd_checks').select('*'), sb.rpc('fee_overview')]);
  const today = new Date().toISOString().slice(0, 10);
  const epdRows = O.filter(isFactory).flatMap(o => Object.entries(o.climate || {}).filter(([, g]) => g.v || g.reg).map(([p, g]) => ({ o, p, g, c: (EC || []).find(c => c.org_id === o.id && c.product === p) })));
  const epdOk = x => x.c && (x.c.reg || '') === (x.g.reg || '') && +x.c.value === +x.g.v && (x.c.unit || 'ton') === (x.g.u || 'ton') && (!x.c.valid_until || x.c.valid_until >= today);
  const nEpd = epdRows.filter(x => !epdOk(x)).length;
  const ev = epdRows.length ? `<div class="card"><h2>EPD-kontroll${nEpd ? ' (' + nEpd + ' att kontrollera)' : ''}</h2><p class="sub" style="margin-top:0">Kontrollera i registret att EPD:n finns, gäller produkten, inte har gått ut och att värdet stämmer. Då märks fabrikens svar Kontrollerad EPD. Ändrar fabriken värde eller nummer behöver den kontrolleras igen.</p>
  <div class="scroll"><table><thead><tr><th>Fabrik</th><th>Produkt</th><th>EPD-nummer</th><th class="num">Värde, kg CO2e</th><th>Länk</th><th>Status</th><th></th></tr></thead><tbody>
  ${epdRows.sort((a, b) => epdOk(a) - epdOk(b)).map(x => `<tr><td>${esc(x.o.name)}</td><td>${esc(x.p)}</td><td>${esc(x.g.reg || '–')}</td><td class="num">${x.g.v ? fmt(x.g.v) + ' ' + esc(GWPU[x.g.u || 'ton'] || '') : '–'}</td><td>${x.g.link ? `<a href="${esc(/^https?:\/\//.test(x.g.link) ? x.g.link : '#')}" target="_blank" rel="noopener">Öppna</a>` : '–'}</td><td>${epdOk(x) ? `<span class="tag ok">Kontrollerad ${day(x.c.checked_at)}</span>${x.c.valid_until ? '<div class="sub">giltig till ' + esc(x.c.valid_until) + '</div>' : ''}` : x.c ? '<span class="tag dev">Ändrad eller utgången</span>' : '<span class="tag">Ej kontrollerad</span>'}</td><td style="white-space:nowrap">${epdOk(x) ? '' : `<button class="btn2" data-epdok="${x.o.id}|${esc(x.p)}">Markera kontrollerad</button> `}${x.c ? `<button class="lnk" data-epddel="${x.o.id}|${esc(x.p)}">Ta bort kontroll</button>` : ''}</td></tr>`).join('')}
  </tbody></table></div></div>` : '';
  const feeSum = (FO || []).reduce((s, f) => s + (+f.monthly_fee || 0), 0);
  const fv = (FO || []).length ? `<div class="card"><h2>Avgifter</h2><p class="sub" style="margin-top:0">Nivåerna räknas om automatiskt den 1 januari, april, juli och oktober och gäller hela kvartalet. Första avgiften gäller från 1 april 2027. Vunnet sedan senaste omräkningen ger nästa kvartals nivå. Fakturering sker utanför Slotcast.</p>
  <div class="scroll"><table><thead><tr><th>Fabrik</th><th>Nivå nu</th><th class="num">Avgift/mån</th><th class="num">Vunnet förra kvartalet</th><th class="num">Vunnet sedan omräkning</th><th>Nästa nivå</th></tr></thead><tbody>
  ${FO.map(f => `<tr><td>${esc(f.name)}<div class="sub">${esc(f.city || '')}</div></td><td>${f.level ? FEE[f.level][0] : '–'}</td><td class="num">${f.monthly_fee != null ? fmt(f.monthly_fee) + ' kr' : '–'}</td><td class="num">${f.won_prev != null ? fmt(f.won_prev) + ' kr' : '–'}</td><td class="num">${fmt(f.won_now)} kr<div class="sub">${fmt(f.deals_now)} affärer</div></td><td>${FEE[f.next_level || 'start'][0]}</td></tr>`).join('')}
  <tr><td colspan="2"><b>Summa per månad</b></td><td class="num"><b>${fmt(feeSum)} kr</b></td><td colspan="3"></td></tr>
  </tbody></table></div></div>` : '';
  const stalledBy = {}; (ST || []).forEach(x => { stalledBy[x.line_id] = x.answers; });
  const stalledRows = live.flatMap(r => (r.request_lines || []).filter(l => !l.removed && l.id in stalledBy).map(l => ({ r, l, n: stalledBy[l.id] })));
  const waiting = live.filter(r => r.review === 'granskas').sort((a, b) => a.created_at.localeCompare(b.created_at));
  const nb = $('n-admin'); const nAtt = waiting.length + stalledRows.length; if (nb && nAtt) { nb.textContent = nAtt; nb.style.display = ''; }
  const sv = stalledRows.length ? `<div class="card" style="border-color:#f79009"><h2>Utan tillräckliga svar efter sista steget (${stalledRows.length})</h2><p class="sub" style="margin-top:0">Raden har nått 750 km och inget mer att vidga. Färre än tre svar som uppfyller kraven. Köparen har fått beskedet att ni hör av er personligen.</p>${stalledRows.map(({ r, l, n }) => { const b = O.find(o => o.id === r.buyer_org_id) || {}; return `<div class="line"><h3>${esc(b.name || '')} · ${esc(r.city)}</h3><div>${lineText(l)} · ${n} kravuppfyllande svar</div><p class="sub" style="margin:4px 0">${esc(b.contact_name || '')}${b.phone ? ' · <a href="tel:' + esc(b.phone) + '">' + esc(b.phone) + '</a>' : ''}${b.email ? ' · <a href="mailto:' + esc(b.email) + '?subject=' + encodeURIComponent('Er förfrågan i Slotcast') + '">' + esc(b.email) + '</a>' : ''}</p></div>`; }).join('')}</div>` : '';
  const rv = waiting.length ? `<div class="card" style="border-color:#f79009"><h2>Väntar på granskning (${waiting.length})</h2><p class="sub" style="margin-top:0">Förfrågningar med under ${fmt(REVIEW_MIN)} m² eller över ${fmt(REVIEW_MAX)} m² på någon rad. Fabrikerna ser dem inte förrän ni godkänner. Köparen får inget besked.</p>
  ${waiting.map(r => { const b = O.find(o => o.id === r.buyer_org_id) || {}; const ls = (r.request_lines || []).filter(l => !l.removed); return `<div class="line"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><h3>${esc(b.name || '')} · ${esc(r.city)}</h3><span class="sub">${day(r.created_at)}${r.review_notified_at ? ' · mejl skickat' : ' · <span class="tag dev">mejl ej skickat</span>'}</span></div>
  <p class="sub" style="margin:4px 0">${esc(b.contact_name || '')}${b.phone ? ' · <a href="tel:' + esc(b.phone) + '">' + esc(b.phone) + '</a>' : ''}${b.email ? ' · <a href="mailto:' + esc(b.email) + '?subject=' + encodeURIComponent('Er förfrågan i Slotcast') + '">' + esc(b.email) + '</a>' : ''}</p>
  ${ls.map(l => `<div>${lineText(l)}${l.unit === 'lm' && lineM2(l) != null ? ' (' + fmt(lineM2(l)) + ' m²)' : ''} ${outside(l) ? `<span class="tag dev">${lineM2(l) < REVIEW_MIN ? 'Under ' + fmt(REVIEW_MIN) : 'Över ' + fmt(REVIEW_MAX)} m²</span>` : ''}</div>`).join('')}
  <p style="margin-top:8px"><button class="btn2" data-rv="${r.id}|godkand">Godkänn och publicera</button> <button class="btn2" data-rfix="${r.id}">Rätta</button> <button class="lnk" data-rv="${r.id}|avbojd">Avböj</button></p></div>`; }).join('')}</div>` : '';
  el.innerHTML = `<h1>Admin</h1>${sv}${rv}${ev}
  <div class="card stat"><div><b>${O.length}</b>företag</div><div><b>${O.filter(isFactory).length}</b>fabriker</div><div><b>${O.filter(isBuyer).length}</b>köpare</div><div><b>${nNew}</b>att verifiera</div><div><b>${live.length}</b>förfrågningar</div><div><b>${(A || []).filter(a => a.status !== 'nej').length}</b>svar med pris</div><div><b>${(L || []).filter(l => l.chosen_org_id).length}</b>valda fabriker</div><div><b>${(L || []).filter(l => l.outcome === 'affar').length}</b>affärer</div><div><b>${deals30}</b>affärer senaste 30 dagarna (mål 2)</div></div>
  <div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px"><h2>Företag</h2><select id="af" style="width:auto">${['alla', 'ny', 'verifierad', 'avstangd'].map(k => `<option value="${k}" ${f === k ? 'selected' : ''}>${k === 'alla' ? 'Alla' : STATUS[k]}</option>`).join('')}</select></div>
  <div class="scroll"><table><thead><tr><th>Företag</th><th>Roll</th><th>Ort</th><th>Kontakt</th><th>Produkter</th><th>Registrerad</th><th>Status</th><th></th></tr></thead><tbody>
  ${list.map(o => { const users = (P || []).filter(p => p.org_id === o.id); return `<tr><td><b>${esc(o.name)}</b><div class="sub">${o.org_nr ? esc(o.country + ' ' + orgnrShow(o.country, o.org_nr)) + ` <button class="lnk" data-recheck="${o.id}">Kontrollera igen</button>` : '<span class="tag dev">Org.nr saknas</span>'}</div>${o.org_nr ? '<div>' + regLine(o) + '</div>' : ''}<div class="sub">${users.map(u => esc(u.email)).join(', ')}</div></td><td>${ROLES[o.role]}</td><td>${esc(o.city || '–')}</td><td>${esc(o.contact_name || '')}<div class="sub">${esc(o.phone || '')}</div></td><td class="sub">${esc((o.products || []).join(', '))}${Object.entries(o.climate || {}).some(([, g]) => g.v || g.reg) ? '<div><span class="tag ok">EPD: ' + esc(Object.entries(o.climate).filter(([, g]) => g.v || g.reg).map(([p]) => p).join(', ')) + '</span></div>' : ''}${(o.iso || []).length ? '<div><span class="tag">ISO ' + esc(o.iso.join(', ')) + '</span></div>' : ''}</td><td>${day(o.created_at)}</td><td><span class="tag ${o.status === 'verifierad' ? 'ok' : o.status === 'avstangd' ? 'dev' : ''}">${STATUS[o.status]}</span></td>
  <td style="white-space:nowrap">${o.status !== 'verifierad' ? `<button class="btn2" data-st="${o.id}|verifierad">Verifiera</button> ` : ''}${o.status !== 'avstangd' && o.id !== S.org.id ? `<button class="lnk" data-st="${o.id}|avstangd">Stäng av</button>` : ''}${o.status === 'avstangd' ? `<button class="lnk" data-st="${o.id}|ny">Återaktivera</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="8" class="sub">Inga företag.</td></tr>'}
  </tbody></table></div></div>
  <div class="card"><h2>Senaste förfrågningar</h2><div class="scroll"><table><thead><tr><th>Datum</th><th>Köpare</th><th>Ort</th><th>Rader</th><th class="num">Svar</th><th>Status</th></tr></thead><tbody>
  ${live.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50).map(r => { const ls = (L || []).filter(l => l.request_id === r.id && !l.removed); const na = (A || []).filter(a => ls.some(l => l.id === a.line_id)).length; const ch = ls.filter(l => l.chosen_org_id).length; return `<tr><td>${day(r.created_at)}</td><td>${esc(O.find(o => o.id === r.buyer_org_id)?.name || '')}</td><td>${esc(r.city)}</td><td class="sub">${ls.map(l => esc(l.product) + ' ' + fmt(l.qty) + ' ' + U(l)).join('<br>')}</td><td class="num">${na}</td><td>${r.review === 'granskas' ? '<span class="tag dev">Granskas</span>' : r.review === 'avbojd' ? `<span class="tag dev">Avböjd</span>${r.review_reason ? '<div class="sub">' + esc(r.review_reason) + '</div>' : ''}<div><button class="lnk" data-rv="${r.id}|godkand">Godkänn ändå</button></div>` : ch ? `<span class="tag acc">${ch} vald</span>` : '<span class="tag">Öppen</span>'}</td></tr>`; }).join('') || '<tr><td colspan="6" class="sub">Inga förfrågningar än.</td></tr>'}
  </tbody></table></div></div>${fv}`;
  el.querySelectorAll('[data-epdok]').forEach(b => b.onclick = async () => { const [oid, p] = b.dataset.epdok.split('|'); const x = epdRows.find(y => y.o.id === oid && y.p === p); const vu = prompt('EPD:n är giltig till (ÅÅÅÅ-MM-DD). Lämna tomt om det inte framgår.', ''); if (vu === null) return; if (vu && !/^\d{4}-\d{2}-\d{2}$/.test(vu.trim())) return flash('Skriv datumet som ÅÅÅÅ-MM-DD.');
    const { error } = await sb.from('epd_checks').upsert({ org_id: oid, product: p, reg: x.g.reg || null, value: x.g.v ?? null, unit: x.g.u || 'ton', valid_until: vu.trim() || null, checked_at: new Date().toISOString(), checked_by: S.session.user.id }, { onConflict: 'org_id,product' }); if (error) return flash(errText(error)); flash('EPD:n är markerad som kontrollerad. Nya och ändrade svar märks Kontrollerad EPD.'); });
  el.querySelectorAll('[data-epddel]').forEach(b => b.onclick = async () => { const [oid, p] = b.dataset.epddel.split('|'); if (!confirm('Ta bort kontrollen?')) return; const { error } = await sb.from('epd_checks').delete().eq('org_id', oid).eq('product', p); if (error) return flash(errText(error)); flash('Kontrollen är borttagen.'); });
  $('af').onchange = e => { S.adminFilter = e.target.value; render(); };
  el.querySelectorAll('[data-rv]').forEach(b => b.onclick = async () => { const [id, st] = b.dataset.rv.split('|'); let reason = null;
    if (st === 'avbojd') { reason = prompt('Avböja förfrågan? Den går inte ut till fabrikerna och köparen får inget besked. Skäl (för er egen del, valfritt):', ''); if (reason === null) return; }
    const { error } = await sb.from('requests').update({ review: st, review_reason: reason || null }).eq('id', id); if (error) return flash(errText(error)); flash(st === 'godkand' ? 'Förfrågan är godkänd och syns nu för fabrikerna.' : 'Förfrågan är avböjd.'); });
  el.querySelectorAll('[data-rfix]').forEach(b => b.onclick = () => { const r = live.find(x => x.id === b.dataset.rfix); S.editReq = { ...r, _admin: true }; go('ny', true); });
  el.querySelectorAll('[data-recheck]').forEach(b => b.onclick = async () => { const { error } = await sb.from('organizations').update({ registry_checked_at: null, registry_status: null }).eq('id', b.dataset.recheck); if (error) return flash(errText(error)); flash('Bolaget kontrolleras mot registret inom tio minuter.'); });
  el.querySelectorAll('[data-st]').forEach(b => b.onclick = async () => { const [id, st] = b.dataset.st.split('|'); if (st === 'avstangd' && !confirm('Stänga av företaget? De kan logga in men inte se eller skicka förfrågningar.')) return; const { error } = await sb.from('organizations').update({ status: st }).eq('id', id); if (error) return flash(errText(error)); render(); });
}
