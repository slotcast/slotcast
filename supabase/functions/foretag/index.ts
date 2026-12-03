// Kontroll mot företagsregistren. action "check" (var tionde minut från pg_cron, kräver x-cron-secret):
// slår upp bolag med organisationsnummer som inte är kontrollerade och sparar namn, adress, form och status.
//   Sverige: Bolagsverket, API för värdefulla datamängder (BOLAGSVERKET_CLIENT_ID och BOLAGSVERKET_CLIENT_SECRET).
//   Danmark: CVR, system-til-system (CVR_USER och CVR_PASSWORD); utan dem cvrapi.dk.
//   Polen: Wykaz podatników VAT (Finansministeriet), utan nyckel; omfattar momsregistrerade.
// action "lookup" (samma hemlighet) slår upp ett nummer utan att spara.
// Hittas bolaget och är det verksamt blir ett nytt konto verifierat. Annars står kontot kvar som nytt och syns för admin.
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });
type R = { status: 'ok' | 'inaktiv' | 'ej_hittad' | 'ej_svar'; name?: string; address?: string; form?: string; source: string; note?: string };
const join = (...p: unknown[]) => p.map((x) => String(x ?? '').trim()).filter(Boolean).join(', ');
const timed = (url: string, init: RequestInit = {}, ms = 10000) => fetch(url, { ...init, signal: AbortSignal.timeout(ms) });

let seToken: { v: string; until: number } | null = null;
async function se(nr: string): Promise<R> {
  const source = 'Bolagsverket';
  const id = Deno.env.get('BOLAGSVERKET_CLIENT_ID'), secret = Deno.env.get('BOLAGSVERKET_CLIENT_SECRET');
  if (!id || !secret) return { status: 'ej_svar', source, note: 'nyckel saknas' };
  const env = Deno.env.get('BOLAGSVERKET_ENV') === 'test' ? '-accept2' : '';
  if (!seToken || seToken.until < Date.now()) {
    const t = await timed(`https://portal${env}.api.bolagsverket.se/oauth2/token`, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + btoa(`${id}:${secret}`) },
      body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'vardefulla-datamangder:read' }),
    });
    if (!t.ok) return { status: 'ej_svar', source, note: 'token ' + t.status };
    const j = await t.json();
    seToken = { v: j.access_token, until: Date.now() + ((+j.expires_in || 300) - 30) * 1000 };
  }
  const r = await timed(`https://gw${env}.api.bolagsverket.se/vardefulla-datamangder/v1/organisationer`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${seToken.v}` }, body: JSON.stringify({ identitetsbeteckning: nr }),
  });
  if (r.status === 404 || r.status === 400) return { status: 'ej_hittad', source };
  if (!r.ok) return { status: 'ej_svar', source, note: 'http ' + r.status };
  const o = (await r.json())?.organisationer?.[0];
  if (!o) return { status: 'ej_hittad', source };
  const names = o.organisationsnamn?.organisationsnamnLista || [];
  const name = (names.find((n: any) => n?.organisationsnamntyp?.kod === 'FORETAGSNAMN') || names[0])?.namn;
  const a = o.postadressOrganisation?.postadress || {};
  // Avregistrerad: något fält vars namn innehåller "avregistrer" har ett värde (datum eller orsak)
  const gone = (function find(x: any): boolean {
    if (!x || typeof x !== 'object') return false;
    return Object.entries(x).some(([k, v]) => (/avregistrer/i.test(k) && v != null && typeof v !== 'object' && v !== '') || find(v));
  })(o);
  const active = o.verksamOrganisation?.kod !== 'NEJ' && !gone;
  return { status: name ? (active ? 'ok' : 'inaktiv') : 'ej_hittad', name, address: join(a.utdelningsadress, join(a.postnummer, a.postort).replace(',', '')), form: o.organisationsform?.klartext, source };
}

async function dk(nr: string): Promise<R> {
  const user = Deno.env.get('CVR_USER'), pw = Deno.env.get('CVR_PASSWORD');
  if (user && pw) {
    const source = 'CVR';
    const r = await timed('http://distribution.virk.dk/cvr-permanent/virksomhed/_search', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(`${user}:${pw}`) },
      body: JSON.stringify({ query: { term: { 'Vrvirksomhed.cvrNummer': +nr } }, size: 1 }),
    });
    if (!r.ok) return { status: 'ej_svar', source, note: 'http ' + r.status };
    const v = (await r.json())?.hits?.hits?.[0]?._source?.Vrvirksomhed;
    if (!v) return { status: 'ej_hittad', source };
    const m = v.virksomhedMetadata || {}, a = m.nyesteBeliggenhedsadresse || {};
    const st = String(m.sammensatStatus || '').toLowerCase();
    return { status: /aktiv|normal/.test(st) && !/ophørt|opløst|konkurs/.test(st) ? 'ok' : 'inaktiv', name: m.nyesteNavn?.navn,
      address: join([a.vejnavn, a.husnummerFra].filter(Boolean).join(' '), [a.postnummer, a.postdistrikt].filter(Boolean).join(' ')),
      form: m.nyesteVirksomhedsform?.langBeskrivelse, source };
  }
  const source = 'CVR (cvrapi.dk)';
  const r = await timed(`https://cvrapi.dk/api?vat=${nr}&country=dk`, { headers: { 'User-Agent': 'Slotcast - registerkontroll - hej@send.bjornstjerna.se' } });
  if (r.status === 404) return { status: 'ej_hittad', source };
  if (!r.ok) return { status: 'ej_svar', source, note: 'http ' + r.status };
  const j = await r.json();
  if (j.error) return { status: /NOT_FOUND/i.test(j.error) ? 'ej_hittad' : 'ej_svar', source, note: j.error };
  return { status: j.enddate ? 'inaktiv' : 'ok', name: j.name, address: join(j.address, [j.zipcode, j.city].filter(Boolean).join(' ')), form: j.companydesc, source };
}

async function pl(nr: string): Promise<R> {
  const source = 'Wykaz podatników VAT';
  const date = new Date().toISOString().slice(0, 10);
  const r = await timed(`https://wykazpodatnikowvat.mf.gov.pl/api/search/nip/${nr}?date=${date}`);
  if (!r.ok) return { status: r.status === 400 ? 'ej_hittad' : 'ej_svar', source, note: 'http ' + r.status };
  const s = (await r.json())?.result?.subject;
  if (!s) return { status: 'ej_hittad', source, note: 'inte momsregistrerat' };
  return { status: s.removalDate ? 'inaktiv' : 'ok', name: s.name, address: s.workingAddress || s.residenceAddress, form: s.statusVat ? 'VAT: ' + s.statusVat : undefined, source };
}

Deno.serve(async (req) => {
  let body: any;
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  if (!['check', 'lookup'].includes(body?.action)) return json({ error: 'unknown_action' }, 400);
  const { data: ok } = await db.rpc('foretag_cron_ok', { s: req.headers.get('x-cron-secret') || '' });
  if (!ok) return json({ error: 'forbidden' }, 403);
  // Uppslag utan att spara (för test och felsökning): { action: 'lookup', country, org_nr }
  if (body.action === 'lookup') {
    const nr = String(body.org_nr || '').replace(/\D/g, ''), c = String(body.country || '');
    try { return json(c === 'SE' ? await se(nr) : c === 'DK' ? await dk(nr) : c === 'PL' ? await pl(nr) : { error: 'country' }); }
    catch (e) { return json({ status: 'ej_svar', note: String((e as Error).message || e) }); }
  }
  const { data: due } = await db.rpc('registry_due');
  const out: any[] = [];
  for (const o of (due || []) as any[]) {
    let r: R;
    try { r = o.country === 'SE' ? await se(o.org_nr) : o.country === 'DK' ? await dk(o.org_nr) : await pl(o.org_nr); }
    catch (e) { r = { status: 'ej_svar', source: o.country, note: String((e as Error).message || e).slice(0, 80) }; }
    const upd: Record<string, unknown> = { registry_status: r.status, registry_name: r.name || null, registry_address: r.address || null,
      registry_form: r.form || null, registry_source: r.note ? `${r.source} (${r.note})` : r.source, registry_checked_at: new Date().toISOString() };
    if (r.status === 'ok' && o.status === 'ny') upd.status = 'verifierad';
    await db.from('organizations').update(upd).eq('id', o.id);
    out.push({ id: o.id, status: r.status });
  }
  return json({ checked: out.length, out });
});
