// Texter för startsidan och integritetspolicyn (visas för utloggade besökare).

export const LANDING = `
<section class="hero"><div class="wrap hero-in">
  <div class="hero-txt">
    <p class="kick">Marknadsplatsen för betongelement</p>
    <h1 class="big">Betongelement nära ert projekt, från en fabrik som möter era miljökrav</h1>
    <p class="lead">En förfrågan når prefabfabrikerna nära ert projekt. Ni får riktpriser utan telefonrunda, ser vilka fabriker som har en lucka i era veckor och får kontrollerad klimatdata till klimatdeklarationen.</p>
    <p class="lead">Väggar och socklar från närmaste fabrik. Balkonger och trappor från specialister. Plattbärlag och håldäck till lägst pris levererat.</p>
    <p class="free">Alltid gratis för köpare. Har ni en fabrik? Gratis i fyra månader, sedan från 995 kr i månaden efter det ni vinner.</p>
  </div>
  <div id="authwrap" class="hero-auth"></div>
</div></section>

<section class="wrap blk">
  <p class="kick">För köpare</p>
  <h2 class="h2">Tre skäl att fråga via Slotcast</h2>
  <div class="steps">
    <div><b>1</b><h3 class="h4">Riktpris från flera fabriker</h3><p>En förfrågan i stället för en telefonrunda. Fabriker nära projektet svarar anonymt med riktpris, transport och leveransveckor inom sju arbetsdagar.</p></div>
    <div><b>2</b><h3 class="h4">Leverans när det är bråttom</h3><p>Kryssa i Brådskande. Förfrågan når då också fabriker i Sverige och Danmark upp till 500 km bort som har en lucka i era veckor, och deras svar märks Bekräftad lucka.</p></div>
    <div><b>3</b><h3 class="h4">Klimatdata till deklarationen</h3><p>Varje svar visar CO2 för element och transport. När ni har valt fabrik hämtar ni dess klimatdata, med EPD-nummer och länk, till klimatdeklarationen.</p></div>
  </div>
  <p class="lead2" style="margin-top:18px">Under starten följer vi upp varje förfrågan personligen, från första svar till val av fabrik.</p>
  <button class="btn" data-reg="kopare">Begär riktpris</button>
</section>

<section class="wrap blk">
  <div class="two">
    <div>
      <p class="kick">Lediga luckor</p>
      <h2 class="h2">När en fabrik får luft syns det</h2>
      <p class="lead2">Fabriker anmäler en lucka när den uppstår, till exempel när en order flyttas. Luckan gäller i fyra veckor och försvinner sedan av sig själv. Ingen kalender, inget att hålla uppdaterat.</p>
      <p class="lead2">Som köpare ser ni lediga luckor per region när ni har loggat in, utan fabrikens namn. Med en lucka kan fabriken ofta både leverera tidigare och ge ett bättre pris.</p>
    </div>
    <div class="pane">
      <h3 class="h3">Så fungerar luckorna</h3>
      <ul>
        <li>Fabriken anger veckor, ungefärlig mängd i m² och gärna ett luckpris. Ingen produkt, eftersom fabrikerna tillverkar det mesta.</li>
        <li>En gång i månaden frågar vi fabrikerna om de har luft de närmaste 4–12 veckorna.</li>
        <li>Svar från en fabrik med lucka i era veckor märks Bekräftad lucka. Sorteringen är densamma: svar som uppfyller era krav först, sedan lägst pris levererat.</li>
        <li>Brådskande förfrågningar når fabriker i Sverige och Danmark med lucka upp till 500 km bort.</li>
      </ul>
    </div>
  </div>
</section>

<section class="wrap blk">
  <h2 class="h2">Så fungerar det</h2>
  <p class="lead2">Som branschen redan arbetar, i två steg: först ett riktpris på en grov beskrivning, sedan fast pris på ritningarna. Bara snabbare och till fler fabriker.</p>
  <div class="steps">
    <div><b>1</b><h3 class="h4">Köparen frågar</h3><p>Produkt med enkel kravställning, mängd i m² eller löpmeter, projektets adress, leveransveckor, eventuella klimatkrav och om det är bråttom.</p></div>
    <div><b>2</b><h3 class="h4">Fabrikerna svarar</h3><p>Anonymt: kan helt, delvis eller nej, riktpris, transport och fordon, leveransveckor och klimatnivå.</p></div>
    <div><b>3</b><h3 class="h4">Köparen väljer</h3><p>Då släpps namn och kontaktuppgifter åt båda håll. Köparen skickar ritningarna och hämtar fabrikens klimatdata.</p></div>
    <div><b>4</b><h3 class="h4">Fast offert</h3><p>Fabriken räknar på ritningarna. Affären görs direkt mellan parterna, och efter tre veckor frågar vi om det blev affär.</p></div>
  </div>
</section>

<section class="wrap blk">
  <div class="pane dark">
    <p class="kick">För fabriker</p>
    <h3 class="h3">Fyll produktionen med köpare ni inte når i dag</h3>
    <ul>
      <li>Förfrågningar på era produkter från projekt nära er: byggföretag, hallbyggare och andra fabriker. Ingen kalender att hålla uppdaterad.</li>
      <li>Anmäl en lucka när den uppstår. Den gäller i fyra veckor och era svar märks Bekräftad lucka. I en lucka är personal och formar redan betalda, så en order där ger bra täckning även med rabatt.</li>
      <li>En fråga i månaden: har ni luft de närmaste 4–12 veckorna? Svara med ett klick.</li>
      <li>Visa er klimatnivå med kontrollerad EPD. Den syns i varje svar och följer med till köparens klimatdeklaration.</li>
      <li>Riktpris först, fast offert när köparen har valt er. Ligger den fasta offerten för långt från riktpriset utan rimlig förklaring får ni sämre ranking.</li>
      <li>Konkurrenter ser aldrig era svar eller priser; bara köparen ser dem, som vid vanliga offertförfrågningar.</li>
      <li>Affären gör ni direkt med köparen. Avgiften följer det ni vinner, högst 2 % från steg Aktiv.</li>
    </ul>
    <button class="btn" data-reg="fabrik">Anslut er fabrik</button>
  </div>
</section>

<section class="wrap blk">
  <div style="max-width:760px">
    <p class="kick">För fabriker</p>
    <h2 class="h2">Behöver ni hjälp att hinna leverera?</h2>
    <p>Alla fabriker hamnar någon gång i en situation där efterfrågan är större än produktionen. Det kan vara en stor order som ni gärna vill ha men inte riktigt har kapacitet för och då vill ni lägga ut en del av den. Då brukar det bli telefonrunda: ni ringer kollegor, förklarar läget för var och en och hoppas att någon har plats.</p>
    <p>Med Slotcast lägger ni ut den delen en gång och anonymt. Fabriker nära projektet som har luft i produktionen svarar med pris och leveransvecka. Ni väljer och först då får ni veta vem det är.</p>
    <p class="sub">Den köpande fabriken ansvarar för hela leveransen mot sin kund. Slotcast är endast kontaktförmedlare.</p>
  </div>
</section>

<section class="wrap blk" id="klimat">
  <div class="two">
    <div>
      <p class="kick">Klimat</p>
      <h2 class="h2">Klimatet sitter i betongen</h2>
      <p>Betongelement väger mycket. En fabrik nära ger kortare transporter, vilket sänker både kostnaden och utsläppen. Men den största skillnaden i klimatpåverkan sitter i betongen: för en sandwichvägg skiljer det omkring 40 kg CO2e per m² mellan klimatnivå 1 och 4, och omkring 10 kg mellan en fabrik 5 mil bort och en 25 mil bort.</p>
      <p>Därför visar varje svar fabrikens klimatnivå och om EPD:n är kontrollerad. Fabriker utan EPD visas med ett generiskt värde, så alla kan vara med. Oavsett var fabriken ligger är det totalpriset som vinner, och närhet vinner oftast.</p>
      <p>Kraven växer. Enligt EU:s byggnadsdirektiv och Boverkets förslag ska nya byggnader över 1 000 m² redovisa klimatpåverkan för hela livscykeln från 2028, och senast 2030 kommer gränsvärden. Fabriker som visar sin klimatnivå nu har ett försprång när kraven kommer.</p>
    </div>
    <div class="pane">
      <h3 class="h3">Så räknar Slotcast klimatpåverkan</h3>
      <ol>
        <li><b>Fabriken lägger in sin EPD</b> per produkt: klimatpåverkan för tillverkningen (A1–A3), registreringsnummer och länk.</li>
        <li><b>Slotcast kontrollerar EPD:n</b>: att den finns i registret, gäller produkten, inte har gått ut och att värdet stämmer. Då märks den Kontrollerad EPD.</li>
        <li><b>Slotcast räknar om</b> till hela ordern, med elementens tjocklek och vikt.</li>
        <li><b>Transporten läggs till</b> (A4) med vägavstånd och fabrikens fordon, diesel eller fossilfri transport, enligt Boverkets klimatdatabas.</li>
        <li><b>Utan EPD</b> används ett generiskt värde: typvärdet plus 25 %. Därför lönar sig en egen EPD. <a href="#vagledning">Så får ni en EPD.</a></li>
        <li><b>Köparen hämtar klimatdata</b> för vald fabrik: A1–A3 per produkt, EPD-nummer, länk och transportens A4.</li>
      </ol>
      <p class="sub">Klimatnivå 1–4 följer Svensk Betongs vägledning för klimatförbättrad betong: 10, 20, 30 och 40 % eller mer under typvärdet. Nivå 5 (50 %) och nivå 6 (60 %) är Slotcasts tillägg. Slotcast räknar fram nivån ur fabrikens EPD.</p>
    </div>
  </div>
</section>

<section class="wrap blk" id="pris">
  <div class="pane">
    <p class="kick">Pris för fabriker</p>
    <h2 class="h2">Ni betalar efter det ni vinner</h2>
    <p>Gratis i fyra månader, till och med 31 mars 2027. Sedan en månadsavgift som följer det ni har vunnit via Slotcast föregående kvartal. Nivån räknas om varje kvartal, och ni kan sluta när ni vill.</p>
    <div class="scroll" style="width:100%"><table><thead><tr><th>Steg</th><th>Vunnet föregående kvartal</th><th class="num">Pris per månad</th></tr></thead><tbody>
      <tr><td><b>Start</b></td><td>under 375 000 kr</td><td class="num"><b>995 kr</b></td></tr>
      <tr><td><b>Aktiv</b></td><td>375 000–750 000 kr</td><td class="num"><b>2 495 kr</b></td></tr>
      <tr><td><b>Etablerad</b></td><td>750 000–1 500 000 kr</td><td class="num"><b>4 995 kr</b></td></tr>
      <tr><td><b>Partner</b></td><td>över 1 500 000 kr</td><td class="num"><b>9 995 kr</b></td></tr>
    </tbody></table></div>
    <ul>
      <li>Vunnet värde är mängd gånger riktpris på de förfrågningar där köparen har valt er och bekräftat affären. Affären räknas till kvartalet då köparen valde er.</li>
      <li>Nivån räknas om varje kvartal och gäller hela nästa kvartal, uppåt som nedåt.</li>
      <li>Från steg Aktiv betalar ni aldrig mer än 2 % av det ni har vunnit.</li>
      <li>Ett pris per bolag, oavsett hur många fabriker ni har.</li>
      <li>Ni ser ert vunna värde och nästa kvartals nivå i profilen.</li>
    </ul>
  </div>
</section>

<section class="cta"><div class="wrap cta-in">
  <div>
    <h2 class="h2">Kom igång gratis</h2>
    <p>Alltid gratis för köpare. Gratis för fabriker i fyra månader, sedan från 995 kr i månaden efter det ni vinner.</p>
  </div>
  <div class="cta-b"><button class="btn2" data-reg="kopare">Skapa konto som köpare</button><button class="btn3" data-reg="fabrik">Anslut er fabrik</button></div>
</div></section>

<section class="wrap blk faq">
  <h2 class="h2">Vanliga frågor</h2>
  <details><summary>Kostar det något?</summary><p>Köpare betalar ingenting. Fabriker är med gratis till och med 31 mars 2027. Sedan följer avgiften det fabriken har vunnit via Slotcast föregående kvartal, från 995 till 9 995 kr i månaden, och den räknas om varje kvartal. Från steg Aktiv är det aldrig mer än 2 % av det vunna värdet.</p></details>
  <details><summary>Behöver fabriken ange ledig kapacitet?</summary><p>Nej, det finns ingen kalender. Fabriken kan anmäla en lucka när den uppstår, och den gäller i fyra veckor. En gång i månaden frågar vi om fabriken har luft de närmaste 4–12 veckorna. I profilen anger fabriken sin ungefärliga kapacitet i m² per vecka. Är den fullbelagd svarar den inte.</p></details>
  <details><summary>Vad betyder Bekräftad lucka?</summary><p>Att fabriken har anmält en lucka i era leveransveckor, eller har svarat ja på månadens fråga om luft. Svaret sorteras på pris som alla andra, men märkningen visar att fabriken har plats.</p></details>
  <details><summary>Vad händer när vi kryssar i Brådskande?</summary><p>Förfrågan går som vanligt till fabrikerna nära projektet, och dessutom till fabriker i Sverige och Danmark upp till 500 km bort som har en lucka i era veckor. Fabriker behöver oftast tillverkningsritningar 6–8 veckor före produktion, så brådskande förfrågningar fungerar bäst när ritningarna är klara.</p></details>
  <details><summary>Vad är en kontrollerad EPD?</summary><p>Slotcast har kontrollerat att EPD:n finns i registret där den är publicerad, att den gäller produkten och inte har gått ut, och att värdet i profilen stämmer med EPD:n. Siffrorna i EPD:n är fabrikens egna och granskade av tredje part.</p></details>
  <details><summary>Kan vi använda klimatdatan i klimatdeklarationen?</summary><p>Ja. När ni har valt fabrik hämtar ni dess klimatdata: A1–A3 per produkt, EPD-nummer och länk samt transportens A4. Med fabrikens EPD i stället för generiska värden blir deklarationen oftast lägre. För klimatdeklarationen gäller Boverkets regler.</p></details>
  <details><summary>Hur exakta är priserna i första svaret?</summary><p>Det är riktpriser, byggda på det köparen har angett. Fast pris lämnar fabriken på ritningarna när köparen har valt den. Ligger den fasta offerten för långt från riktpriset utan rimlig förklaring får fabriken sämre ranking.</p></details>
  <details><summary>Vem ser vad?</summary><p>Fabrikerna ser en anonym förfrågan. Köparen ser svaren utan fabrikernas namn. Konkurrerande fabriker ser aldrig varandras svar, som vid vanliga offertförfrågningar. Namn och kontaktuppgifter släpps när köparen väljer fabrik.</p></details>
  <details><summary>Vilka fabriker får vår förfrågan?</summary><p>Fabriker som tillverkar produkten och ligger nära projektet. Kommer det färre än tre svar som uppfyller kraven, söker vi vidare bland fler fabriker. Fabrikerna svarar inom sju arbetsdagar.</p></details>
  <details><summary>Vem ansvarar för transporten?</summary><p>Köparen och fabriken, som i dag. Fabriken anger sin transportkostnad i svaret; lämnas den tom visas priset exklusive transport. Köparen ser km och transportens CO2 för varje svar.</p></details>
  <details><summary>Hur räknas avståndet?</summary><p>Som vägavstånd för lastbil mellan fabrikens adress och projektets adress, från en karttjänst. Saknas adressen räknas avståndet till orten.</p></details>
  <details><summary>Måste fabriken ha en EPD?</summary><p>Nej. Utan EPD används ett generiskt värde: typvärdet plus 25 %, i linje med Boverkets konservativa värden. Med en egen, kontrollerad EPD syns fabrikens verkliga, oftast lägre klimatpåverkan, och köparen kan använda den i sin klimatdeklaration. <a href="#vagledning">Läs vägledningen.</a></p></details>
  <details><summary>Kan vi ladda upp ritningar?</summary><p>Uppladdning av ritningar och underlag kommer snart. Tills vidare skickar ni underlaget direkt till fabriken när ni har valt den.</p></details>
</section>

<footer class="foot"><div class="wrap foot-in">
  <div class="logo">slot<span>cast</span></div>
  <p><a href="mailto:filip@bjornstjerna.se">filip@bjornstjerna.se</a> · <a href="#vagledning">Vägledning klimatdata</a> · <a href="#integritet">Integritetspolicy</a></p>
</div></footer>
`;

export const POLICY = `
<div class="wrap blk policy"><div class="card">
<p><a href="#">← Tillbaka</a></p>
<h1>Integritetspolicy för Slotcast</h1>
<p class="sub">Gäller från [DATUM]</p>

<h2>Vem ansvarar för dina uppgifter</h2>
<p>Slotcast drivs av [BOLAG], org.nr [XXXXXX-XXXX], som är personuppgiftsansvarig. Frågor om dina uppgifter skickar du till <a href="mailto:filip@bjornstjerna.se">filip@bjornstjerna.se</a>.</p>

<h2>Vilka uppgifter vi samlar in</h2>
<ul>
<li>Kontouppgifter: företagets namn, kontaktperson, telefon, e-post, ort och adress, roll och vilka produkter fabriken tillverkar. För fabriker även kapacitet, klimatuppgifter (EPD) och ISO-certifiering. Lösenordet sparas krypterat och kan inte läsas av oss.</li>
<li>Uppgifter i tjänsten: förfrågningar (till exempel projektets adress, mängder och leveransveckor), fabrikernas svar och offerter, transporttaxa, luckor i produktionen och svar på frågan om luft, om det blev affär och fabrikens vunna värde och avgiftsnivå per kvartal.</li>
<li>Tekniska uppgifter: inloggningsuppgifter för att hålla dig inloggad samt loggar med IP-adress och tidpunkt, som våra leverantörer sparar för drift och säkerhet.</li>
</ul>

<h2>Varför vi använder uppgifterna och med vilken rätt</h2>
<ul>
<li>För att leverera tjänsten: skapa konto, skicka förfrågningar och svar, visa kontaktuppgifter när en köpare har valt fabrik och skicka mejl från tjänsten, till exempel frågan om det blev affär. Grunden är avtalet med dig när du registrerar dig.</li>
<li>För att verifiera nya företag och förhindra missbruk. Grunden är vårt berättigade intresse av en säker marknadsplats.</li>
<li>För att följa upp om det blev affär och förbättra tjänsten. Grunden är vårt berättigade intresse.</li>
<li>För att räkna fabrikens avgift per kvartal och för bokföring när fabriker betalar. Grunden är avtalet med fabriken och vår rättsliga skyldighet.</li>
</ul>

<h2>Vem som ser uppgifterna</h2>
<p>Fabriker ser förfrågningar utan köparens namn. Köpare ser svar utan fabrikens namn. När en köpare väljer en fabrik ser båda varandras namn och kontaktuppgifter och fabriken ser projektets adress. Konkurrerande fabriker ser aldrig varandras svar, som vid vanliga offertförfrågningar.</p>
<p>Vi säljer inga uppgifter. Vi använder följande leverantörer, som behandlar uppgifter för vår räkning enligt personuppgiftsbiträdesavtal:</p>
<ul>
<li>Supabase: databas och inloggning. Uppgifterna lagras i Stockholm (EU).</li>
<li>Vercel: driftar webbplatsen. Vercel är ett amerikanskt bolag; överföring utanför EU sker med stöd av EU:s standardavtalsklausuler [KONTROLLERA].</li>
<li>[E-POSTLEVERANTÖR]: skickar mejl från tjänsten.</li>
</ul>

<h2>Hur länge vi sparar uppgifterna</h2>
<p>Så länge kontot är aktivt. När ett konto avslutas raderar vi uppgifterna inom 12 månader. Förfrågningar och svar som andra användare har fått kan finnas kvar i avidentifierad form för statistik. Bokföringsunderlag sparar vi i sju år enligt bokföringslagen.</p>

<h2>Cookies</h2>
<p>Vi använder inga cookies för spårning eller reklam. Webbläsaren sparar bara det som behövs för att hålla dig inloggad.</p>

<h2>Dina rättigheter</h2>
<p>Du har rätt att få veta vilka uppgifter vi har om dig, att få fel rättade, att få uppgifter raderade, att begränsa eller invända mot behandlingen och att få ut dina uppgifter i ett läsbart format. Skriv till <a href="mailto:filip@bjornstjerna.se">filip@bjornstjerna.se</a>. Är du inte nöjd kan du klaga hos Integritetsskyddsmyndigheten, <a href="https://www.imy.se" target="_blank" rel="noopener">imy.se</a>.</p>

<h2>Klimatuppgifter och beräkningar</h2>
<p>Klimatnivå, CO2 för element och transport och vägledningen bygger på fabrikernas egna uppgifter, Svensk Betongs typvärden och generiska värden (typvärdet plus 25 %, som Boverkets konservativa värden). Slotcast kontrollerar bara att en EPD märkt Kontrollerad EPD finns i registret, gäller produkten, inte har gått ut och att värdet stämmer med EPD:n. Övriga uppgifter har Slotcast inte kontrollerat, och Slotcast ansvarar inte för uppgifterna eller för beslut som fattas utifrån dem. Varje fabrik ansvarar för att de uppgifter den lägger in, till exempel EPD-värde och ISO-certifiering, stämmer. Se <a href="#vagledning">vägledningen</a>.</p>

<h2>Ändringar</h2>
<p>Ändrar vi policyn meddelar vi det i tjänsten och via mejl om ändringen är väsentlig.</p>
</div></div>
`;

export const GUIDE = `
<div class="wrap blk policy"><div class="card">
<p><a href="#">← Tillbaka</a></p>
<h1>Vägledning: klimatdata för er fabrik</h1>
<p class="lead2">Ni behöver ingen EPD för att vara med i Slotcast. Men med en egen EPD syns er verkliga klimatpåverkan, som oftast är lägre än det generiska värdet. Så här kommer ni igång, i tre steg.</p>
<p class="sub">Vägledningen är allmän information. Slotcast ansvarar inte för siffrorna eller för hur ni tar fram er EPD; se friskrivningen längst ner.</p>

<h2>Steg 1: Ni är med direkt, med generiskt värde</h2>
<p>Lämnar ni klimatfälten tomma i profilen visar Slotcast ett generiskt värde för produkten: typvärdet plus 25 %, alltså medvetet högt satt, i linje med Boverkets konservativa värden (Boverkets egna värden per produkt kan avvika något). Köparen ser "generiskt värde" i stället för en EPD. Ni förlorar inga förfrågningar på det: lägst pris levererat kommer först och klimatet markeras bara när köparen själv har ställt krav.</p>

<h2>Steg 2: Ta fram en egen EPD</h2>
<ul>
<li><b>Vad det är:</b> en miljövarudeklaration enligt EN 15804, granskad av tredje part. Den visar klimatpåverkan för tillverkningen (A1–A3) i kg CO2e, oftast per ton element. Den gäller i fem år.</li>
<li><b>Enklaste vägen:</b> Svensk Betongs EPD-verktyg (IVL EPD-generator för betong), som medlemmar kan använda. Ni fyller i recept, energi och transporter av råvaror. Verktyget räknar. EPD:n publiceras hos EPD-Norge (EPD Global). Andra vägar är One Click LCA eller en konsult.</li>
<li><b>Vad ni behöver samla in:</b> recept per produkt (cement, tillsatsmaterial, ballast, armering, isolering), el och värme i fabriken under ett år, total produktion i ton och avstånd till era leverantörer.</li>
<li><b>Börja med er största produkt.</b> En EPD per produkttyp räcker, till exempel massiv vägg eller sandwichvägg.</li>
</ul>
<p>Lägg sedan in värdet, registreringsnumret och länken i profilen. Slotcast räknar fram er klimatnivå och kontrollerar EPD:n mot registret. En kontrollerad EPD märks Kontrollerad EPD i era svar, och köparen kan hämta den till sin klimatdeklaration.</p>

<h2>Steg 3: Klimatförbättra betongen</h2>
<p>Det vanligaste sättet är att ersätta en del av cementen med slagg eller att byta till en cement med lägre klimatpåverkan. Varje steg om 10 % under typvärdet ger en nivå: nivå 1–4 enligt Svensk Betong samt nivå 5 och 6 (50 och 60 %) som Slotcast har lagt till.</p>

<h2>Standardmått: vad brukar en betong ha?</h2>
<p>Typvärdet är vad en vanlig betong av produkten brukar ha i klimatpåverkan för tillverkningen, enligt Svensk Betongs vägledning för klimatförbättrad betong (tabell 3, inomhus och balkonger utomhus). Jämför med er EPD.</p>
<div class="scroll"><table><thead><tr><th>Produkt</th><th class="num">Typvärde, kg CO2e/ton</th><th class="num">Generiskt (utan EPD)</th><th class="num">Nivå 1</th><th class="num">Nivå 4</th><th class="num">Nivå 5</th><th class="num">Nivå 6</th><th class="num">Typvärde, kg CO2e/m² (ungefär)</th></tr></thead><tbody>
<tr><td>Sandwichvägg</td><td class="num">235</td><td class="num">294</td><td class="num">211</td><td class="num">141</td><td class="num">117</td><td class="num">94</td><td class="num">130 (innerskiva 150 + ytterskiva 80 mm)</td></tr>
<tr><td>Massiv vägg</td><td class="num">155</td><td class="num">194</td><td class="num">139</td><td class="num">93</td><td class="num">77</td><td class="num">62</td><td class="num">74 (200 mm)</td></tr>
<tr><td>Sockel</td><td class="num">235</td><td class="num">294</td><td class="num">211</td><td class="num">141</td><td class="num">117</td><td class="num">94</td><td class="num">85 (innerskiva 100 + ytterskiva 50 mm)</td></tr>
<tr><td>Plattbärlag, filigran</td><td class="num">185</td><td class="num">231</td><td class="num">166</td><td class="num">111</td><td class="num">92</td><td class="num">74</td><td class="num">22 (50 mm)</td></tr>
<tr><td>Plattbärlag, massiv RD-platta</td><td class="num">185</td><td class="num">231</td><td class="num">166</td><td class="num">111</td><td class="num">92</td><td class="num">74</td><td class="num">89 (200 mm)</td></tr>
<tr><td>Håldäck</td><td class="num">135</td><td class="num">169</td><td class="num">121</td><td class="num">81</td><td class="num">67</td><td class="num">54</td><td class="num">42 (HD/F 200, motsvarar 130 mm massiv betong)</td></tr>
<tr><td>Balkong</td><td class="num">210</td><td class="num">263</td><td class="num">189</td><td class="num">126</td><td class="num">105</td><td class="num">84</td><td class="num">111 (220 mm)</td></tr>
<tr><td>Trappa</td><td class="num">210</td><td class="num">263</td><td class="num">189</td><td class="num">126</td><td class="num">105</td><td class="num">84</td><td class="num">–</td></tr>
</tbody></table></div>
<p class="sub">Värdena gäller tillverkningen (A1–A3) inklusive armering, ingjutningsgods och isolering. Nivåkolumnerna visar högsta värde för nivån (10, 40, 50 och 60 % under typvärdet); Svensk Betongs egen tabell avrundar värdena något. Nivå 5 och 6 finns bara hos Slotcast. Massiv vägg motsvarar "Väggar (RV)" och sockel räknas som sandwichvägg. Per m² är ungefärligt, med 2,4 ton betong per m³ och bara betongskivorna (isoleringens vikt ingår inte).</p>

<h2>Mät alltid på samma sätt</h2>
<ul>
<li>Använd klimatpåverkan för tillverkningen, A1–A3, raden GWP-GHG (annars GWP-total).</li>
<li>Ange helst per ton, som EPD:erna gör. Slotcast räknar om till hela ordern.</li>
<li>Transporten (A4) räknar Slotcast själv, utifrån avstånd och om ni kör diesel eller fossilfri transport.</li>
</ul>

<h2>Certifiering</h2>
<p>Kryssa i profilen i om ni har ISO 9001 (kvalitet), ISO 14001 (miljö) eller ISO 45001 (arbetsmiljö). Det visas för köparen i era svar.</p>

<h2>Friskrivning</h2>
<p>Vägledningen är allmän information och ingen rådgivning. Typvärdena kommer från Svensk Betong. De generiska värdena är typvärdet plus 25 %, i linje med Boverkets konservativa värden. Värdena per m² och klimatnivåerna är förenklade beräkningar och kan avvika från en verklig EPD.</p>
<p>Slotcast ansvarar inte för siffrorna, för hur ni tar fram en EPD eller för beslut som fattas utifrån vägledningen. Varje fabrik ansvarar själv för de uppgifter den lägger in. Klimatnivån som Slotcast räknar fram gäller bara om EPD-värdet stämmer.</p>
<p>Kontrollera alltid aktuella värden i källorna och låt en EPD granskas av tredje part enligt EN 15804. För klimatdeklarationer gäller Boverkets regler.</p>

<p class="sub">Källor: <a href="https://www.svenskbetong.se/component/sbdocs/ladda-ner/60/vagledning-klimatforbattrad-betong-utgava-2" target="_blank" rel="noopener">Svensk Betong, Vägledning klimatförbättrad betong, utgåva 2</a> · <a href="https://www.boverket.se/sv/klimatdeklaration/klimatdatabas/" target="_blank" rel="noopener">Boverkets klimatdatabas</a>. Frågor: <a href="mailto:filip@bjornstjerna.se">filip@bjornstjerna.se</a></p>
</div></div>
`;
