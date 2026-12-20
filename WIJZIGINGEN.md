## 0.233.0 (20 december 2026): Wessel Young wordt niet meer aangevallen
- Melding Karel: Wessel de held werd door vijanden aangevallen, ook al kan hij niet dood.
- js/strijd.js: wachtBuiten() telt nu ook onkwetsbare eenheden (Wessel Young). Vijanden, de burchtpijlen en wraak kiezen hem niet meer als doelwit. Hij blijft gewoon zichtbaar, selecteerbaar en bruikbaar (aura en Plea for Peace ongewijzigd).
- Test tests/wessel233.mjs (faalde eerst met 171 keer doelwit, nu 0). tests/wessel10.mjs: bewegingsmarge bij de stilstand van 0.05 naar 0.5 tegel (vijanden staan niet meer stil om Wessel te slaan, en lopen een stukje door voor de stilstand ingaat).
## 0.232.0 (20 december 2026): Back-knop in het bouwmenu vrij van de iOS-statusbalk
- Op een staande iPhone lag de iOS-statusbalk over de Back-knop van het bouwmenu. In html.gedraaid schuift nu alleen #bouwbalk op (padding-left = safe-area-inset-top, max 12px). Hoekknoppen blijven staan.
- Niet op een echte iPhone getest. Test: tests/bouwbalk232.mjs.

## 0.231.0 (19 december 2026): zwaard sluit het legermenu en laat soldaten los
- Wens Karel: als je soldaten hebt gekozen en op het zwaardje tikt, ga je uit het zwaardmenu. Dan worden alle eerder gekozen soldaten losgelaten (gelezen als "deselecteren").
- Alleen als het legermenu open stond en het zwaard het sluit. Tik je het zwaard om het menu te openen, dan blijft je keuze staan.
- Code: bijLegerSluit in js/ui.js, opLegerSluit in js/main.js. Test: tests/zwaardsluit231.mjs.
## 0.230.0 (20 december 2026): Witherheath (level 1) veel makkelijker
- Eerste aanval 420 s (was 240), tussen aanvallen 250 s (was 170), rood op 55% sterkte, rode koning 50% leven, muren 70%, 2 wachters, aanvalsniveau max 1, meer begingrondstoffen. Alleen data/campagne.json.
- Test: tests/witherheath230.mjs; rood32 aangepast aan level 1.

## 0.229.0 (19 december 2026): melding bij te weinig resources
- Wens Karel: tik je op Place (de hamer) terwijl je het niet kunt betalen, dan komt er een melding in beeld met de reden.
- De melding noemt welke grondstof ontbreekt en hoeveel, plus wat het kost. Voorbeeld: "Cannot place the tower: not enough resources. You are 8 stone short (it costs 14 stone)."
- Alleen als er een geldige plek gekozen is. Zonder plek of op een plek waar het niet mag, blijft de tip boven in beeld de reden geven en sluit de hamer het bouwmenu zoals voorheen.
- Code: tekort-melding in toonBouw (js/main.js), ui.opGeweigerd en hamerklik in js/ui.js. Test: tests/tekort229.mjs.
## 0.228.0 (19 december 2026): koning voert opdrachten uit
- Wens Karel: geef je de koning een opdracht (aanvallen), dan voert hij die uit en vlucht hij niet. Alleen zonder opdracht is vluchten naar het dak zijn eerste actie als hij wordt aangevallen.
- spelerKoningDenk in js/strijd.js: heeft de koning een bevel (aanval, bouwwerk beuken, ladder, klimmen, gracht), dan geen vlucht. Is de opdracht klaar en nog gevaar, dan vlucht hij weer.
- Test: tests/koningbevel228.mjs (zonder opdracht dak, met aanvalsbevel geen dak). koning_vlucht50, koningsdak_speler48, koning164 en beulkoning226 blijven groen.

## 0.227.0 (17 december 2026): crashmelding
- Wens Karel: als het spel crasht, krijgt de speler een melding en kan die naar Karel doorgestuurd worden.
- Nieuw js/crashmelding.js (klassiek script in de head): vangt window error en unhandledrejection. Toont een scherm met uitleg en technische gegevens (fout, plek, stack, spelversie, modus, spelstap, toestel, venster, tijd; geen persoonsgegevens, geen kamercode).
- Knoppen: Stuur melding door (deelmenu van het toestel, anders kopieren naar klembord), Herstart het spel, Verder spelen.
- Niet bij elke kleine fout: ruis (ResizeObserver, netwerkfouten, geluid dat niet mag starten, fouten uit extensies of andere sites) wordt genegeerd en komt wel in het logje van de melding. Dezelfde fout verschijnt een keer; na Verder spelen hoogstens drie schermen per bezoek.
- Vervangt het oude rode blok (#fout) uit index.html.
- Test: tests/crash227.mjs.

## 0.223.0 (14 december 2026): vrienden, online-status en uitnodigen voor een duel
- Wens Karel: vrienden toevoegen en zien wanneer ze online zijn. Karel koos de ruimste variant: ook zoeken op profielnaam.
- Nieuwe knop Friends op het beginscherm (met een rood getal voor verzoeken en uitnodigingen) en een tab Friends in het profielscherm.
- Vinden: op profielnaam (minstens 2 tekens, 10 treffers) of met je vriendcode van 6 tekens (Share code). Je ziet alleen profielnaam en banier, nooit Google-naam of e-mail.
- Verzoek: Accept / Decline; je eigen verzoek kun je intrekken (Cancel), een vriend verwijderen met twee tikken (Remove, Tap again).
- Online-status: elke minuut een seintje naar de server zolang het spel open is. Online = laatste 150 s, met "Online", "Online, playing" of "Online, in a battle"; anders "Last seen 5 min ago".
- Privacy: "Show friends when I am online" en "Let others find me by name" (beide standaard aan). Uit = vrienden zien geen status; niet meer op naam te vinden, wel met je code.
- Invite to duel: maakt een gewone duelkamer (wachtruimte, laatst gekozen of eerste open slagveld); je vriend krijgt in het hoofdmenu een melding met Join of Not now (10 minuten geldig). Multiplayer moet open zijn (eerste drie levels).
- Alleen voor ingelogde spelers. Server: tools/vrienden.sql (tabellen vriendkaart, vriendschap, uitnodiging achter RLS; alles via vriend_* functies). NOG NIET toegepast op Supabase: wacht op Karels OK.
- Test: tests/vrienden223.mjs.

## 0.222.0 (14 december 2026): punten en scorebord
- Wens Karel: een scorebord met de speler met de meeste punten, plus een puntensysteem.
- Punten komen uit wat je al gehaald hebt, dus ze gaan alleen omhoog: campagnelevel (proloog t/m 10) 100, Standard-slagveld 50, Endless 10 per golf van je beste record per slagveld, online duel gewonnen 30 (nieuw bijgehouden in burcht-banier.duelWinst, telt vanaf deze versie). Plafonds: max 300 golven per veld, max 1000 duels.
- Knop Scoreboard op het beginscherm (onder Inventory) en tab Scoreboard in het profiel: links je eigen punten met uitsplitsing, rechts de top 50 met plaats, banier, naam en punten; jouw rij is gemarkeerd.
- Op het bord staan alleen spelers met een account. Naam en banier komen uit het profiel (zelf gekozen), nooit de Google-naam. Zonder naam: Nameless knight. Gasten zien het bord wel.
- Server: functie scorebord() in Supabase rekent de punten zelf uit de bewaarde stand (tools/scorebord.sql); de telefoon stuurt geen score. Zelfde regels als js/punten.js.
- Restrisico: wie het spel ombouwt kan zijn eigen stand vervalsen; de plafonds beperken dat. Duelwinst kan de server niet nagaan.
- Test: tests/scorebord222.mjs (met PG_SCOREBORD ook de echte SQL tegen js/punten.js).

## 0.220.0 (13 december 2026): drie nieuwe Store-ruiters
- Wens Karel (voorstel 1, 2 en 5): Heavy Lancer, Scout Rider en Shadow Rider. Alle getallen zijn startwaarden voor een testronde en nog niet gespeeld.
- Alle drie komen uit de stal (paardenboer, 5 paardenplaatsen per stal, tarwe als voer, kunnen niet klimmen) en hebben maxPerLeger 1000 (zoals PR 44, 0.219.0).
- Heavy Lancer (3.500 Crowns, 3 legerplekken, 40 goud, 6 koper, 8 tarwe): snelheid 2,6, leven 100, charge 400% (Mounted Knight 250%). Na een charge-klap 4 s kwetsbaar (1,5x schade) en traag (0,4x snelheid): veld naKlap in economie.json, strijd.js raak en loopKeer.
- Scout Rider (2.500 Crowns, 1 legerplek, 18 goud, 2 koper, 4 tarwe): snelheid 4,8, leven 32, zicht 14. Veld doorzien 9: binnen 9 tegels kunnen Assassin, Saboteur en een vermomde Lysbet zich niet meer verbergen voor jouw leger (hergebruikt de ziener-logica, zienerZicht in strijd.js); Lysbets vermomming valt dan weg.
- Shadow Rider (55 diamanten, kaart Magic/paars via winkelSoort, 2 legerplekken, 34 goud, 4 koper, 6 tarwe): leven 48, eerste klap op een nieuw doelwit 300% (eersteSlag, zoals de Assassin). Verborgen (3 tegels) alleen in het bos: op of naast een boom (veld schaduw, strijd.js inBosVak). Stal gekozen, niet de Mystic Lodge: alleen de stal heeft paardenplaatsen, paardenboer en tarwe.
- Niet gebouwd: onzichtbaar bij nacht (alleen de proloog kent een nacht, daar zijn geen Store-troepen); eerste klap specifiek vanuit de rug (het spel kent geen rug, het is de eerste klap op een nieuw doelwit); rood leert de nieuwe ruiters niet.
- Test: tests/ruiters220.mjs (17 controles). tests/soort204.mjs telt nu 24 troepen.

## 0.211.0 (11 december 2026): elke bot in Standard heeft eigen Store-spullen
- Wens Karel: buiten de campagne speel je tegen de betaalde dingen. Alleen Standard (tegen een bot); de campagne, Endless en online duel zijn ongewijzigd.
- Per tegenstander (data/tegenstanders.json, veld uitrusting): Store-troepen in zijn leger, Store-muren en poort, vallen (Spike Pit, Caltrops), onderdelen op muur, poort en toren (Hoarding, Drawbridge, Portcullis, Beacon), Cistern en Alarm Bell, wonderen en belegeringswagens.
- Moeilijkheid: Easy 40% van de lijst en gewone muren, Normal 70%, Hard alles (slagvelden.json bot.uitrusting).
- Techniek: strijd.zetRoodBouw met stijl, zetRoodOp, zetRoodVal; bouwplan van de bot in js/rood.js (vestStap); wonderen kosten de bot 40% en nooit meer dan zijn schatkist.
- Niet gedaan: Sally Port en Moat Digger door de bot, Mortar/Trebuchet/Ballista (losse bouwwerken), economische wonderen (die geven de bot niets).
- Test: tests/botwinkel211.mjs.

## 0.205.0 (11 december 2026): Store-tab Fortifications en de Moat Digger
- Wens Karel: nieuwe Store-tab met kasteelonderdelen, alleen verdediging. Ontwerp: knowledge/claude/store-fortifications-ontwerp.md (alle 9 onderdelen goedgekeurd).
- Ronde 1 gebouwd: Spike Pit (val, 1500), Caltrops Field (lijn tot 18 tegels, remt ruiters, 2000), Cistern (blust branden in straal 6, 2000), Alarm Bell (luidt bij vijand in zicht, rustende soldaten lopen naar de poort, 1500). Na kopen staan ze in het bouwmenu; in een potje kosten ze gewoon grondstoffen.
- Moat Digger (Siege Workshop, 3500, max 2 per leger): kies hem, tik Dig moat, tik begin en eind. Droge gracht remt vijanden; raakt de gracht water, dan loopt hij vol en kan niemand erdoor. Een gracht die je kasteel helemaal afsluit van rood wordt een dam (blijft droog), zodat een level winbaar blijft.
- Hoarding, Drawbridge, Iron Portcullis, Sally Port en Beacon Fire staan als Coming soon in de tab.
- Afwijkingen van het ontwerp: Caltrops als lijn in plaats van 3x3; Alarm Bell zonder boeren naar binnen (boeren worden niet aangevallen); water wacht tot een graaflijn klaar is.
- Code: vestingLagen in js/kaart.js, vestingStap/valStap/graverDenk/waterStap in js/strijd.js, tab in js/winkel.js, Dig moat in js/main.js. Test: tests/vesting205.mjs (20 goed).

## 0.204.0 (11 december 2026): troepen in de Store per soort gekleurd
- Wens Karel: in Store, tab Units, zie je in een oogopslag welk soort troep het is. Normal groen, Magic paars, Siege rood.
- De hele kaart (voor- en achterkant) krijgt die kleur, met een label Normal, Magic of Siege linksboven, zodat het niet alleen op kleur steunt. Gouden rand, naam, stats, slot en Owned-knop blijven zoals ze waren.
- Indeling (TROEP_SOORT in js/winkel.js): Siege = belegeringswagens en Mortar; Magic = alles uit de Mystic Lodge (ook Illusionist, Wardweaver, Spirit Caller); Normal = de rest, ook Drummer en Horse Archer.
- Test: tests/soort204.mjs. Kaartmaat blijft gelijk (winkelmaat187).

## 0.202.0 (11 december 2026): bouwmenu open = geen soldaten besturen
- Melding Karel: met soldaten gekozen en het bouwmenu open stuurde een tik op de kaart nog steeds je soldaten. Sinds 0.121.0 liet de hamer je keuze wel los, maar een tik op een soldaat koos hem daarna gewoon weer (ook in een groep zoals Resources of na Back), en een dubbeltik of kader ook.
- Nu: zolang het bouwmenu open staat (ook in een groep en tijdens het neerzetten) kiest een tik op een eigen soldaat niemand ("Close the build menu to command your soldiers."), een dubbeltik en het kader ook niet, en is iemand toch gekozen dan laat een tik op de kaart hem los in plaats van een bevel te geven. Een tik op een vijand toont alleen zijn leven. Hamer open zet ook het kader uit.
- Uitzondering: vraagt de proloog-les je een soldaat aan te tikken, dan gaat het bouwmenu dicht en kies je hem.
- Het legermenu (zwaard) houdt de keuze, zoals eerder afgesproken. Geldt in elk level en elke modus (ook online, want bevelen komen van dezelfde tik).
- Code: ui.bouwMenuOpen() (js/ui.js), tik/dubbeltik/kaderActief in js/main.js. Test: tests/bouwmenu202.mjs (16, op main 6 fout).

## 0.201.0 (11 december 2026, gebouwd als 0.192.0): Ottgers grote aanval in Mournkeep drie keer zo groot
- Wens Karel: de eerste keer dat Ottger zijn hele leger stuurt (waarna de hulp komt) mag dat leger ongeveer drie keer zo groot en sterk zijn.
- De aanval is nu 120 tot 240 man (was 40 tot 80): jouw soldaten x 4,2 + 60 (was x 1,4 + 20). Latere aanvallen en het hulpleger blijven gelijk.
- Het garnizoen heeft maar ongeveer 110 vrije mannen. De rest komt als verse Zwarte Garde uit de poort, aan jouw kant van de burcht (zwaardvechters, ridders, bijlridders, kruisbogen, hellebaardiers; hulp.aanval.aanvulling in data/campagne.json). Deze aanval mag boven de gewone grens van 130 aanvallers (stuurLeger, optie boven).
- Losse soldaten zijn niet sterker gemaakt: drie keer zoveel man is samen al drie keer zo sterk.
- Bij een heel grote aanval waren alle plekken naast je burcht bezet en bleven de laatsten bij de poort staan. Ze wachten nu tot 8 tegels van je burcht (breekDoor in js/strijd.js).
- Test: tests/hulp10.mjs (20 checks).



## 0.200.0 (11 december 2026, gebouwd als 0.197.0): informatiescherm per level op de campagnekaart
- Wens Karel: tik je op de levelkaart op een level, dan eerst een scherm met de beloning, de moeilijkheid, een stukje verhaal, de vijand en een plaatje van de plattegrond. Daaronder Back en Play.
- Links het portret van de heer met zijn naam en kasteel (kastelen.json). Midden de moeilijkheid (1 tot 5 zwaarden: Easy, Fair, Tough, Hard, Brutal), het verhaal (de intro uit campagne.json) en wat je ontgrendelt. Rechts de minikaart (zelfde tekening als bij Standard) en de Crowns en diamanten (schatkist.berekenBeloning, dus na winst het kleinere bedrag voor opnieuw winnen).
- Op slot (wens Karel): het scherm opent wel en toont alles behalve het verhaal ("Locked. Win level N first."); Play heet Locked en doet niets.
- Moeilijkheid: nieuw veld "moeite" per level in campagne.json, voorstel van Claude (proloog 1, level 1 1, 2-3 2, 4-6 3, 7-8 4, 9-10 5). Karel kan het daar aanpassen.
- Play: hetzelfde als vroeger een tik op het punt (Continue bij het level dat loopt, Play again bij een gewonnen level). Back of naast het paneel tikken: terug naar de kaart. Test: tests/levelinfo197.mjs (menu19 en campagne30 bijgewerkt).

## 0.194.0 (11 december 2026): installatiepagina voor vrienden (install.html)
- Wens Karel: een pagina waar vrienden op een knop tikken en Aldervale op hun beginscherm komt, zonder App Store of Play Store.
- Link: https://karelsmatrixx.github.io/burcht-en-banier/install.html (ook als QR-code, icons/install-qr.svg).
- Android (Chrome, Edge, Samsung): knop "Installeer Aldervale" opent de installeervraag van de telefoon. Komt die vraag niet, dan staan er drie stappen met de hand (drie puntjes, App installeren).
- iPhone: een knop kan daar niet, Apple staat dat niet toe. De pagina zegt dat eerlijk en toont vier stappen met plaatjes (deelknop of •••, Zet op beginscherm, Open als webapp, Voeg toe), met een pijl naar onderen.
- In de browser van WhatsApp, Instagram, Facebook e.d.: melding "open eerst in je echte browser", op Android met knop Open in Chrome; iPhone in Chrome/Firefox: open in Safari. Overal Kopieer de link en (waar het kan) Deel.
- Computer: scan de QR-code met je telefoon. Al geopend vanaf het beginscherm: "staat er al" met knop Speel.
- Nederlands, met knop English (ook ?lang=en). Alles in één bestand, geen verzoeken naar andere diensten.
- manifest.webmanifest kreeg "id": "./" (zelfde app als eerder geïnstalleerd). Test: tests/install194.mjs.

## 0.193.0 (11 december 2026): de taak rechtsboven vervaagt na een paar seconden
- Wens Karel: de taak rechtsboven (bijvoorbeeld "Break through the rings and defeat Duke Ottger" in level 10) hoeft niet de hele tijd in beeld te staan.
- Nu: bij een nieuwe taak staat hij 8 seconden in beeld en vervaagt dan. Een andere zin haalt hem terug (nieuwe fase, nieuwe les, golf begint of is voorbij); alleen andere cijfers (klok, aantallen) niet.
- Besluit Karel (11 dec): een melding met een lopende klok of teller blijft wel staan: level 5 (hut van Gesina, wachters van Brandt), level 7 (loodsen over), level 9 (golven van Rutger) en Endless. Vaste zinnen vervagen: proloog (lessen), level 7 "Now defeat Lambrecht", level 9 "Defeat Rutger", level 10 (Ottger). De andere levels hadden zo'n taak niet.
- De taak van nu staat ook in de rol (doelknop), onderaan als "Now: ...", met de actuele cijfers.
- Code: toonTaak in js/ui.js (TAAK_ZICHTBAAR), #taak.vervaagd en #doel-nu in css/stijl.css. Test: tests/taak191.mjs.

## 0.190.0 (10 december 2026): hoofdmenu Single player en Multiplayer
- De knoppen Battle en Modes heten nu Multiplayer en Single player (wens Karel). Volgorde: Campaign, Single player, Multiplayer (onderaan).
- Single player = offline tegen de bot (Standard, Endless). Multiplayer = online (Standard of Endless, dan Play a friend, Join a friend of Random player).
- Koppen, slotmeldingen en de deeltekst bij Share code volgen de nieuwe namen. "Single player" iets kleiner en smaller gezet zodat het binnen het plankje blijft.

## 0.189.0 (10 december 2026): echte trappen in Mournkeep (en het Valkennest)
- De trappen tussen de terrassen binnen de ringen van level 10 waren één tegel met lichte strepen op een steile wand, met een rotswand erboven: dat zag eruit als een plaat, niet als een trap.
- Nu loopt een trap over twee of drie tegels naar beneden (ongeveer 20 pixels hoogte per tegel), met losse treden, stootborden en een zijmuur van steen. Soldaten lopen geleidelijk omhoog. Een trap houdt altijd een tegel vrij voor de volgende ringmuur.
- Geldt ook voor level 9 (Valkennest), dat dezelfde terrassen gebruikt.
- Code: trapInfo in js/kaart.js (richting en hoogte boven/onder per tegel), tekenen in tekenTerras (js/tekenaar.js). Screenshots: tests/beeld_trappen186.mjs.

## 0.188.0 (10 december 2026): menu Battle (online), wachtruimte, kasteelaanval weg
- Menu: Campaign blijft. Modes is offline tegen de bot (Standard, Endless). Battle is online: eerst Standard (1 tegen 1) of Endless (samen tegen de golven), daarna Play a friend, Join a friend of Random player.
- Play a friend: je kiest een slagveld (of Random) en tikt Create room. Join a friend: code invullen. Random player: matchmaking, voor Standard en (nieuw) ook voor Endless samen, elk een eigen lobby. Het slagveld bij Random player volgt uit de kamercode, zodat beide telefoons hetzelfde kiezen.
- Wachtruimte: na Create room of Join zie je wie er is, met banier en naam (host links, gast rechts, een lege plek met een vraagteken). De host tikt op Start game zodra de ander er is; dan beginnen beide tegelijk. De gast ziet "Waiting for the host to start the battle". Matchmaking en Rematch beginnen meteen, zonder wachtruimte.
- De gast krijgt het slagveld van de host: heeft hij een ander, dan laadt hij zelf opnieuw met dat veld, nog voor het begin.
- Kasteelaanval weggehaald (besluit Karel): Your castle, Attack, Share your castle en kasteelcodes (js/battle.js, data/battle.json, tests/battle174.mjs).
- Deeltekst bij Share code: "Open Battle, then Standard (of Endless), then Join a friend".
- netwerk.js: wachtOpStart, begin(), anderEr(), opAnder (ook bij een gewijzigde groet), event 'begin'. modus.js bewaart wacht en rematch bij een online potje.
- Tests: tests/online183.mjs herschreven voor het nieuwe menu en de wachtruimte; menu149 en standard154 (Modes heeft nu 2 kaarten); zoeken187 via Battle en controle op hetzelfde slagveld.

## 0.188.0 deel 1 (10 december 2026, gebouwd als 0.186.0 op PR 15): Surrender, Rematch en doorspelen na wegvallen (online)
- Surrender: in een online duel heet Start over in het menu nu Surrender (twee keer tikken). Het gaat als bevel naar beide telefoons; de ander ziet "Your rival has surrendered", jij "You surrendered". Samen Endless online: geen Start over meer (dan lopen de telefoons uit de pas).
- Rematch: na een duel staan er Rematch en Leave. Tikken beide op Rematch, dan maakt de host een nieuwe kamer en gaan beide er meteen in, met dezelfde rollen. Je ziet het als de ander een rematch wil.
- Doorspelen na wegvallen: hoort een telefoon 15 seconden niets van de ander, dan rekent hij alleen verder. Het rijk van de ander loopt door (economie, soldaten verdedigen zich), alleen zonder nieuwe bevelen. Komt de ander terug (app opnieuw geopend, of telefoon wakker uit de slaap), dan krijgt hij het logboek van alle bevelen, rekent het hele potje in een paar tellen na ("Catching up") en speelt weer mee. Opnieuw openen brengt je meteen terug op het veld (geen beginscherm).
- netwerk.js: elke telefoon een eigen id in de groet; solo, pauze, inhaal (logboek in stukken), ingehaald, herlaad. main.js: inhalenTot speelt na zonder beeld en geluid.
- Tests: tests/duel_opgeven189.mjs (9/0), tests/duel_terug190.mjs (12/0: app dicht en weer open, en een slapende telefoon).
- Let op: zijn beide spelers tegelijk weg, dan rekent niemand. Dat kan alleen met een eigen spelserver.

## 0.187.0 (10 december 2026): alle Store-kaarten even groot
- Elke kaart in de Store is nu 196 breed en zo hoog als de rij (op een iPhone in landscape 306 px, hoogstens 330), in alle tabs: Heroes, Units, Wonders, Skins, Banners en Treasury. Voorheen groeiden kaarten mee met de tekst (Skins) of waren ze smaller (Banners, Treasury).
- De koopknop staat overal op dezelfde plek en is overal even breed. Bij kaarten die omdraaien loopt de lijst nu om de knop heen, zodat voor- en achterkant precies even groot zijn als de andere kaarten.
- Te lange uitleg wordt afgekapt met puntjes in plaats van half afgesneden; beelden op de voorkant van Heroes en Units iets lager zodat alle huidige teksten passen.
- Test: tests/winkelmaat187.mjs (maat per tab, voor en achter, geen tekst uit de kaart).

## 0.185.0 (10 december 2026): Store-troepen werken ook voor je tegenstander in een duel
- De krachten van de Store-troepen liepen alleen voor de host en de bots. Nu voor elk rijk apart (host, bondgenoot in samen Endless, duelgast): Houndmaster (honden), Illusionist (spiegelbeelden), Thorn Witch, Bridge Cart, Drummer, Pavise Bearer, Wardweaver, Venom Doll, Smoke Wagon, Field Forge, Sellsword (vertrekt) en Spirit Caller.
- Honden, spiegelbeelden en geesten komen in het leger van wie ze oproept, nooit bij de ander.
- Helden van de duelgast krijgen nu ook hun aura en herstel (heldBeurt liep alleen voor de host).
- Mortar: bouwen gaat nu via een bevel (online gelijk op beide telefoons) en kan ook door de duelgast; kosten van zijn eigen voorraad.
- Samen Endless: je bondgenoot heeft nu ook een eigen legerkleur en banier (plaatjes _bond, gemaakt van de blauwe). Kiezen jullie dezelfde kleur, dan wordt de bondgenoot groen (of goud als de host groen draagt). Controle in tests/online183.mjs.
- Test: tests/duel_troepen188.mjs (17/0): gespiegelde Store-troepen bij host en gast, beide telefoons gelijk, elke kracht werkt aan beide kanten.

## 0.184.0 (10 december 2026): online spelen, Find an opponent, duel en samen Endless
- Samengevoegd vanaf branch koninkrijken. De stappen hieronder (B tot en met G) stonden daar als 0.182.0; op main is dit 0.184.0.
- Online: Create a duel / Join a duel (vriendschappelijk 1 tegen 1 met een kamercode), Find an opponent (matchmaking), Create a room / Join a room (samen Endless). Server: Supabase Realtime.
- Vriendschappelijk duel: de kaarten heten nu Friendly duel en Join a friendly duel. De kamercode vul je in een eigen invoerscherm in de stijl van het spel in (grote gouden letters, Join en Cancel) in plaats van het systeemvenster. Ook voor Join a room.
- Bij het samenvoegen: Store-geschut (mortier) telt per kant mee; een Spirit Caller laat alleen gevallenen van zijn eigen kant opstaan.

## 0.182.0 stap G: eigen kleur, banier en meldingen per speler in een duel (10 december 2026, branch koninkrijken)
- Elke speler stuurt bij het binnenkomen zijn legerstijl mee (kleur en banier uit zijn eigen Store-keuze). Beide telefoons kleuren de host in zijn kleur en de gast in de zijne; kiezen ze dezelfde kleur, dan krijgt de gast rood. Ook de banieren op de burchten volgen de eigenaar.
- assets.js: herbouw(naam, velden) en basisKleur(naam); tekenaar.js: assetsVernieuwd() zodat soldaten en banieren opnieuw getekend worden.
- Meldingen per speler: elke melding in strijd.js zegt voor welk team hij is. Jouw ladder of trebuchet geeft jou een melding; de tegenstander krijgt een eigen waarschuwing ("The enemy is setting a ladder against your wall!"). Verwoeste gebouwen en het eindscherm worden vanuit je eigen kant gemeld.
- Duelteksten bij binnenkomen en wachten ("Your rival has arrived", "Waiting for your rival...") in plaats van de teksten van samen Endless.
- Tests: tests/duel_beleg186.mjs uitgebreid (meldingen per kant, stijl gelijk op beide telefoons).

## 0.182.0 stap F: matchmaking, Find an opponent (10 december 2026, branch koninkrijken)
- Nieuw js/zoeken.js: lobby per versie (kanaal LOBBY-<versie>), zoeken rond je niveau (aantal gewonnen levels), bereik groeit na 15 en 30 s. Afspraak in drie stappen (voorstel, akkoord, bevestig) zodat een gast altijd bij een host hoort die hem ook koos.
- Menu Online: Find an opponent opent een zoekscherm met Cancel. Gevonden: samen een duelkamer in. Komt de ander niet binnen 20 s, dan zoekt het spel vanzelf opnieuw.
- Tests: tests/zoeken187_unit.mjs (10/0, ook met 25% verloren berichten), tests/zoeken187.mjs (6/0 met testserver, en 6/0 tegen de echte Supabase).

## 0.182.0 stap E5: belegering door de gast in een duel (9 december 2026, branch koninkrijken)
- Ladder, klimmen (sluipmoordenaar), ram, trebuchet, ballista en bemannen werken nu ook voor de gast (team 1) tegen de muren van de host. Het team komt uit de gekozen soldaten; de knoppen geven mijnTeam mee (isRodeMuur, dichtsteRodeMuur, isRodeMuurZonderLadder, trebuchetPlekOk, ballistaPlekOk, trebuchetDoelen, trebuchetStand).
- Een mislukte trebuchet of ballista geeft de kosten terug aan de speler die bouwde (opTerug met team).
- Eerlijkheid: tests/duel_eerlijk185.mjs zet twee gelijke legers gespiegeld neer en draait de plekken om. De winnaar volgt de plek, niet host of gast: geen voordeel in de code.
- Tests: tests/duel_beleg186.mjs (7/0: ladder, op de muur, ram, trebuchet, beide telefoons gelijk). Regressie 25 tests groen.
- Nog niet: meldingen per kant (een melding over team 1 verschijnt nu soms als 'red' op beide telefoons), kleur en banier van de gast, matchmaking.

## 0.182.0 stap E: online duel, 1 tegen 1 met een echte tegenstander (9 december 2026, branch koninkrijken)
- Menu Online: Create a duel en Join a duel (kamercode van 5 tekens). De gast speelt de plek van rood: eigenaar 2 op team 1, zonder bot (geen rood.js, geen veldheer, geen golven). Beide begin je met een burcht zonder muren.
- leger.js en economie.js: team per rijk (`team`, standaard 0). strijd.js: `zetTegenspeler(leger)`, `roden()` = bots plus het leger van je tegenspeler, `isBot(e)` scheidt botgedrag van een echte speler op team 1. De koning van team 1 is in een duel de koning uit het leger van de gast; wie zijn koning verliest, verliest.
- Hersteld tijdens het bouwen: gevallen soldaten van de gast werden niet opgeruimd en vochten door (ruimOp).
- Gast: tikken op vijanden en op bouwwerken van de host werkt (vindVijand en isVanTegen per team). Eindscherm Victory of Defeat vanuit je eigen kant.
- Poorten: een poortbevel werkt alleen op je eigen poorten. In een duel is een open poort van de gast ook een doorgang voor de host, net als andersom.
- Verschillende soort kamer (duel tegen samen Endless): melding Different game.
- Tests: tests/duel184.mjs (10/0: beide telefoons gelijk, echte gevechten, een koning valt), tests/online183.mjs (13/0, ook het duelmenu). Regressie 35 tests groen.
- Nog niet: belegering door de gast (ladders, klimmen, trebuchet en ballista gaan nog uit van muren van rood), meldingen in het logboek per kant, kleur en banier van de gast, eerlijkheid bewijzen met een spiegeltest, matchmaking.

## 0.182.0: live 1v1 en samen Endless, stap B: de bevelenlaag (9 december 2026)
- Nieuw `js/bevelen.js`: alles wat een speler aan het potje verandert loopt via `bevelen.voer({ soort, eigenaar, ... })`. Een bevel is plat JSON (eenheden als nummer, niet als keuze) en komt met de stap in een logboek. Zonder net voert voer() meteen uit en geeft de uitkomst terug: voor de speler verandert niets. `plan(bevel, stap)` en `voorStap()` (begin van elke rekenstap in main.js) zijn er voor naspelen en straks het net. `vingerafdruk()` voor de desync-controle.
- Soorten: bouw, sloop, opleiden, stuur (met formatie), houd, valAan, valBouwAan, ladder, klim, beman, ballista, trebuchet, ontkoppel, held, poort, belasting, verkoop, reserve, havenBestel, havenHerhaal. Handlers in main.js, met `rijkVan(eigenaar)`: eigenaar 3 = de bondgenoot. Een bevel stuurt alleen soldaten van zijn eigen rijk.
- eenheden.js: elke eenheid een vast nummer (`nr`), `metNr(nr)`. leger.stuur(x, y, opMuur, wie, formatie): wie en formatie kunnen worden meegegeven.
- Lockstepfout hersteld: `js/slachting.js` (vijanden doden je boeren) gebruikte de echte klok en Math.random; nu speltijd en een vaste toevalsreeks.
- spellus.js: `globalThis.alleenTestStappen` laat alleen de test rekenen (anders glipt er soms een stap van de echte lus tussen en lopen twee testpagina's een stap uit elkaar).
- Niet via bevelen (bewust): kiezen van soldaten en camera (lokaal), Start over en het laden van een bewaarde stand, de lessen in de campagne, Battle-bouwmodus en wonderen kiezen (komen niet online).
- tests/endless161.mjs: voor golf 11 eerst een rekenstap (opruimen); de controle "Attack! Wave 11" hing af van toevallige timing van de echte spellus.
- Test: tests/bevelen178.mjs: pagina A speelt Standard en samen Endless met bevelen voor beide rijken, pagina B speelt alleen het logboek na. Elk tussenpunt gelijk (3 rondes, 39/0).
- 0.182.0 (stap C, netwerk): nieuw `js/netwerk.js`. `maakKanaal` = een kamer op Supabase Realtime Broadcast zonder bibliotheek (Phoenix-protocol over WebSocket, kamer `aldervale-<CODE>`, opnieuw verbinden met groeiende wachttijd). `maakOnline` = lockstep: een stap mag pas als van beide spelers het beurtbericht (hun bevelen voor die stap) er is; een bevel van jou gaat in het beurtbericht van nu + 3 stappen (0,3 s); ontbreekt er een, dan wacht het spel en vragen we het opnieuw; om de 100 stappen (10 s) vergelijken beide telefoons een vingerafdruk en melden een desync. Handdruk met 'hallo'. Roomcode van 5 tekens (`maakKamerCode`, zonder I, O, 0, 1).
- bevelen.js: `zetOnline(sessie, voorlopig)`: voer() zet het bevel dan in het beurtbericht en geeft een voorlopig antwoord uit de controles van het spel; `voorStap()` geeft false als de stap moet wachten. main.js: `window.spel.zetOnline(sessie)`; online staat het spel niet stil voor een menu; `bevelen.naStap()` staat nu aan het einde van de stap (telt en deelt de vingerafdruk).
- 0.182.0 (stap D, gedeelde basis): menu Modes, Online met Create a room (code van 5 tekens, paneel met Share code en Leave) en Join a room (code invullen); Duel en Find an opponent staan als Coming soon op slot. Simulatie en weergave zijn gescheiden: `economieS/bouwerS/legerS` (eigenaar 1, host) en `bond` (eigenaar 3) zijn op beide telefoons gelijk; de weergave wijst via `kijk()` naar het rijk dat jouw telefoon bestuurt (gast = eigenaar 3). Een online potje wordt nooit bewaard en raakt je bewaarde Endless niet. Versiecontrole bij de handdruk, melding bij 'Out of sync'.
- Tests stap D: tests/netwerk182_unit.mjs (12/0, zonder browser), tests/online182.mjs (21/0, host en gast via testserver), tests/online183.mjs (menu, 12/0). menu149 en standard154 verwachten nu 3 kaarten in Modes; lockstep171 zet alleenTestStappen.
- Nog NIET gedaan: de echte Supabase is vanuit de testomgeving niet bereikbaar (alleen met een testserver geprobeerd); 1v1 (stap E: echte speler vervangt de bot), matchmaking (stap F), opnieuw verbinden binnen 60 s, eigen uitslagschermen, kleuren van eigenaar 3.
- Niet getest tegen de echte Supabase: de testomgeving mag die host niet bereiken. Getest tegen `tests/hulp_relay.mjs`, die het Phoenix-protocol nabootst. Het protocol (join-bericht, `broadcast`-berichten, heartbeat) is uit mijn kennis geschreven en moet bij de eerste echte test worden gecontroleerd.
- Test: tests/online182.mjs (16): host en gast spelen samen Endless via de relay (snel; trage server met 10% verlies; opzettelijke desync). Eindstand gelijk, bevelen van beide rijken in dezelfde volgorde, desync gemeld op stap 139.

## 0.183.0 (10 december 2026): plaatjes op de wonderkaarten in de Store
- De zes wonderkaarten (Hearth Hall, Timber Cathedral, Mason's Colossus, Golden Granary, Merchant's Exchange, Muster Hall) tonen op de voorkant het Gemini-plaatje van Karel (beelden/winkel/wonder_<sleutel>.webp, 576x768). De achterkant blijft het gebouw uit het spel met de stats. Plaatje iets hoger gezet (176 px) en uitgelijnd zodat de torens niet worden afgesneden. In de offline cache opgenomen.
- Test: winkel150, winkel156, winkel162, troepen182, test_stap15 en test_stap17 groen.
## 0.182.0 (9 december 2026): twintig Store-troepen in vier rondes, Store verbouwd, Crowns voor diamanten
- Twintig nieuwe eenheden in de Store (tab Units), zijwaarts en met een maximum per leger: klassiek 4, mystiek 2, belegering 2. Ontwerp: knowledge/claude/store-troepen-voorstel.md (akkoord Karel 9 december). Gekocht = open in elk level en elke modus. Rood gebruikt ze (nog) niet. De Inventory toont ze als "In the Store" tot je ze hebt.
- Ronde 1 (kazerne):
  - Pavise Bearer (2.000 Crowns): eigen soldaten binnen 2 tegels krijgen de helft van een pijl. Stapelt niet met een eigen schild.
  - Longbowman (2.000 Crowns): bereik 9, trager schot.
  - Drummer (2.500 Crowns): vecht niet, eigen soldaten binnen 4 tegels lopen 25% sneller. Twee trommen stapelen niet.
  - Sellsword (2.500 Crowns): kost alleen goud (18), geen boer, veel schade, weinig leven, vertrekt na 3 minuten.
  - Slinger (1.500 Crowns): betaalt met steen (4 goud, 4 steen), bereik 5, dubbele schade aan poorten en houten gebouwen.
- Ronde 2:
  - Horse Archer (45 diamanten, stal): schiet te paard en wijkt uit als een vijand van dichtbij komt.
  - Javelineer (2.500 Crowns): drie speren van afstand, daarna vecht hij met de speer van dichtbij.
  - Houndmaster (3.000 Crowns): komt met twee War Hounds (sterk tegen schutters); een gevallen hond komt na 45 s terug zolang de meester leeft.
  - Frost Maiden (30 diamanten, mystiek): ijsschicht, doel en wie ernaast staat lopen 4 s 40% trager.
  - Duelist (2.500 Crowns): ontwijkt 40% van de klappen van dichtbij. Vervangt de Wall Stormer zolang Karel daar niet anders over beslist.
- Ronde 3 (mystiek):
  - Venom Doll (35 diamanten): steek vergiftigt (3 per seconde, 6 s); zo klein dat de helft van de pijlen mist.
  - Illusionist (40 diamanten): elke 20 s twee spiegelbeelden van een soldaat in de buurt (30 leven, 12 s, doen geen schade).
  - Thorn Witch (40 diamanten): schiet, en zet elke 25 s een doornhaag van 3 tegels voor de dichtstbijzijnde vijand (bijna stilstaan, schrammen). De haag blokkeert de weg niet echt.
  - Wardweaver (35 diamanten): elke 8 s een schild van 40 op de zwaarst gewonde soldaat binnen 5 tegels.
  - Spirit Caller (50 diamanten): een gevallen soldaat binnen 5 tegels staat 15 s op als geest, op halve kracht (hoogstens één per 6 s).
- Ronde 4 (belegering):
  - Mortar (40 diamanten): de Siege Engineer bouwt hem alleen, op de grond (knop Mortar in het Build-menu, pas na aankoop). Gooit over muren op soldaten (bereik 12, niet dichter dan 3), raakt iedereen binnen 1,5 tegel. Schiet alleen met zijn ingenieur erbij. Hoogstens 2.
  - Bridge Cart (3.000 Crowns): staat hij stil aan het water, dan legt hij een houten brug van hoogstens 3 tegels en is hij op. Bruggen blijven na herladen. Breder water vraagt een tweede kar.
  - Smoke Wagon (35 diamanten): elke 25 s een rookwolk (4 tegels breed, 10 s) op de dichtstbijzijnde vijandelijke schutters; daarin zien en schieten ze maar 2 tegels ver.
  - Bolt Wagon (4.000 Crowns): rijdende kar, waaier van 4 schichten op het doel en wie ernaast staat, bereik 8.
  - Field Forge (3.000 Crowns): herstelt eigen belegeringstuig binnen 3 tegels, 2% per seconde.
- Store verbouwd: kaarten (Heroes, Units, Wonders) draaien om bij een tik, achterkant met het figuur of gebouw uit het spel en de stats. King, Army en Castle samen in de tab Skins. Banieronderdelen te koop in de tab Banners. Wonderkaarten krijgen Gemini-plaatjes van Karel (prompts: knowledge/claude/wonderkaarten-gemini-prompts.md); tot die er zijn toont de voorkant het gebouw.
- Crowns voor diamanten: 1 diamant = 25 Crowns. Pakketten in de Treasury (10 = 250, 40 = 1.100, 100 = 3.000). Heb je te weinig Crowns, dan vraagt de knop of de rest van je diamanten mag. Nooit andersom.
- Alle prijzen, getallen en Engelse teksten zijn voorstellen van Claude, na te lezen. Niets is gespeeld op balans.
- Test: troepen182 (31). Aangepast: winkel150, winkel156, koning164, leger167, burcht168.
## 0.181.0 (9 december 2026): beloningen buiten de campagne pas na winst
- In Standard, Endless en Battle kun je een eenheid of gebouw uit een levelbeloning pas gebruiken als je dat level in de campagne hebt gewonnen. Voorheen was buiten de campagne alles open, behalve het gilde, de vier wonderen van Otger en Wessel Young. Daardoor waren de Beul, de Ravenmagiër en Aleid (level 10) al te koop zonder level 10 te winnen.
- Dit geldt nu voor elke beloning: de helden van level 8 en 10, de stal en ruiters, de haven, kruisboog, ram enzovoort. Wat in geen beloning staat (ridder, boogschutter, kazerne) heb je altijd. Zelfde regel als de Inventory in het profiel.
- Uitzondering: de Hall of Heroes gaat ook open als je een held in de Store hebt gekocht, anders kun je die held niet oproepen.
- De campagne zelf en het oude vrij spel zonder slagveld zijn niet veranderd.
- Test: beloning181 (13).
## 0.180.0 (9 december 2026): gebouwen rond je burcht slopen
- Met Demolish sloop je nu ook de gebouwtjes die bij het begin van een level al rond je burcht staan: huizen, hutten, tenten, hooibergen, putten, vaten (en in de proloog vlaggen). Voorheen kon alleen wat je zelf bouwde weg, omdat dit decor geen eigenaar had.
- Alleen binnen je bouwgebied en dichter bij jouw burcht dan bij die van rood. Je burcht, je banier, bomen, rotsen, erts en de hut van Gesina blijven staan. Opruimen geeft niets terug.
- Wat je zo sloopt blijft weg na herladen; bij Start over komt het terug. Teksten in de bouwbalk en in de bouwles aangepast.
- Test: sloopdecor180 (18).
## 0.179.0 (9 december 2026): level 10 herzien, Otger doden, grote aanval met alle helden
- Doel: Otger doden. Valt hij, dan legt de Zwarte Garde de wapens neer en komt Wessel uit de Raven Tower (slotkaartjes met camera). Het verhaal over de achterpoort is weg en die poort is dicht (drie poorten).
- Wessel zit nu zichtbaar achter tralies in een hogere Raven Tower.
- Beginvoorraad 2x: 80 hout, 20 planken, 40 steen, 40 voedsel, 40 goud.
- Golven: de afteller klopte niet omdat het tegenstanderslimiet door het garnizoen al vol zat; golven komen nu buiten de buitenste ring. Eerste golf 7 man, alleen basistypen, daarna groeiend. Rood bouwt niet meer over de brug bij de gracht.
- Grote aanval van Otger (40 tot 80 man): camera naar de poort, klikdialoog, dan komen Rutger, Mechteld en Aleid tegelijk met 56 man gastleger uit het westen, camera mee, dialoog per held. De wereld staat stil terwijl een kaart open staat.
- Verdediging van Mournkeep ongeveer 220 man (was meer), muur 200%, legerMax 100. Alle getallen zijn schattingen, niet gespeeld.
- Test: level10_76 (14), hulp10 (19), aanval178 (12), rivier177 (8).
## 0.177.0: samen Endless, stap A3: een tweede rijk op de kaart (6 december 2026)
- Nog niet te kiezen in het menu (alleen modus { endless, samen } in tests); wie het tweede rijk bestuurt, komt met de bevelen over het net.
- Kaartvlag bondgenoot: de plek van rood wordt de burcht van je bondgenoot (eigenaar 3) met zijn dorp, zonder muren.
- Tweede economie, bouwer en leger (eigenaar 3, startNr 1) met eigen voorraad en eigen koning; ze rekenen mee in de spellus. Zijn leger vecht aan jouw kant.
- Verloren pas als beide koningen zijn gevallen.
- Samen Endless heeft een eigen opslagplek (burcht-banier.samen); het tweede rijk wordt nog niet bewaard.
- Nog niet: eigen kleur en banier voor de bondgenoot (nu blauw zoals jij).
- Test: samen177 (7).

## 0.176.0: live 1v1 en samen Endless, stap A1 en A2: meer koninkrijken in de spelkern (6 december 2026)
- Voorbereiding (plan: claude/plan-live-1v1-coop.md). Voor de speler verandert er niets.
- economie, leger en bouwer hebben een eigenaar (standaard 1 = jij); een tweede koninkrijk kan een eigen exemplaar krijgen.
- strijd kent bondgenoten: strijd.zetBondgenoot(leger). Hun soldaten (eigenaar 3) vechten mee, worden aangevallen en sneuvelen in hun eigen leger. Zonder bondgenoot werkt alles als voorheen.
- Wegvinden: muren en poorten van eigenaar 3 zijn ook van team 0 (je loopt door de poort van je bondgenoot).
- Test: bondgenoot176 (5). Regressie groen; endless161 heeft de bekende wisselende controle bovenin, veldheer38 de bekende fout.

## 0.175.0: Hugo's tunnel met begin en eind (6 december 2026)
- Hugo's ability Tunnel: druk op de knop, tik het begin aan en daarna het eind, hoogstens 15 vakjes verder. Nog eens op de knop: stoppen.
- De tunnel loopt recht onder alles door (muren, gebouwen, water) en is 1:30 open, alleen voor jouw soldaten. Hugo hoeft niet meer naast een muur te staan en graaft niet meer 15 seconden.
- Wie onder een muur of gebouw door loopt, is onder de grond: niet te zien en niet te raken. Gaat de tunnel dicht, dan komt wie er nog in zit aan het eind boven.
- Test: tunnel175 (9), winkelhelden159 bijgewerkt.

## 0.174.1 (was 0.173.1): minder canvasgeheugen tegen zwarte blokken (6 december 2026)
- Heren en helden worden pas getekend als het spel ze nodig heeft.
- Hoogstens 56 scherpe grondstukken bewaren (was 90); er blijven er altijd genoeg voor wat in beeld is.
- Geeft Safari geen tekenvlak meer, dan ruimt het landschap oude stukken op in plaats van halverwege het beeld te stoppen.
- Meting (Chrome, nagebootst): start Endless 118 naar 72 MB, zwaar scenario 190 naar 158 MB. Niet op een iPhone getest.
- Test: tests/geheugen173.mjs.
## 0.174.0: Battle, asynchroon (6 december 2026)
- Battle is open (na level 3). Drie kaarten: Your castle, Attack en Share your castle. Besluit Karel: eerst asynchroon, echte 1-tegen-1 later.
- Your castle: een slagveld zonder vijand met een oorlogskas (600 hout, 900 steen, 1500 goud, 300 voedsel). Bouw muren, torens, poorten, gebouwen en een leger en tik Save castle. Opgeslagen wordt alles van jou binnen 14 tegels van je burcht (max 260 stukken) en je soldaten daar (max 60, geen helden of belegering) als garnizoen.
- Attack: kies een kasteel (je eigen om te oefenen, of dat van een ander) en neem het in binnen 15 minuten. Rood is het bouwplan gespiegeld, met het garnizoen, een koning met 4 lijfwachten en de banier van de verdediger. Rood bouwt en valt niet aan. Winst: 150 Crowns, de eerste keer per kasteel ook 3 diamanten; je eigen kasteel geeft niets.
- Share your castle: een deelcode (AV1-..., ongeveer 1000 tekens) via delen of het klembord, bijvoorbeeld voor WhatsApp. Enter a code in Attack voegt het kasteel toe. Codes van anderen worden altijd gecontroleerd (alleen toegestane gebouwen, soldaten en afstanden).
- Techniek: js/battle.js (nieuw), data/battle.json, kaart.js vrij bouwplan (ontwerp.vrij, eigenaar 2), strijd.js regels ontwerpGarnizoen en geenVrede, eigen opslag per Battle-modus.
- Nog niet: server en willekeurige tegenstanders; je weet niet wie jouw kasteel aanviel. Boogschutters van het garnizoen staan naast de muur, niet erop. Alle getallen zijn schattingen van Claude.
- Test: battle174 (18).

## 0.173.0: zoveel helden als je wilt (6 december 2026)
- De regel een held per spel is weg. In de Hall of Heroes koop je elke held die je kunt betalen, iedere held een keer.
- Sneuvelt een held, dan komt hij na 3 minuten terug; elke held heeft zijn eigen klok.
- Zijn er meer helden gekozen, dan hoort de abilityknop bij de eerste die klaar is (met zijn naam erop) en schuift hij na een tik door.
- Ook de rode tegenstanders in Standard nemen meer helden mee: Easy 1, Normal 2, Hard 3. Ze rijden samen uit: de eerste keer een, daarna steeds een meer, met 4 minuten rust ertussen.
- Brandts oogst en de gasthelden van level 10 werken met meer helden. Oude potjes met een held laden gewoon.
- Test: tests/helden173.mjs.

## 0.172.0: online Battle, stap 1: de spelkern rekent herhaalbaar (5 december 2026)
- Voorbereiding voor online spelen (lockstep: beide telefoons rekenen zelf, alleen de bevelen gaan over het net). Voor de speler verandert er niets.
- Proef tests/lockstep171.mjs: hetzelfde potje Standard in twee losse pagina's, 20 minuten met gevechten, geeft na elke 100 seconden exact dezelfde toestand. De spelstap gebruikt geen Math.random.
- Hersteld: het Architectengilde ververste zijn wonderlijst op de echte klok; nu op de spelklok (anders lopen een trage en een snelle telefoon uit elkaar).
- Math.hypot (157 keer in strijd, veldheer, leger, rood, eenheden, economie, gilde, endless, roodgroei) vervangen door sqrt: die is in elke browser exact gelijk, hypot niet per se (iPhone tegen Android).
- Testhaak window.spel.stapVoorTest(n).
- Nog niet getest tussen echte toestellen. Bekende fouten veldheer38 (1) en golven109 (2) bestonden al.
## 0.171.1: Bartholts eerste raad alleen in level 1 t/m 3, level 10 zonder achterpoortverhaal (5 december 2026)
- "Build these first, Sire..." van Bartholt komt nu alleen nog als eerste bericht in level 1, 2 en 3 (campagne.json eersteBericht.totLevel: 3; js/verhaal.js). Vanaf level 4 niet meer.
- Het verhaal van de achterpoort die Reinout opende is weggehaald: de slotzinnen van level 9, de intro en het verhaal van level 10, Reinouts openingskaartje bij het bevrijden, de verwijzing in Bartholts bericht en Ottgers bubbel "The outer ring... Reinout". De open ring op de kaart (3 tegels zonder muur) is nog wel aanwezig: alleen de tekst is verwijderd.
- Aangepaste Engelse teksten zijn na te lezen. Test tests/eerste3_171.mjs.
## 0.171.0: achtergronden in de menu's (5 december 2026)
- Campaign, Modes, Store en Profile hebben het laatste shot van de introfilm als achtergrond (beelden/menu/slotshot.webp).
- Standard en Endless hebben hun eigen schilderij achter de kaarten.
- Het oude schilderij beelden/startscherm.webp wordt niet meer gebruikt (staat nog in de repo).

## 0.170.1: kasteelstenen in de Inventory (5 december 2026)
- De Inventory toont nu ook de stenen voor je kasteel uit de Store (tab Castle), met welke je gebruikt ("built").
- Test: profiel168 (18).

## 0.170.0: steen voor je kasteel in de Store (5 december 2026)
- Store, tab Castle: steen voor je muren, torens, poort en burcht. Voor Crowns: Snowstone en Sandstone 1500, Grey Granite 2000, Black Basalt 2500.
- Zes legendarische stenen voor diamanten: Elderwood Keep 200, Frost Palace 250, Amethyst Spire 250, Obsidian Forge 300, Golden Citadel 300, Celestial Keep 350.
- Rood houdt altijd zijn eigen steen. Geldt vanaf het volgende potje, alleen op je eigen scherm.
## 0.169.0: jouw banier op je burcht (5 december 2026)
- De banier uit je profiel hangt nu boven op je burcht in het spel, aan een paal op de toren, in plaats van het blauwe vlaggetje. Geldt voor campagne, Standard en Endless.
- Pas je de banier aan, dan zie je hem vanaf je volgende potje (of na herladen).
- Effecten (wapperen, gloed, sterren) zijn alleen in het menu te zien, niet op de burcht.
- De vlaggetjes op muren en torens blijven in je legerkleur. Online ziet de tegenstander je banier nog niet.
- Test: banier169 (2), met schermafdruk.

## 0.168.0: profiel, banierontwerper en Inventory (5 december 2026)
- Beginscherm: knop met je banier en naam (rechtsboven, naast de munten) en een knop Inventory onder de Store.
- Profiel (js/profiel.js): naam (max 18 tekens), je banier groot, voortgang in The Search for Wessel, overwinningen in Standard, beste golf in Endless, aantal helden. Alleen op deze telefoon; een account met e-mail komt met online Battle.
- Banierontwerper: vorm, patroon, kleur, tweede kleur, teken, tekenkleur, rand en effect. Basis gratis. Te koop met Crowns: vormen Swallowtail 100 en Tongues 200, patronen Chevron en Saltire 150, Waves 250, kleuren Purple, Sea Teal, Copper en Sky 200, tekens Oak 200, Eagle 300, Lion 300, rand Notched Gold 150. Met diamanten: patroon Checky 20, effecten Living Banner 40 (wappert), Golden Glow 60, Starlight 80. Kopen met twee tikken, zelfde schatkist als de Store (sleutel banier:<deel>:<id>). Geen rood: rood blijft de vijand.
- Store, tab Banners: geen "Coming soon" meer maar je banier met de knop Design banner.
- Inventory: soldaten, helden, kasteel, gebouwen, wonderen, legerkleuren, uitrusting van de koning en banieronderdelen. Wat je hebt staat in kleur; wat je mist grijs, met waar je het krijgt (welk level of de Store). Soldaten en gebouwen met hun figuur uit het spel, helden met hun portret.
- Nog niet: de banier verschijnt nog niet in het spel zelf (vlaggen bij je burcht) en nog niet online. Alle prijzen en namen zijn voorstellen van Claude.
- Test: profiel168 (18).

## 0.167.0: legers in de Store (5 december 2026)
- Store, tab Army: kleuren voor je hele leger (soldaten, werkers, koning, helden, machines). Acht basiskleuren voor Crowns (Royal Blue gratis, tot 5000), geen rood of oranje.
- Zes legendarische legers voor diamanten: Thornwood 200, Frostborn 250, Spectral Host 250, Soulfire 300, Sunforged 300, Starforged 350. Patroon op de stof, gloed en deeltjes (js/legereffect.js).
- Geldt vanaf het volgende potje, alleen op je eigen scherm.

## 0.165.0: helden van rood gebruiken aura en ability (5 december 2026)
- In Standard werken de aura en de ability van de helden van rood nu echt. Aura's gelden voor zijn eigen mannen (Odila heelt, Dirk versnelt ruiters, Morwen vertraagt jouw soldaten, Aleid beschermt, Mechteld vergroot bereik). Een fout is hersteld: die aura's pakten eerder altijd jouw leger.
- De bot zet de ability in zodra er genoeg vijanden dichtbij zijn (1, bij schildmuur, heiligdom en maansluier 3, bij berserker 2). Lysbet (vermomming) en Hugo (tunnel) blijven voor de bot uit, want die vragen sturing.
- Dit geldt voor alle helden van rood in Standard, dus ook Beul, Ravenmagier, Brandt en Lambrecht: zij worden sterker dan voorheen. De campagne verandert niet (regel roodHelden alleen in Standard).
- Niet gespeeld: de balans is een schatting. Test rood163 (5 checks).

## 0.162.0: winkelhelden en Wessel Young als tegenstander (5 december 2026)
- Standard heeft nu 14 tegenstanders: Odila, Dirk, Morwen, Hugo, Lysbet en Amara (de winkelhelden) en Wessel Young. Elk met eigen bouwstijl, plan en leger (data/tegenstanders.json) en hun portret.
- Slot: een winkelheld gaat open als je hem in de Store hebt gekocht (nieuw veld `winkel`). Wessel Young gaat open na level 10. Dichte helden zeggen waarom.
- Let op: bij rood werken de ability en de aura van deze helden nog niet. Ze rijden mee met een aanval als gewone, sterke soldaat. Wessel Young heeft geen held, want hij is onkwetsbaar en doet geen schade.
- Het laadscherm gebruikt voor deze zeven nog het gewone beeld (level 10). Eigen Gemini beelden volgen.
- Alle getallen (tempo, sterkte, legers) zijn schattingen van Claude en niet gespeeld.
- Tests: tegen162 (nieuw, 8), tegen158 aangepast (77).

## 0.161.1: beloning in Endless (5 december 2026)
- Elke verslagen golf levert 10 goud voor de Store op (schatkist.js). Haalt je record een veelvoud van 10 golven, dan krijg je ook 1 diamant. Het staat in de melding en op het eindscherm. Getallen in data/endless.json (beloning), volgens plan-winkel-goud-diamanten.md.
- Let op: dit goud kun je verdienen door steeds opnieuw te beginnen. Dat is zo bedoeld in het plan, maar kijk of het te makkelijk gaat.

## 0.161.0: Modes > Endless (4 december 2026)
- Endless is open in Modes (na level 3, net als Standard). Je kiest een slagveld, met dezelfde slotregel als Standard: de eigen velden één voor één, de campagnekaarten na winst van dat level. Geen held, geen moeilijkheid; onder elk slagveld staat je beste golf. Startknop "Start endless", Continue als er een potje loopt. Wacht je 10 seconden op een willekeurig verhaalbeeld, zonder lint en tekst.
- Geen kasteel, werken of koning van rood (kaartrecept zonderRood, strijd.zonderRood). Vanaf de rand van de kaart komen golven (js/endless.js): tot vier plekken langs de rand, ver van jou, over land met je burcht verbonden. Golf 1 komt na 180 s, daarna elke 75 s nadat de vorige golf verslagen is. Golf n heeft 5 + 2 per golf mannen (hoogstens 70), elke tiende golf is zwaar (anderhalf keer zoveel). Nieuwe soorten komen erbij (boogschutters vanaf golf 3, bijlridders 5, kruisbogen 8, sluipmoordenaars 11, vlammenwevers 15) plus rammen, ladders en katapulten; vanaf golf 5 komen ze van meer kanten tegelijk (om de 4 golven een kant erbij).
- Valt je koning, dan is het voorbij: "Your king has fallen", hoeveel golven je versloeg en je record op dit slagveld. Start over begint opnieuw, het record blijft (burcht-banier.endlessRecord, per slagveld). Herladen telt verder (burcht-banier.endless en burcht-banier.endless.stand), los van het Standard-spel.
- Alle getallen staan in data/endless.json en zijn schattingen van Claude; echt spelen moet ze afstellen. Zonder verdediging verliest een speler golf 1 binnen 40 seconden na aankomst (gemeten in de test).
- Nog niet: beloning in goud en diamanten voor de Store, eigen eindscherm met dit-slagveld-record-viering, een beeld per slagveld voor het laadscherm.
- Test tests/endless161.mjs (23).

## 0.160.4: nieuwe achtergrond beginscherm en langer lint op de levelkaart (4 december 2026)
- Het beginscherm (en het wachtscherm bij het opstarten) gebruikt nu Karels nieuwe schilderij van het belegerde kasteel: beelden/titel/achtergrond.webp (1024 x 434). De oude achtergrond startscherm.webp staat er nog voor andere schermen.
- Het schilderij heeft zijn eigen vlaggen, dus de losse wapperende vlaggen worden niet meer getekend (js/vlaggen.js UIT). De vlaggenplaatjes blijven in de map staan.
- Het blauwe lint boven de levelkaart is langer (440 px, nieuw plaatje beelden/hud/lint_blauw_lang.webp), zodat de tekst The Search for Wessel er ruim op past. Alleen de levelkaart; het lint op andere schermen is hetzelfde gebleven.
- Let op: het nieuwe schilderij is 1024 breed (het oude 2576), dus op een telefoonscherm iets zachter. Een grotere versie van Gemini kan later zonder codewijziging.

## 0.160.1: testgeschenk goud en diamanten (4 december 2026)
- Eenmalig 10.000 Store-goud en 10.000 diamanten erbij bij het openen van het spel (js/schatkist.js, sleutel burcht-banier.geschenk.0.160). Een keer per opslag: Safari en de app op het beginscherm krijgen het elk een keer. Iedereen die het spel opent krijgt het. Mag later weer weg.
## 0.160.3: samengevoegd met winkelhelden en 0.160.2 (4 december 2026)
- Laadscherm per held (0.159.1) en eigen beelden voor The Executioner en The Raven Mage (0.159.2) staan nu samen met de winkelhelden Amara, Lysbet en Hugo op main.

## 0.159.2: eigen laadbeeld voor The Executioner en The Raven Mage (4 december 2026)
- Karel maakte de twee beelden met Gemini: beelden/tegenstanders/beul.webp en ravenmagier.webp (1024 x 434). Ze staan in sw.js KERN, dus ze werken ook offline.
- Tegen de Executioner of de Raven Mage toont het laadscherm van Standard nu hun eigen beeld, zonder lint en tekst. Het beeld van level 10 blijft alleen nog als reserve staan.

## 0.158.1: Wessel Young kan niet dood en doet geen schade (4 december 2026)
- Wessel Young is onkwetsbaar: geen klap, pijl of ander geweld haalt nog leven van hem af, dus hij sneuvelt nooit en hoeft niet terug te komen na 3 minuten. Hij doet zelf ook geen schade meer, niet aan soldaten en niet aan bouwwerken (schade 0, vlaggen onkwetsbaar en geenSchade in data/economie.json).
- Tekst in de kazerne bij de held aangepast: "A little boy who cannot be killed and cannot hurt anyone", en bij Life staat nu "Cannot die".
- Zijn aura (50 procent minder schade binnen 6 tegels) en Plea for Peace blijven gelijk. Engelse teksten na te lezen.
- Test tests/wessel10.mjs uitgebreid (12).

## 0.156.2: Wessel Young als held (4 december 2026)
- Level 10 geeft nu ook Wessel Young als held in de Hall of Heroes (beloning "wesseljong" in data/campagne.json). In vrij spel en Standard is hij pas open na winst van level 10, net als het gilde en Otgers vier wonderen.
- Wessel Young is een klein jongetje (zelfde figuur als in het verhaal), 800 goud, 160 leven, bijna geen schade. Passief (altijd aan): vijanden binnen 6 tegels van hem doen 50 procent minder schade (aura vijandMinder). Ability Plea for Peace (knop, elke 90 s): vijandelijke soldaten binnen 8 tegels houden 10 seconden op met vechten; ze blijven staan (zoals bij Brandts Snare, maar groter en langer).
- Oudere Wessel komt later; daarom heet deze Wessel Young (sleutel wesseljong, SOORT WESSELJONG 53).
- Alle getallen (prijs, leven, bereik 6 en 8, wachttijd 90 s) en Engelse teksten zijn schattingen van Claude en na te lezen.
- tests/wessel10.mjs (10), screenshots tests/beeld_wessel.mjs.

## 0.156.1: wonderen in de Store (4 december 2026)
- Level 10 geeft nu het Architectengilde en alleen de vier wonderen die Otger zelf gebruikt: Falcon Spire, Banner of Valor, Bulwark Obelisk en Sanctuary of Mercy (beloning in data/campagne.json). Karel noemde drie; Otger heeft er vier, dus dat zijn er vier.
- De andere zes koop je in de Store, in een nieuw tabblad Wonders, met Store-goud: Hearth Hall 1000, Timber Cathedral 1000, Mason's Colossus 1000, Golden Granary 1500, Merchant's Exchange 2000, Muster Hall 2000 (veld wonder.winkel in data/bouwwerken.json; prijzen zijn schattingen van Claude, na te lezen). Eerste tik vraagt om bevestiging, tweede koopt. Gekocht is voor altijd van jou (js/schatkist.js bezit "wonder:<naam>").
- In het gilde blijven alle tien kaartjes staan; een wonder dat je nog niet hebt zegt "In the Store" of "Win level 10" en laat zich niet plaatsen (js/bouwen.js beschikbaar).
- Het gilde zelf en Otgers vier wonderen zijn in vrij spel en Standard pas open als je level 10 hebt gewonnen (voorheen meteen).
- Latere campagnes kunnen zo nieuwe gebouwen toevoegen: een wonder met een eigen prijs in de Store, of als beloning van een level.
- tests/winkel156.mjs (12), tests/gilde10.mjs bijgewerkt.

## 0.150.0
- Architectengilde (Architect Guild): na level 10 (en in vrij spel) bouw je het gilde bij Village (planken 60, steen 80, koper 20). Tik je het aan, dan opent een paneel zoals bij de barakken met tien wonderen (js/gilde.js, js/kunst.js tekenWonder, data/bouwwerken.json groep gilde). Elk wonder kun je maar een keer bouwen en is duur (80 tot 460 per grondstof en 200 tot 1000 goud; een voorraadkamer houdt 150 per grondstof vast).
- De tien wonderen en hun effect: Hearth Hall (boeren 2x zo snel, hele kaart), Timber Cathedral (houthakker en zager 2x, 14 tegels), Mason's Colossus (steengroeve en kopermijn 2x, 14), Golden Granary (tarwe, fruit, brood, hop en vis 2x, 14), Merchant's Exchange (verkopen via de haven 2x goud, hele kaart), Falcon Spire (boogschutters en kruisbogen 2x bereik, 14), Banner of Valor (soldaten 1,5x schade, 12), Bulwark Obelisk (bouwwerken de helft van de schade, 12), Sanctuary of Mercy (soldaten herstellen 3 procent leven per seconde, 10), Muster Hall (legergrootte 1,5x, hele kaart).
- Otger gebruikt het ook (level 10): hij heeft vier wonderen in zijn kasteel, Falcon Spire, Banner of Valor, Bulwark Obelisk en Sanctuary of Mercy. Ze werken voor zijn soldaten en muren, en je kunt ze slopen om het voordeel kwijt te raken (kastelen.json drie_ringen decor, js/strijd.js roodGilde).
- Beloning level 10: Beul, Ravenmagier, Aleid en het gilde.
- tests/gilde10.mjs (13), tests/gilde10_rood.mjs (7), screenshots tests/beeld10_gilde.mjs, tests/beeld_wonderen.mjs, tests/beeld10_roodwonderen.mjs.
- Alle getallen (kosten, vermenigvuldigers, stralen, 3 procent herstel, plekken van Otgers wonderen) en alle Engelse teksten zijn schattingen van Claude en na te lezen. Balans niet gespeeld, de tekeningen zijn een eerste versie (eigen sprites volgen), niet op de iPhone gezien.

## 0.148.0
- Level 10 (Mournkeep) is weer een gewoon bouwlevel (economie, bouwen, startgrondstoffen). De Laatste Mars (startleger, slapend kasteel, alarm, js/mars.js) is vervallen; de beschrijving bij 0.146.0 over geen economie en een startleger geldt niet meer.
- De grote aanval: na 600 s stuurt Ottger 70 tot 140 man uit zijn eigen garnizoen tegen jouw burcht (het kasteel wordt dunner).
- Hulp (js/hulp.js): dan komen de helden Rutger, Mechteld en Aleid als gasten, vanaf de kaartrand naar je burcht. Heb je er al een gekocht in de heldenzaal, dan wordt die overgeslagen en blijft hij jouw held. Gasthelden tellen niet als je ene gekochte held en keren niet terug. `hulp.max` in campagne.json begrenst het aantal.
- Nieuwe held Aleid (Commander Aleid of Whirlward): aura (minder schade voor mannen naast haar) en Shield Wall.
- Beul: ability Executie vervangen door Whirlwind (3 s rondtollen, elke 0,75 s 45 schade binnen 2,5 tegels, wacht 45 s).
- Portretten van de Beul en de Ravenmagiër (Gemini) toegevoegd.
- Kaart: startgrondstoffen (steen, ijzer, bomen) bij je start; de Raaftoren blijft te voet bereikbaar.
- Alle getallen (600 s, 70 tot 140 man, Aleids waarden, rood legerMax 80, eersteAanval 200) en alle Engelse teksten zijn schattingen van Claude en na te lezen. Balans niet gespeeld, wakker kasteel niet op de iPhone gemeten.

## 0.146.0
- Level 10 (Mournkeep) is een ander level: geen eigen basis en geen economie, je begint met een leger van 150 en drie helden (Rutger, Mechteld, Lambrecht) en verovert de Rouwburcht (js/mars.js). Het kasteel slaapt tot je te dichtbij komt, iemand van rood gewond raakt of na 15 minuten; dan luiden de klokken en komt er versterking van de eerder verslagen heren (Hademar, Mechteld, Gesina, Ludolf).
- Kaart twee keer zo groot (128 x 128) met terrassen in zwart basalt, het grootste kasteel tot nu toe (drie ringen, Raaftoren, kapel met graven, kampvuren) en ruim 300 verdedigers, ruim 100 daarvan op de muren. Het legerkamp heeft tenten en kampvuren.
- Twee nieuwe helden, alleen als held (geen soldaten): de Beul (zwarte kap, tweehandige bijl, ability Whirlwind: 3 s rondtollen en iedereen binnen 2,5 tegels raken) en de Ravenmagiër (kettingbliksem, ability Raven Storm). Bij Ottger staan ze als zijn twee helden. Na level 10 te kiezen in de Hall of Heroes in Free Play; portretten moeten nog gemaakt worden.
- Regen beter zichtbaar (fijne laag, zware strepen, spatjes, vlagen) met bliksem; bij de bevrijding stopt de regen en breekt de zon door.
- Alle getallen (leven, schade, wachttijden, aantallen) en alle Engelse teksten zijn schattingen van Claude en na te lezen. Balans niet gespeeld, grote veldslag niet gemeten, niet op de iPhone gezien.

## 0.145.5
- Introfilm: de hele film speelt één nummer, de soundtrack (zacht, introVolume), zonder wissel naar de strijdmuziek tijdens de oorlogsbeelden. Hij loopt zonder onderbreking door op het beginscherm en wordt daar vanzelf luider. introStrijd in data/geluiden.json wordt niet meer gebruikt. tests/intromuziek144.mjs aangepast (9 goed).

## 0.145.4
- Muziek op de wachtschermen werkte op de iPhone niet: een level kiezen herlaadt de pagina, en na een herlaadbeurt staat iOS geen geluid toe zonder tik. Daarom bleef het stil op het verhaalbeeld en de briefing. Nu komen die twee schermen VOOR het herladen, op de pagina waar de soundtrack al speelt (main.js startViaWacht). Pas bij Begin herlaadt het spel naar het level, en slaat daarna beeld en briefing over (sessionStorage burcht-banier.wachtKlaar). Bij een bewaard spel komt alleen het beeld, zoals eerst.
- Op de iPhone begint na dat herladen de rustmuziek bij je eerste tik in het level (de soundtrack speelde al op de wachtschermen). Niet op de iPhone gehoord.
- De levelkaart wordt gesloten als de briefing opent (lag erover, Begin was niet te tikken).
- tests/wachtmuziek145.mjs draait nu zonder autoplay-vlag (zoals iOS) en kiest een echt level via de kaart (12 goed). tests/menu19.mjs en tests/campagne30.mjs aangepast op de nieuwe volgorde; ze hadden al bestaande fouten.

## 0.138.0
- Nieuwe grondstof Beer (bier). De waard in de Tavern haalt 4 hop uit de opslag, brouwt (6 s) en brengt 4 bier naar de opslag. Bier ligt in de opslag zoals elke grondstof (150 per burcht en per storehouse) en staat met een eigen icoon in de bovenbalk.
- Het volk wordt blij van bier, niet meer van hop: elke tavern met waard schenkt per ronde 2 bier uit de opslag, +3 populariteit per schenkende tavern (max 3). Hop alleen geeft geen bonus meer.
- Bier verkopen: storehouse 10 bier voor 5 goud (hop 3). Haven: kopen 14, verkopen 10 goud per 10. Prijzen zijn schattingen van Claude.
- Hop Farm en Tavern staan nu in de bouwgroep Food (was Village). Tipteksten aangepast.
- tests/haven106.mjs uitgebreid (38 goed). Niet op de iPhone gezien.

## 0.137.1
- Verhaalbeeld: de tekst staat nu op een geschilderd blauw doek in plaats van het CSS-lint. Het is het rode Gemini-lint van de meldingen (beelden/hud/lint.webp), door Claude blauw gekleurd (beelden/hud/lint_blauw.webp, ook in KERN van sw.js). Het doek rekt mee met de tekst; de knop 'Continue to level' staat nu in het doek, net erboven, zodat hij bij vier regels niet over de tekst valt. Niet op de iPhone gezien (tests/beeld59.mjs groen).

## 0.124.4
- Fout opgelost (level 8): een wave bleef open staan omdat er nog 'a raider left' was, die nergens te zien was. Een man die niet meer meetelt als hij uit het spel is, telt nu niet meer mee. En zijn er 60 seconden lang hooguit drie mannen van de golf over (en geen schip meer op zee), dan geven ze het op ('The last raiders lose heart and flee.') en begint de klok naar de volgende golf. De 60 seconden zijn een schatting van Claude (golven.js, tests/golven109.mjs).

## 0.124.3
- De saboteur blaast zichzelf nu echt op: hij doet de helft van het leven van een muur aan schade (een muur van 200 verliest 100) en sneuvelt erbij. Bij poort, toren, sluis, loods en wachttoren is het dubbel (een poort verliest 200). Tegen een hoofdkasteel blijft het de gewone slag. Met een lichtflits en vuur bij de klap (economie.json: saboteur.ontploffing 0.5, tiptekst aangepast, tests/saboteur124.mjs). Het getal 0,5 is een schatting van Claude, zoals gevraagd door Karel.

## 0.70.4
- De belegeringstoren is hoger dan een poort en kan er niet doorheen (economie.json: toren.hoog). Hij ziet elke poort als dicht, klimt niet en breekt geen poort (wegvinden.js: beelden 3 tot 5, HOOG).
- Rode torens verschijnen buiten de muren, in het open veld. Jouw toren wordt alleen opgeleid als hij buiten je muren kan staan; anders meldt de werkplaats dat hij buiten je muren moet staan.
- Tik je een toren naar een plek achter een poort, dan zegt het spel dat hij te hoog is voor de poort. Ram en katapult kunnen er nog wel door (tests/hoog70.mjs).

## 0.70.3
- Stillwater (level 5): rond het kasteel van de rode koning staan nu paardenstallen als decor (kastelen.json, abdij.decor; nieuw decorsoort 'stal' in kaart.js).

## 0.70.2
- Fout opgelost: na 'Keep playing' bleef het volgende level dicht in het menu en op de levelkaart, omdat de lijst met gewonnen levels maar één keer bij het laden werd gelezen. Nu wordt hij elke keer opnieuw gelezen (tests/menu70.mjs).
- Stillwater: rode ruiters komen al vanaf aanval 2 (max 2) in plaats van vanaf aanval 5.

## 0.70.1 (deel 5)
- Stillwater (level 5): de banierdrager van rood komt nu echt in aanval 2, zodat Bartholts tip klopt (vanaf 1 en vast in extra_soorten).
- Stillwater: vanaf aanval 4 zijn de aanvallen van rood ongeveer 2x zo groot (heer.doelVanaf in campagne.json, gelezen in rood.js en modus.js).

## 0.15.0 (stap 15): de rode heer met eigen economie
- Nieuw: js/rood.js. Rood heeft voorraad (hout, steen, goud), werken buiten zijn muur (houthakkershut, steengroeve, boomgaard, door kaart.js geplaatst, eigenaar 2) en koopt soldaten in een reserve.
- Geen klok meer voor de aanvallen: hij valt aan als zijn reserve sterk genoeg is (doel groeit per aanval) en er minstens 200 s (eerste) of 100 s (daarna) voorbij zijn. Rammen en ladders vanaf aanval 4, daarvoor spaart hij.
- Rood herstelt zijn muren en werken (kost grondstoffen, niet als een soldaat van jou binnen 6 tegels staat) en doet een uitval met zijn hele reserve als jouw soldaten binnen 14 tegels van zijn burcht komen.
- Sloop je zijn werken, dan daalt zijn inkomen. Alle getallen: data/economie.json onder "heer".
- strijd.js: stuurLeger, koppelHeer, roodWeg, herbouwVak. Bewaard onder strijd.heer.
- sw.js opnieuw opgebouwd (stond niet in het artifact van stap 14).
- Bekend: zijn reserve staat niet zichtbaar op de kaart; hij koopt geen nieuwe wachters; hij bouwt geen nieuwe werken, alleen herbouw.

## 0.16.0 (stap 16): katapult en belegeringstoren
- Katapult (30 goud + 30 hout, kazerne): gooit stenen op bouwwerken tot 9 tegels ver, 35 schade per worp elke 5 s, 90 leven, vecht niet met soldaten (alleenBouw, zoals de ram). Staat buiten het bereik van de burcht (6). Een steen vliegt zichtbaar in een boog.
- Belegeringstoren (40 goud + 60 hout, kazerne): zet net als een ladderdrager een ladder tegen een muur, maar die is breed en stevig: je soldaten duwen hem pas na 10 s om (gewone ladder: 3 s). De toren zelf heeft 300 leven. Ladders bewaard met een vijfde getal (1 = vast).
- Rood koopt een katapult vanaf zijn zesde aanval en een belegeringstoren vanaf zijn zevende (max 1 per aanval); data/economie.json, heer.extra_soorten.
- Nieuwe kunst: tekenKatapult, tekenBelegeringstoren (kunst.js), wagenbeelden als hulpje.
- Bekend: de belegeringstoren is een stevige ladder, geen echte toren waar soldaten in zitten; een katapult beschiet alleen bouwwerken, geen soldaten; geen splash.

## 0.17.0 (stap 17): vrij spel en campagne
- Nieuw: knop Menu (bovenbalk), js/modus.js, data/missies.json. Vrij spel in vier profielen (Normaal, Rustig, Zwaar, Zonder aanvallen) en een campagne van 3 missies: Heer Reinout van Dorre Heide (rustig), Vrouwe Mechteld Zevenwind (normaal), Graaf Hademar van IJzerbroek (zwaar). Missie n+1 gaat open als je missie n wint.
- Profielen overschrijven heer, strijd en beginvoorraad uit economie.json. Een missie opent met een introvenster. Win je, dan zie je Volgende missie.
- Elke modus heeft zijn eigen bewaarde stand (Vrij Normaal gebruikt de oude sleutel burcht-banier.kasteel.1); kiezen laadt de pagina opnieuw. Voortgang onder burcht-banier.campagne, keuze onder burcht-banier.modus.
- Zonder aanvallen: strijd.golven = [], er valt niets te winnen of te verliezen.
- Bekend: alle missies spelen op dezelfde kaart (zelfde zaad); verschil zit in de heer en de beginvoorraad. Geen eigen kaart, geen eigen win- of verliesdoel per missie.

## 0.18.0 (stap 18): katapult, belegeringstoren en selectie
- Katapult: schiet nu ook op bouwwerken die achter de muur staan (de burcht, werken binnen de ring). Hij zoekt zelf de verste bereikbare plek waar het doel nog binnen bereik ligt en blijft daar staan (padOpAfstand in strijd.js). Boogschutters gebruiken hetzelfde.
- Belegeringstoren en ladderdrager: tik je op een toren, wachttoren of de poort van rood, dan kiest de drager het dichtstbijzijnde gewone stuk muur. Staat er al een ladder, of is er geen muur in de buurt, dan krijg je nu een duidelijke melding.
- Nieuw: kiezen per groep (Dichtbij, Afstand, Belegering) en per soort (Ridder, Boogschutter, Katapult, enz.) met knoppen onderin; verschijnen als je meer dan een groep of soort hebt.
- Tests met echte aanrakingen: tests/aanraking.mjs, toren_klim.mjs (toren tegen de muur, drie ridders klimmen erover en komen binnen), selectie.mjs.
- Bekend: een toren of katapult alleen op pad wordt neergemaaid door de uitval van rood; neem soldaten mee.

## 0.19.0 (stap 19): beginscherm en levelkaart
- Het spel opent met een beginscherm (Campagne, Vrij spel, Verder spelen als je al iets hebt gespeeld). Campagne opent een levelkaart met punten voor level 1, 2 en 3: open (geel), gewonnen (groen met vinkje), dicht (grijs met slot), huidig (rode rand). Tik op een open level en het start; een dicht level zegt welk level je eerst moet winnen. Vrij spel opent het bestaande menu met de vier profielen.
- De Menu-knop opent nu de levelkaart. Achter het beginscherm en de kaart staat het spel stil.
- Het beginscherm komt alleen bij het openen van de pagina, niet na het kiezen van een level.
- Meer levels toevoegen: een nieuwe missie in data/missies.json (campagne) met een punt {x, y} in procenten; de kaart tekent hem vanzelf.
- Nog gelijke kaart onder alle levels; eigen kaarten komen in stap 24 en 25.
- Test: tests/menu19.mjs.

## 0.20.0 (stap 20): voorraadkamer en opslaggrens
- Nieuw gebouw: Voorraad (groep Dorp, 30 hout). Werkers brengen hun last naar de dichtstbijzijnde plek: de burcht of een voorraadkamer.
- Hout, steen en voedsel hebben nu een grens: 150 in de burcht, plus 150 per voorraadkamer. Goud heeft geen grens. In beeld staat de voorraad als 60/150, rood als hij vol is (data/economie.json, opslag).
- Is de opslag vol, dan wacht de werker met zijn last en meldt dat; hij levert af zodra er ruimte is.
- De voorraad blijft één totaal (niet per kamer): wordt een kamer gesloopt, dan daalt de grens maar gaat er geen voorraad verloren. Bewaarde spellen blijven werken, het opslagformaat is niet veranderd.
- Het plaatje van de kamer is voorlopig een bruin huis met rood dak; eigen tekening volgt.
- Test: tests/opslag20.mjs (bouwt een kamer met een tik, een houthakker meldt een volle opslag en levert weer af na ruimte maken).

## 0.21.0 (stap 21): planken en de zagerij
- Nieuwe grondstof Planken (begin 20, grens zoals hout). Nieuw gebouw Zagerij (groep Werk, 25 hout) met een zager.
- De zager loopt naar de dichtstbijzijnde voorraad (burcht of voorraadkamer), neemt 4 hout, loopt terug, zaagt 4 seconden en brengt 4 planken naar de voorraad. Is er geen hout, dan wacht hij en meldt dat. Wordt de zagerij gesloopt terwijl hij hout draagt, dan komt dat hout terug.
- Bouwkosten: woning 10 planken (was 20 hout), kazerne 10 planken en 10 steen, poort 4 steen en 2 planken. Soldaten: hout wordt de helft aan planken (ram 10, ladder 2, katapult 15, belegeringstoren 30). Houthakker, zagerij, steengroeve, boomgaard en voorraadkamer kosten nog hout, zodat je altijd kunt beginnen.
- Rood maakt geen planken: wat planken kost betaalt hij met twee hout per plank (dus voor hem niets veranderd).
- Houthakkers brengen nog naar de voorraad, niet rechtstreeks naar de zagerij (bewuste keuze: eenvoudiger en de keten blijft zichtbaar).
- Versie in beeld toont nu de goede stap. Test: tests/planken21.mjs.

## 0.22.0 (stap 22): tarwe, bakkerij en brood
- Nieuwe grondstoffen Tarwe en Brood (begin 0, met opslaggrens). Nieuw: Tarweveld (Werk, 10 hout) met een tarweboer die oogst en tarwe naar de voorraad brengt; Bakkerij (Werk, 10 planken en 5 steen) met een bakker die 4 tarwe uit de voorraad haalt en er 8 brood van bakt.
- Je volk eet nu brood én fruit (voedsel = appels), om de beurt. Is er van beide iets, dan +2 populariteit per ronde (afwisseling). Honger alleen als alles samen te weinig is.
- De voorraadbalk bovenin toont alleen grondstoffen die je hebt of maakt (anders past hij niet op een telefoon), en zonder de grens erbij; de grens staat in het paneel dat opent als je de voorraad aantikt. Vol = rood.
- Nieuwe tekeningen: tarweveld met rijen aren, werker met schoof tarwe en met broden. Bakkerij is voorlopig een huisvariant met schoorsteen.
- Test: tests/brood22.mjs.

## 0.22.1: bakkerij, verkopen en tragere steen
- De bakkerij heeft een eigen tekening: rode baksteen, een bolle broodoven met vuur in de opening en rook, een uithangbord met krakeling, een bank met broden en meelzakken (tekenBakkerij in kunst.js).
- Tik op een voorraadkamer die je hebt gebouwd: een paneel om overschot voor goud te verkopen, per 10 stuks. Prijzen: hout 2, planken 4, steen 3, voedsel 2, tarwe 2, brood 4 goud (data/economie.json, handel). Een grondstof waarvan je minder dan 10 hebt staat dof.
- Steen hakken duurt nu 9 seconden (was 4) en een steenhouwer loopt trager met zijn last (1.0 in plaats van 1.1). Hout blijft 3 seconden. Rood is niet veranderd.
- Test: tests/handel.mjs.

## 0.23.0 (stap 23): koper en de kopermijn
- De ijzerrotsen op de kaart zijn nu kopererts: grijze rots met oranje aders en groene vlekjes. Er ligt een veld bij jouw burcht, een bij rood en een in het midden. (In de code heet het object nog IJZER, zodat bewaarde spellen blijven werken.)
- Nieuwe grondstof Koper (begin 0, met opslaggrens) en nieuw gebouw Kopermijn (Werk, 20 hout en 10 planken), dat naast kopererts moet staan. De mijnwerker hakt 10 seconden en brengt 4 koper naar de voorraad.
- Koper heeft nog geen gebruik behalve verkopen (8 goud per 10). Betere soldaten met koper komen in stap 26.
- De bouwknoppen staan nu op één rij die je met je vinger schuift; de eerste knop (Terug) blijft staan.
- Eigen tekening: een heuvel met stollenmond van balken, rails, een karretje met erts en een lantaarn; mijnwerker met een mand koper.
- Test: tests/koper23.mjs.

## 0.24.0 (stap 24 en 25): kaartsysteem en een eigen kaart per level
- Een kaart is nu een recept in data/kaarten.json: grootte, zaad, hoeveel water, hoeveel bos, waar je burcht staat en waar steen, kopererts en extra bos liggen. De generator in js/kaart.js maakt er het speelveld van; rood staat altijd gespiegeld, zijn burcht, muur en werken worden uit de kaart berekend.
- Vier kaarten: Het Middenland (vrij spel, ongewijzigd, 64x64), Het Groene Dal (level 1, 56x56, klein en bosrijk, weinig water), De Twee Meren (level 2, 64x64, grote meren), Het Grensland (level 3, 72x72, burchten verder uit elkaar, kopererts alleen in het midden).
- De generator controleert of er een weg over land is van jouw poort naar die van rood. Zo niet, dan maakt hij een doorwaadbare plek en kapt hij een pad.
- Meer kaarten toevoegen: een recept in data/kaarten.json en in data/missies.json bij een level kaart: naam.
- De missie-intro noemt de kaart. Een bewaard spel van een level dat nog op de oude kaart is begonnen, start opnieuw (de stand past niet op de nieuwe kaart).
- Test: tests/kaarten24.mjs (grootte, weg tussen de poorten, drie werken van rood, steen en koper bereikbaar, voor alle vier kaarten).

## 0.26.0 (stap 26): bijlridder en kruisboogschutter (ronde A van Karels legerontwerp)
- Bijlridder (16 goud, 3 koper): leven 66, schade 16, slagtijd 1,6 s, snelheid 1,9. Raakt ook één vijand direct naast zijn doelwit (volle schade). Dubbele schade aan poorten en houten gebouwen (lijst in economie.json, bouwBonus).
- Kruisboog (12 goud, 2 planken, 2 koper): leven 42, schade 18, slagtijd 2 s, bereik 6. Zijn bolt gaat door schild en dak heen (doorboort: pijlDekking telt niet).
- Waarden zijn Karels percentages toegepast op de ridder (leven 60, schade 10, slagtijd 1, snelheid 2).
- Eigen tekeningen: bijlridder breed, met bontkraag, baard, open helm en een bijl met halvemaankop die hij boven het hoofd zwaait; kruisboogschutter met leren kap, donkergroene jas en koker bolts.
- Selectieknoppen: één schuifbare rij. Groepen: bijlridder bij Dichtbij, kruisboog bij Afstand.
- Niet gedaan uit het ontwerp: opleidingstijd (het spel kent nog geen opleidingstijd, soldaten staan er direct), de 1,5x schade tegen de steenwachter (die bestaat nog niet), de speerman-aanpassing (ronde B). Rood gebruikt de nieuwe soldaten nog niet (stap 28).
- Test: tests/soldaten26.mjs.

## 0.27.0 (stap 27): de magiertoren, sluipmoordenaar en vlammenwever (ronde A, mystiek)
- Nieuw gebouw Magiertoren (groep Leger, 15 planken, 15 steen, 5 koper): de mystieke kazerne. Ronde stenen toren, spits paars dak, gloeiende ramen, lila rook, vaantje met ster. De klassieke kazerne toont alleen klassieke soldaten, de toren alleen mystieke (veld kazerne in economie.json; leidtOp is nu "klassiek" of "mystiek").
- Mystieke soldaten kosten twee boeren zonder werk (veld boeren).
- Sluipmoordenaar (24 goud, 4 koper): leven 36, schade 10, eerste slag op een nieuw doelwit 3x (30), slagtijd 0,7 s, snelheid 2,8. Vijanden en de burcht zien hem pas binnen 3 tegels; na een slag is hij 3 seconden zichtbaar. Jij ziet hem half doorzichtig als hij verborgen is. Tik met hem gekozen op een gewone muur van rood (of een toren, dan kiest hij de muur ernaast): hij loopt erheen, klimt in 2 seconden omhoog zonder ladder en staat boven.
- Vlammenwever (32 goud, 6 koper): leven 33, schade 12, slagtijd 2,5 s, bereik 7. Vuurbal met staart en ontploffing; halve schade op wie binnen 1,5 tegel van het doelwit staat. Houten machines (ram, ladder, toren, katapult) en houten gebouwen (poort, werken) branden 8 seconden met 3 schade per seconde, met vlammetjes.
- Waarden: Karels percentages op de ridder. Opleidingstijd en legerplaatsen bestaan nog niet; beide tellen als 1 legerplaats.
- Test: tests/mystiek27.mjs.

## 0.28.0 (stap 28): de koning
- Jij en rood hebben elk een koning (soldaat "koning" in economie.json, niet op te leiden). Hij staat bij de start voor je burcht. Leven 240 (4x ridder), schade 22, slagtijd 1,8 s, snelheid 1,8, bereik 1,9 (lang zwaard). Zijn zwaai raakt het doelwit en twee vijanden ernaast. Eigen soldaten binnen 4 tegels doen 10% meer schade (koninklijk vaandel).
- Winnen en verliezen gaan nu over de koningen: valt de koning van rood, dan heb je gewonnen; valt de jouwe, dan heb je verloren.
- De burcht schiet niet meer (strijd.burchtSchiet false). Een burcht die kapot is maakt zijn koning zwakker (60% schade) en hij geneest niet meer. Een koning geneest alleen bij zijn eigen burcht (sneller dan een soldaat).
- De koning van rood blijft thuis: hij valt alleen aan wie binnen 4,5 tegels van zijn burcht komt en loopt daarna terug.
- Jouw koning kies je met een tik op hem, met het kader of met de knop Koning; hij valt buiten Dichtbij en buiten Alle, zodat je hem niet per ongeluk meestuurt.
- Bewaren: leven van de rode koning; jouw koning zit in je leger. Een oud bewaard spel krijgt beide koningen erbij. Naar start zet beide koningen terug.
- Tekening (Karels campagnebeschrijving): staalgrijs harnas, tabbaard in teamkleur met een wapen (goud bij jou), wapperende mantel, korte baard, smalle gouden kroon, tweehandig zwaard met gouden pareerstang, zwarte rouwband om de linkerarm bij jouw koning. 130% van een ridder.
- Afwijking van de campagnetekst: daar staat dat de koning na 40 s terugkeert. Karel koos in de chat voor: koning dood = verloren.
- Test: tests/koning.mjs; test_stap17 wint nu door de rode koning te verslaan.

## 0.29.0 (stap 29): rood leert de nieuwe soldaten, en een balansronde
- Rood koopt zijn gewone mannen nu volgens een mengsel (heer.leger in economie.json): aandeel per soort en vanaf welke aanval hij die kent. Hij koopt steeds de soort die het verst achterloopt op zijn aandeel. Koper betaalt hij met 2 goud per stuk, planken met 2 hout.
  - Normaal (vrij spel en level 2): ridder 3, boog 2, bijlridder 1 vanaf aanval 2, kruisboog 1 vanaf 3, sluipmoordenaar 0,5 vanaf 4, vlammenwever 0,5 vanaf 5.
  - Rustig (level 1): ridder 3, boog 1, bijlridder 1 vanaf aanval 4. Geen kruisboog of mystiek.
  - Zwaar (level 3): bijlridder vanaf 1, kruisboog vanaf 2, mystiek vanaf aanval 3.
  - Gewicht voor zijn sterkte: bijlridder 1,4, kruisboog 1,1, sluipmoordenaar 1,5, vlammenwever 2.
- Balans (gemeten met tests/balans.mjs: gelijke prijs, open veld, beide kanten gespiegeld): de nieuwe soldaten waren per goudstuk veel zwakker dan ridders. Aangepast:
  | Soldaat | Was | Nu |
  |---|---|---|
  | Bijlridder | 16 goud 3 koper, leven 66, schade 16, slag 1,6 s | 14 goud 2 koper, leven 80, schade 17, slag 1,5 s |
  | Kruisboog | 12 goud 2 planken 2 koper, leven 42, schade 18, slag 2 s | 10 goud 2 planken 1 koper, slag 1,9 s |
  | Sluipmoordenaar | 24 goud 4 koper, leven 36, schade 10 | 18 goud 2 koper, leven 50, schade 12 (eerste slag 36) |
  | Vlammenwever | 32 goud 6 koper, leven 33, schade 12, slag 2,5 s, gebied 0,5 | 22 goud 3 koper, leven 50, schade 16, slag 2 s, gebied 0,75 |
- Een koning alleen houdt een aanval van 3 tot 4 man tegen en verliest van 6 (gemeten met tests/koningsim.mjs).
- Tests: tests/rood29.mjs, balans.mjs, koningsim.mjs.

## 0.30.0 (stap 30): campagnegegevens, levelkaart met elf punten, ontgrendelen
- Nieuw bestand data/campagne.json met de proloog en tien levels (naar campagne-verhaal.md): naam, titel, heer, portret, profiel, kaart, plek op de levelkaart, speelbaar, nieuw (wat je vanaf dat level hebt), intro, slottekst en het voorwerp van Wessel. missies.json houdt alleen de profielen en vrij spel.
- Levelkaart: elf punten van Elzendaal naar de Rouwburcht, elk met het portret van de heer (proloog: Wessel). Gewonnen: groen met vinkje en de weg kleurt goud. Dicht: grijs met slot ("win eerst level n"). Nog niet gebouwd: gestippelde rand, "komt later". Nu speelbaar: level 1 tot 3.
- Ontgrendelen in de campagne: level 1 ridder, boogschutter, ram, ladder; level 2 erbij de belegeringstoren; level 3 katapult, bijlridder, kruisboog en de kopermijn; vanaf level 4 de magiertoren met sluipmoordenaar en vlammenwever. De bouwbalk en de kazerne tonen alleen wat je hebt. Vrij spel heeft alles.
- Na het winnen: de slottekst van de heer en wat je van Wessel vindt.
- De 22 portretten staan in beelden/portretten (256 pixels, samen 255 KB) en worden offline bewaard.
- Test: tests/campagne30.mjs.

## 0.31.0 (stap 31): schilderijen voor het beginscherm en de levelkaart
- Beginscherm: een schilderij (beelden/startscherm.webp, 146 KB, 2576 breed) over het hele scherm. Titel en knoppen staan links, over een donkere schaduw.
- Levelkaart: een schilderij (beelden/levelkaart.webp, 273 KB, 2576 breed) over het hele scherm. De elf punten staan op de open plekken van de weg. Een punt is een portret in een ring; de kleur van de ring is de stand: goud open, groen gewonnen (met vinkje), grijs dicht of komt later (met slot), rood het huidige level. De cijfertjes zijn weg.
- De weg kleurt goud tot het laatst gewonnen level. De kloof bij Grauwvoort heeft een brug, in code getekend, want de weg is in het schilderij daar onderbroken.
- Nieuw: data/levelkaart.json (route, brug en hoe ver langs de route elk level ligt). In data/campagne.json zijn de punten nu procenten van het schilderij.
- sw.js: de twee schilderijen en levelkaart.json zijn toegevoegd aan de bewaarde bestanden (0.31.0).
- Bekend: Het Veen ligt op de weg boven het veen, niet erin; de brug kan in stijl afwijken van het schilderij; de naam Grauwvoort staat boven het punt; nog niet op een echte iPhone gezien (alleen Chrome op 844 bij 390).
- Test: tests/kaart31.mjs (16 controles). tests/menu19.mjs en tests/campagne30.mjs slagen ook.

## 0.32.0: het spel in het Engels, soldaten als beloning
- Alles wat de speler ziet is Engels: knoppen, meldingen, panelen, eindschermen, de prestatietest, de foutmelding, namen van grondstoffen, gebouwen, soldaten, beroepen, kaarten, profielen, en alle campagneteksten. Titel: Keep & Banner. De code, de sleutels in de data en de opmerkingen blijven Nederlands.
- Plaatsen en titels verengelst (Witherheath, Sevenwinds, Ironmarsh, The Fen, Stillwater, Giant's Spine, Greyford, White Dike, Mourngate, Mournkeep, Aldervale, Blackmark). Voornamen blijven (Reinout, Mechteld, Hademar, Wessel, Karel, Ottger). Kuyper werd Cooper, Valkenier werd Falconer.
- Plaatjes in de voorraadbalk kiezen nu op sleutel (icoon-hout) in plaats van op de naam. Meervoud van soldaten staat in economie.json (meervoud). Nieuw: js/taal.js (a of an).
- Vrijspelen: elk level heeft in campagne.json een beloning in plaats van nieuw. Je krijgt de beloning als je het level wint; in level n heb je de beloningen van alle levels ervoor. Proloog: stormram en ladderdrager. Reinout: kopermijn. Mechteld (schutters): kruisboog. Hademar (smid): bijlridder en katapult. Brandt en Gesina: sluipmoordenaar, magiertoren en vlammenwever. Lambrecht (machines): belegeringstoren.
- Het eindscherm noemt wat je vrijspeelt ("Unlocked: Crossbowman"), de intro van een level wat er nieuw is ("New for you: Copper Mine").
- Bekend: de belegeringstoren zit nu pas na level 6, dus in de speelbare levels 1 tot 3 niet meer; de balans van level 3 zonder katapult en bijlridder is niet getest. Technische foutmeldingen uit de code (bij een kapot databestand) zijn nog Nederlands.
- Test: tests/campagne30.mjs aangepast (21 controles); de andere tests op Engelse teksten.

## 0.33.0 (stap 31): verhaalbalk, briefing en terugblik
- Briefing voor elk level: portret van de verteller (Chamberlain Bartholt) links, de heer met rood omrand portret rechts, daaronder wat er nieuw is en de kaart.
- Verhaalbalk tijdens het level (links boven, onder de titel): portret, naam en tekst. Blijft minstens 6 seconden staan, tik om weg te halen. Komen er meer tegelijk, dan wachten ze op hun beurt.
- Momenten (data/campagne.json, berichten per level en berichtenAltijd): tijd, aanval, eigen burcht of koning onder een percentage, burcht of koning van rood onder een percentage. Levels 1 tot 3 hebben elk vier berichten; drie algemene berichten gelden overal.
- Wat al getoond is, onthoudt het spel per level; na herladen komt het niet terug. Opnieuw beginnen wist dat.
- Terugblik bij winst: portret van de verslagen heer, slottekst, een apart blok met Wessels portret en het voorwerp, en wat je vrijspeelt. Bij verlies het rouwende portret van Karel.
- Nieuw: js/verhaal.js, tests/verhaal31.mjs (20 controles).

## 0.34.0 (stap 32): elke heer speelt anders en is zelf de rode koning
- campagne.json heeft per level een blok rood: sterkte (procent), eerste aanval, tempo (procent), legermengsel, wachters, rammen en extra soorten. Dit komt bovenop het profiel (js/modus.js, pasRoodToe).
- Levels 1 tot 3: Reinout valt na 4 minuten aan met alleen ridders en schutters, zonder katapult of toren, en zijn koning heeft 80% leven. Mechteld heeft veel schutters en kruisbogen, houdt 5 man thuis en valt trager aan (tempo 70). Hademar stuurt bijlridders en vroege rammen, iets minder sterk dan het profiel zwaar (90%), maar zijn koning heeft 130% leven.
- Levels 4 tot 10 hebben hun blok rood al, voor later.
- De rode koning draagt de kleuren en het wapen van de heer: speer, boog, strijdhamer, jachtspies, zwaard met torenschild, moker, hellebaard, boothaak, zwaard, rouwscepter. Haar en baard per heer; Mechteld met vlecht. De mantel en een zoom blijven rood: dat is het team.
- Nieuw: tests/rood32.mjs (10 controles, en een plaat van alle tien heren). test_stap17 en rood29 aangepast op de nieuwe waarden.

## 0.34.1: Mechteld schiet pijlen
- Een rode koning met een boog schiet nu echt: koning.schiet in campagne.json (bereik 5,5 tegels, schade 14, om de 1,7 s, let op wie binnen 7 tegels van haar burcht komt). Alleen Mechteld (level 2). De andere heren slaan.
- Voorbereiding stap 33 in js/kaart.js: het kasteel van rood kan uit een ontwerp komen (ringen, poorten, gracht). Nog niet aangesloten; zonder ontwerp blijft alles gelijk.

## 0.35.0 (stap 33): kastelen voor rood
- Nieuw: data/kastelen.json met tien ontwerpen: ring, klein, dubbel, jachtkamp (vier poorten), abdij, werkplaats (twee poorten), drie poorten achter elkaar, gracht (water met dam), bergfort, drie ringen met poorten aan steeds een andere kant.
- Een ontwerp is een lijst ringen (maat, poorten) en eventueel een gracht. Hoeken worden torens, het midden van een zijde zonder poort een wachttoren. Elk level kiest er een in campagne.json (kasteel). Level 1 Reinout: klein. Level 2 Mechteld: ring. Level 3 Hademar: dubbele muur.
- js/kaart.js bouwt het kasteel van rood uit het ontwerp: maakt eerst de plek vrij, zet de ringen, de gracht met dammen, en zoekt de werken van rood rondom (ook aan de rand van de kaart). Wachters krijgen routes over alle ringen, de buitenste eerst. Zonder ontwerp (vrij spel) blijft het oude kasteel.
- Wegvinden en herbouw van rood werkten al met elk muurstuk; ze zijn niet veranderd. Getest: rood komt eruit, jij komt er pas in als de poorten weg zijn, en in level 3 breek je door twee poorten en win je.
- Nog niet: een palissade van hout (het jachtkamp is nu een kleine stenen ring met vier poorten).
- Nieuw: tests/kasteel33.mjs (45 controles: elk ontwerp op elke kaart). kaarten24 kijkt nu voor de buitenste poort.

## 0.36.0: kastelen volgens het kastelenontwerp
- Uitgewerkt naar claude/kastelenontwerp.md (chat vijandkastelen per level). Elk kasteel heeft een materiaal: steen, dor bruin, ruwe rots, grijs steen, abdijsteen, zwart, hout. Muur, torens, poort en burcht van rood krijgen die kleur (eigen plaatjes rood.muur enzovoort; js/tekenaar.js kiest ze op eigenaar).
- Level 1 Reinout: het bestaande kasteel in dorre bruine tinten, 4 wachters. Level 2 Mechteld: rotsvesting met ronde torens ook midden op de muren, muren te hoog voor ladders (alleen de belegeringstoren; melding als je het met ladders probeert). Level 3 Hademar: mijnburcht van grijs steen met twee ringen.
- Levels 4 tot 10 kregen hun voorlopige vorm en materiaal: jachtkamp (hout), abdij met twee ringen en gracht (wit), belegeringswerf (rots), tolkasteel met drie poorten (grijs), dijkburcht met twee ringen en brede gracht (grijs), bergfort met ringen op 5 en 9 (zwart), Rouwburcht met drie ringen (zwart).
- Muren, torens en poorten van rood: leven per level volgens de kolom sterkte rood (100% in level 1, 115% in 2, 130% in 3, tot 240% in 10). Veld rood.muur in campagne.json.
- Beloningen verschoven zodat de eenheid die een kasteel vraagt er op tijd is: na Reinout de belegeringstoren en de kopermijn, na Mechteld de katapult en de kruisboog, na Hademar de bijlridder. Slotteksten en berichten van level 1 tot 3 aangepast.
- Grote kastelen: de werken van rood blijven uit de gang tussen de twee kastelen, en het pad ruimt daar ook rotsen en decor op.
- Tests: kasteel33 (55 controles, met materiaal, muurleven en hoge muren), campagne30, verhaal31 en test_stap17 aangepast.

## 0.36.0 (sprites, uit een andere chat): nieuwe heren, soldaten, werkers, machines en koning
- Nieuw: js/heren.js. De tien rode heren in een eigen stijl (herkenbaar aan silhouet, wapen en kleur, zonder kroon; gouden ring onder de voeten). campagne.json: elke heer heeft een veld "figuur" in uiterlijk; kunst.js tekenKoning stuurt door naar tekenHeer als die sleutel bekend is. Jouw blauwe koning en de rode koning in vrij spel blijven het oude beeld.
- Nieuw: js/soldaten.js. Zeven soldaten (ridder, bijlridder, boogschutter, kruisboogschutter, sluipmoordenaar, vlammenwever, ladderdrager) en acht werkers (houthakker, steenhouwer, fruitteler, zager, tarweboer, bakker, mijnwerker, boer) met zachte schaduw, donkere omlijning, licht van rechts en teamkleur. Werkers verschillen in silhouet door gereedschap en hoofddeksel. assets.js stuurt deze vormen naar soldaten.js; de oude functies in kunst.js blijven als reserve. Ram, katapult, belegeringstoren en beide koningen ongewijzigd.
- Beeldcontract gelijk (4 loopbeelden, sla of schiet met 2 beelden, last en hak met 4); het canvas van soldaten is 52 bij 40.
- Tests: tests/heren35.mjs (88 controles) en tests/soldaten36.mjs (260 controles), beide 0 mislukt op de stand voor het samenvoegen met stap 33.
- Bekend: nog niet op iPhone bekeken; gouden ring van de heer kan botsen met selectie of aanvalsring; levensbalk van de heer ca. 12 px hoger, die van soldaten ca. 2 px; Ottger heeft een zwarte mantel met rode voering; steenhouwer en mijnwerker lijken op elkaar; blauwe koning nog oud beeld met kroon.
- Machines: js/machines.js tekent ram, katapult en belegeringstoren opnieuw in dezelfde stijl (huiden in teamkleur, ijzerbeslag, draaiende wielen, vlag en schilden). De belegeringstoren is veel hoger (doek 74 bij 114, voorheen 52 bij 60) met drie verdiepingen, kantelen en een valbrug. De oude tekenfuncties in kunst.js blijven als reserve.
- Koning: jouw blauwe koning (en de rode koning in vrij spel) is nu "koning" in js/heren.js, dezelfde stijl en maat als de heren: geen kroon, bontkraag met gouden speld, bruin haar en baard, zwaard en schild in teamkleur, zwarte rouwband bij jou, gouden ring onder de voeten. assets.json: veld "figuur": "koning" bij beide koningen. heren35 verwacht nu de nieuwe maat (76 bij 64).
- Test: soldaten36 heeft nu 318 controles (ook ram, katapult, toren, koning); oude tests nog groen.
- Bekend: valbrug van de toren is klein getekend; levensbalk van de toren staat ca. 108 px boven de voeten; contragewicht van de katapult is een los grijs blok; gouden ring bij heren en koning; nog niet op iPhone gezien.

## 0.37.0: samengevoegd
- De nieuwe figuren (branch sprites-heren, uit de chat "Gedetailleerder en mooier maken van game") samengevoegd met de kastelen van 0.36.0. Beide waren 0.36.0 genummerd; samen 0.37.0.

## 0.38.0 (stap 34): kaartvormen
- Een kaart kan een vorm hebben (veld vorm in data/kaarten.json; js/kaart.js stap 1b): pas (dal tussen rotswanden, smal in het midden), kloof (langer smal stuk), rotsrug (rug van rotsen dwars over het midden met twee openingen), moeras (plassen met paden), polder (water aan beide kanten met een dijk van rotsen). Rond de kastelen blijft het land vrij, de kaart blijft gespiegeld en de weg tussen de kastelen blijft gegarandeerd.
- Vijf nieuwe kaarten: The Sevenwinds Pass (level 2), The Ironmarsh (level 3 en voorlopig 4), The Giant's Spine (level 6), The Greyford Gorge (level 7), The White Dike (level 8). Level 1 blijft The Green Vale.
- Rotsen zijn gewone steen: onbegaanbaar, en een steengroeve kan ertegen.
- Tests: tests/kaartvorm34.mjs (15 controles plus beelden). kasteel33 test nu elk kasteel op alle negen kaarten (110 controles); in de doorbraaktest van level 3 zijn de soldaten nu echt onkwetsbaar (het gaat om de route). kaarten24 en verhaal31 op de nieuwe kaarten.

## 0.39.0: machines en koning
- Ram, katapult, belegeringstoren (veel hoger) en de koning in de nieuwe stijl, bovenop 0.37.0 en de kaartvormen van 0.38.0 (main bevatte de heren, soldaten en werkers al).

## 0.40.0: nieuw landschap
- Nieuw: js/landschap.js. De grond (gras, zand, water, aarde) is niet meer een rij losse ruitvormige tegels maar één doorlopend beeld. Geen zichtbare ruitjes meer; kusten en stranden zijn zacht en onregelmatig in plaats van trapjes; water wordt dieper en donkerder van de kust af, met schuim langs de rand; waar gras aan water grenst ligt een smal strand; lichte en donkere graskleuren lopen vloeiend in elkaar; grassprieten, bloemen, steentjes en rimpels staan op vaste plekken.
- Het spel zelf verandert niet: wat water, zand of land is staat nog in kaart.grond. De kust is ten hoogste ca. 0,25 tegel verschoven ten opzichte van de tegelrand.
- tekenaar.js: de grond komt uit het landschap. Alleen akkers blijven losse tegels (bewust rechthoekig), met hun zachte rand.
- Stukken van 256 bij 128 wereldpixels worden pas gemaakt als ze in beeld komen. Eerst staat er een vlugge, vage versie; die wordt per beeld binnen 14 ms stuk voor stuk scherp gemaakt. Maximaal 90 stukken (ca. 45 MB) in het geheugen.
- Bekend: nog niet op iPhone gezien (geheugen en snelheid daar nog niet gemeten); de rand van de kaart is nog een rechte ruit; bij snel scrollen is de grond heel even vaag.
## 0.38.1: machines en koning (uit de sprites-chat)
- Ram, katapult, belegeringstoren (veel hoger) en de koning in de nieuwe stijl, bovenop 0.37.0 (main bevatte de heren, soldaten en werkers al).

## 0.41.0 (stap 35): adviseur, logboek en nieuwe bediening
- Samengevoegd met 0.40.0 (landschap, uit een andere chat).
- Plaatjes van Karel (Gemini): medaillon, hamer, zwaard, buidel, perkamentrol, tandwiel, sloophouweel, rand van de adviseur, teller-zegel, logboekrol, lint en vijf zegels. Magenta weggeknipt en verkleind naar beelden/hud/*.webp (samen ongeveer 120 KB).
- Linksboven de adviseur: portret van Bartholt in een gouden rand, met een rood zegel dat telt hoeveel nieuwe berichten er zijn. Tik erop voor het logboek: een perkamentrol met alle berichten (nieuwste boven), een zegel per soort en een speeltijd. Tik op een zegel om te filteren.
- Vijf soorten berichten: vijand (rood), economie (goud), leger (blauw), verhaal (paars), uitleg (groen). Alles gaat in het logboek. In beeld komt alleen wat ertoe doet: vijand, leger en verhaal altijd, economie alleen als het dringend is (voedsel op, volk ontevreden), uitleg alleen als het een antwoord op je actie is. Hooguit twee tegelijk, als rood lint met het zegel ernaast.
- Als een figuur uit het verhaal praat, staat zijn portret even in de adviseur.
- Rechtsonder vier medaillons in een boog: hamer (bouwbalk), zwaard (legerknoppen), buidel (je volk en belasting), rol (menu met de levelkaart). Hooguit één paneel open; het spel onthoudt welk voor deze sessie. Kies je soldaten op de kaart, dan gaat het zwaard vanzelf open.
- Rechtsboven het tandwiel: titel, versie, Test en To start. De oude knoppen Menu, Test en To start bovenin zijn weg.
- Tests: tests/hud35.mjs (27 controles). Andere tests openen de bouwbalk via de sessie en lezen berichten uit het logboek; selectie tikt eerst het zwaard aan.

## 0.41.1: schuiven werkt weer
- De rijen knoppen (bouwbalk, legergroepen, kazerne) en het logboek en menu schuiven nu met je vinger. De pagina staat op touch-action: none (tegen zoomen van Safari), waardoor de browser zelf niet schoof; js/ui.js doet het nu zelf (sleepbaar). Een veeg telt niet als tik.
- Het paneel van de kazerne, de voorraadkamer en je volk ligt boven de linten met meldingen.
- Nieuw: tests/ladder35.mjs: in level 1 zet een ladderdrager met tikken een ladder tegen de muur van Reinout; in level 2 (te hoge muren) niet, met melding.

## 0.42.0: nieuwe pictogrammen in de voorraadbalk
- De kleine getekende blokjes (hout, planken, steen, voedsel, boeren, goud, populariteit, aanval, tarwe, brood, koper) zijn vervangen door vectorplaatjes in beelden/hud/res/ (SVG: scherp op elke schermgrootte), in dezelfde stijl als de figuren: donkere omlijning, licht en schaduw. Populariteit heeft een blije en een boze versie (de boze verschijnt als de populariteit slecht is).
- css/stijl.css: de oude CSS-tekeningen zijn weg; een pictogram is nu 24 px en kiest zijn plaatje via de bestaande klasse (icoon-hout enzovoort). Aan de code en de tests verandert niets.
- sw.js: de plaatjes staan in de bewaarlijst voor offline gebruik.

## 0.43.0: ladder, zagerij en het oog
- Ladder: tik je met een ladderdrager gekozen op een stuk muur waar een wachter van rood staat, dan telde dat als aanval op die wachter. Een ladderdrager vecht niet, dus er gebeurde niets en je kreeg geen melding. Nu zet de drager er een ladder tegen en vallen de andere gekozen soldaten de wachter aan. Kan de drager de muur niet bereiken, dan zegt hij dat nu ook.
- Zagerij: de zager laat altijd 30 hout liggen voor het bouwen (data/economie.json, beroepen.zager.reserve). Daarboven zaagt hij gewoon door. Zo kun je altijd nog een houthakkershut kopen (20 hout).
- Nieuw: het oog rechtsboven, naast het tandwiel. Tik erop en alle gebouwen en bomen worden doorzichtig, met hun grondvlak als ruit op de grond (rood voor rood). Zo zie je troepen achter een gebouw. Nog eens tikken zet het terug.
- Tests: ladder35 (7, nu ook met wachters op de muur), planken21 (reserve), hud35 (31, met het oog).

## 0.44.0: menu achter het tandwiel, de rol toont je doel
- Het tandwiel rechtsboven opent nu het spelmenu: Resume, Save game, Start over (twee keer tikken), Level map, Main menu, Back to my keep en klein de Performance test. Zolang het menu open staat, staat het spel stil.
- Start over stond eerst verstopt in de prestatietest; nu in het menu.
- De rol rechtsonder bracht je meteen naar de levelkaart. Nu toont hij het doel van dit level: titel, tegen wie, de intro en je opdracht. De levelkaart zit in het menu.
- Tests: hud35 (48), menu19 (rol en Level map), test_stap17 (menu via het tandwiel).

## 0.45.0 (stap 35 campagneplan): de proloog is speelbaar
- Nieuw: js/proloog.js. Proloog "The Last Peaceful Day" (level 0) staat open op de levelkaart en in het menu.
- Bartholt geeft acht taken, één tegelijk, met de taak rechtsboven in beeld en de hele lijst achter de rol: houthakkershut, steengroeve, boomgaard, woning, kazerne, twee soldaten opleiden, een soldaat sturen, muur met poort.
- Heer Reinout staat als gast bij je burcht (alleen om te zien) en zegt iets tijdens het feest.
- Als de lijst af is (of na elf minuten) wordt het avond: Bartholt waarschuwt voor een overmacht, Reinout is weg en het wordt donker. 's Nachts gaat je poort van binnenuit open (ook voor rood een doorgang) en verschijnen 14 plus twee per eigen soldaat vijanden rond je burcht, elke 50 seconden zes erbij.
- Je koning sneuvelt niet en je burcht valt niet; de burcht van rood is onkwetsbaar en heeft geen koning. Er is geen winst of verlies.
- Na vier minuten nacht, of als je burcht onder 40% komt, volgt een scène in vijf kaarten (Wessel weggedragen, de brief "Come and get him", de Rouwbanier van Ottger). Daarna de levelkaart; de proloog telt als gedaan.
- Eigen profiel "proloog" in data/missies.json met meer beginvoorraad. strijd.js: R.proloog; stuurLeger kan rond een andere plek verschijnen; wegvinden.js: zetPoortenOpen. tekenaar.js: nacht.
- Tests: tests/proloog35.mjs (30). campagne30 en test_stap17 kennen nu de open proloog.

## 0.46.0 (stap 36): level 4 The Fen, en de proloog naar Karels feedback
- Proloog, rustiger: eerst zes seconden rondkijken; na elke taak een compliment van Bartholt en negen seconden rust voor de volgende. "Een soldaat sturen" telt alleen een bevel van de speler (soldaten die uit de kazerne lopen tellen niet meer; daardoor sprong de lijst eerst te snel door). De muurtaak is nu "zet een soldaat op de muur": de ringmuur staat er al.
- Proloog, nieuwe kaart Aldervale (84 bij 84): geen kasteel van rood, jouw kasteel met ringmuur en poort staat er al, veel meer huisjes, twee gehuchten, feesttenten en feestvlaggen (nieuw decor dorp.vlaggen, kunst.js tekenVlaggen). Geen rode heer en geen klok bovenin. Start over in de proloog laadt de proloog opnieuw.
- Level 4 The Fen is speelbaar (doeltype B, js/doel.js): de hut van Moeder Gesina staat midden in het moeras en is van jou (niet te slopen). Houd hem 8 minuten. Jagers van Brandt komen in golven (eerst na 40 s, dan elke 55 s, 4 tot 10 man: sluipmoordenaars, boogschutters, ridders) en gaan eerst op de hut af. Valt de hut, dan verlies je. De klok staat rechtsboven. Nieuwe kaart The Fen (moeras). De hut komt nooit op een pad te staan dat de enige doorgang is.
- strijd.js: zetHut, hut, beslis; vijanden gaan eerst op de hut af. bouwen.js: zetVast (beschermd bouwwerk).
- Tests: proloog35 (39), hut36 (21).

## 0.47.0 (stap 37): zwaardvechter, banierdrager, heler; level 5 Stillwater Abbey; neerzetten met de hamer
- Neerzetten met de hamer (wens van Karel): staat er iets klaar om te bouwen of te slopen, dan gloeit de hamer rechtsonder en staat er Place (of Demolish) onder. Tik de hamer om het neer te zetten. De losse knop Place is weg; Done blijft.
- Nieuwe soldaten (legerontwerp ronde B, zelf getekend in soldaten.js):
  - Swordsman (klassiek, 14 goud en 2 koper): 72 leven, snelle korte slag, rond schild halveert pijlschade.
  - Banner Bearer (klassiek, 20 goud en 2 koper): vecht niet; jouw soldaten binnen 4 tegels slaan 15% harder. Vaandels stapelen niet (ook niet met dat van de koning: de sterkste telt).
  - Healer (mystiek, 20 goud en 10 brood, twee boeren): vecht niet; geneest elke seconde de zwaarst gewonde soldaat binnen 3 tegels met 4% van diens leven, niet zichzelf. Een gouden gloed laat zien wie hij geneest.
  - Banierdrager en heler staan bij Afstand in de legerknoppen. Rood kan ze ook kopen.
- Level 5 Stillwater Abbey speelbaar: kaart The Two Lakes, de abdij met twee witte ringen en een bredere gracht (2), Aleid met zwaardvechters, banierdragers, boogschutters en ridders. Berichten van Bartholt, Aleid en broeder Ludolf. Win je, dan krijg je zwaardvechter, banierdrager en heler.
- Tests: ronde37 (15); planken21 controleert de hamer; tests die Place aantikten tikken nu de hamer.

## 0.47.1: de rode heer staat in beeld
- De heer van rood (in level 2 Mechteld met de boog) verscheen aan de achterkant van zijn burcht en stond daardoor verstopt achter de toren. Hij begint nu aan de voorkant, naar de camera toe.

## 0.47.2: de rode heer loopt rond
- Zolang er niemand in de buurt komt, loopt de heer van rood rond over zijn binnenplein: om de 4 tot 9 seconden naar een ander plekje 2 of 3 tegels van zijn burcht. Komt er een vijand dichtbij, dan valt hij aan zoals eerst, en daarna loopt hij weer terug.

## 0.47.3: bouwgebied en zachter level 4
- Nieuw: je bouwt alleen binnen 14 tegels (vierkant) van het midden van je burcht (economie.json, bouwStraal). Daarbuiten krijg je "this is too far from your keep". Zo kun je de hut van Gesina in level 4 niet meer omsluiten. Bewaarde spellen met bouwwerken erbuiten blijven werken.
- Level 4: eerste golf na 150 s (was 40), 3 man in de eerste golf (was 4), elke 70 s (was 55), hooguit 8 (was 10). Allemaal schattingen tot Karel het speelt.
- Test: tests/bouwstraal38.mjs (7 controles, groen).
- - Stone mine (was Quarry) en kopermijn moeten nu direct tegen steen of koper staan (afstand 1, was 2).
- Soldaten en werkers lopen nu dwars door bos (bomen blokkeren het pad niet meer).
- Bekend: de grens is nog niet zichtbaar op de kaart; de koperaders in het midden van sommige kaarten liggen erbuiten.

## 0.47.4: nieuwe grondstoffenbalk
- De balk bovenin toont alleen de kern: hout, steen, voedsel, goud en boeren, met een pijltje dat zegt dat je kunt tikken. Een getal kleurt een seconde groen (erbij) of rood (eraf). Iets anders (planken, stemming, een volle opslag) komt er alleen bij zodra het in het rood staat. Voedsel staat in het rood als er minder is dan voor één maaltijdronde.
- Tik je op de balk, dan opent het paneel met alle grondstoffen met plaatje, naam, aantal en de verandering van de laatste minuut (elke 5 s gemeten; uitgeven telt mee, dus een gebouw neerzetten geeft een min). Koper staat pas in beeld als de kopermijn is ontgrendeld.
- De klok van rood is weg in levels waar rood niet vanzelf aanvalt (level 4 toonde 1661:59).
- Niet gedaan: de klok verhuist niet naar de taakbalk, hij blijft in de balk als rood wel aanvalt.
- Test: tests/balk38.mjs; koper23 aangepast (koper staat in het paneel, niet in de balk).
## 0.48.0 (tussenstap na 37): slimmere aanvallen van rood, de veldheer
- Aanleiding (Karel, 14 november): rood stuurde alles in één keer. Elke soort loopt een eigen tempo (ridder 2,0, boogschutter 2,2, ram 0,9, belegeringstoren 0,7 tegels per seconde), dus de ridders kwamen als eerste aan en werden neergeschoten, en de rammen en ladders kwamen te laat.
- Nieuw: js/veldheer.js. Rood legt een plan over elke aanval, in vijf lagen. Het niveau (1 tot 5) bepaalt hoeveel lagen meedoen: laag 1 is niveau 1, laag 1 en 2 is niveau 2, enzovoort.
  1. Samen aankomen: elke man wacht zo lang dat ram, ladder, ridders en schutters bij jouw muur ongeveer tegelijk zijn (machines 1,5 s eerder, schutters 0,8 s later). De route wordt gemeten met één A*-zoektocht per bestemming (strijd.routeLengte). Meting in tests/veldheer38.mjs: 32 s spreiding zonder plan, 8 s met plan.
  2. Golven met rol: tot 3 verkenners (de snelste) vooraf, de hoofdmacht, een tweede lijn (25%) die later volgt, en een thuiswacht (10 tot 15%, liefst schutters, nooit machines) die achterblijft voor een uitval en de volgende aanval.
  3. Doelkeuze: rood zoekt het zwakste stuk muur of poort van jou (soldaten en torens in de buurt, beschadiging, afstand) en valt daar eerst aan; een deel (flank, 35%) kiest een tweede bres minstens 9 tegels verder. Ladders en torens zetten hun ladder bij de bres. Bij level 4 komt een deel van de jagers via een omweg aan de andere kant van de hut.
  4. Tegenzetten: rood past zijn mengsel aan op jouw leger. Veel schutters bij jou: meer schilden (pijlDekking onder 1) en sluipmoordenaars, minder eigen schutters, een ram extra. Vooral ridders bij jou: meer schutters en vlammenwevers. Alleen soldaten die het level al kent.
  5. Terugtrekken: verliest een groep (minder dan 50% van haar leven over), dan trekken mannen met minder dan 55% leven zich terug naar hun burcht, rusten er uit (dubbel zo snel als jouw soldaten) en komen met minstens drie samen terug.
- Moeilijker over tijd: het niveau stijgt elke 4 aanvallen met één (tot max van het level), en vanaf niveau 3 is elke derde aanval een piek (doel 35% hoger, daarna 30% langere rust). Niveau per level in data/campagne.json onder rood.aanval: level 1 niveau 1 (max 2), level 2 niveau 2, level 3 niveau 3, level 4 niveau 3 met flank 50%, level 5 en 6 en 7 niveau 4, level 8 tot 10 niveau 5. Vrij spel begint op niveau 2.
- De speler krijgt een waarschuwing in het logboek ("Red masses at your south-west wall!") zodat gerichte aanvallen niet vals aanvoelen. Teksten door Claude geschreven.
- Techniek: strijd.js krijgt per krijger een plan (strijd.tak: houdTot, doel, via, terug, groep), tactiek() en terugStap() in denk(), bereikbaar(), routeLengte(), koppelVeld(). stuurLeger geeft het plan alleen bij een echte aanval met een rode heer of een hut (niet bij een uitval of in de proloog). rood.js: piek, rust, thuiswacht, tegenzetten. Het plan wordt niet bewaard: na laden lopen mannen die al onderweg waren op de oude manier verder. sw.js: veldheer.js in KERN.
- Bekend: de timing gaat uit van de gemeten route zonder jouw gebouwen; stuit een groep onderweg op jouw soldaten, dan vechten ze en loopt de timing uit elkaar. Flank werkt alleen als jouw muur twee bressen met minstens 9 tegels afstand heeft. Schutters stoppen op afstand en tellen mee in de timing, maar komen soms later aan. Niets hiervan is op de iPhone gespeeld; alle waarden zijn startwaarden voor de eerste testronde.

## 0.49.0 (stap 39): steenwachter en level 6 De Reuzenrug
- Nieuw: steenwachter (mystieke kazerne, 40 goud + 30 steen + 6 koper, 2 boeren). Reus van steen: 300 leven, schade 13, traag (1,1), pijlen doen maar een kwart. Neemt twee legerplekken in (`legerPlekken`), kan niet via ladders klimmen (`nietKlimmen`). Bijlridder doet 1,5 keer zoveel schade tegen hem (`bonusTegen`). Rood koopt hem nog niet (gewicht 0).
- Legermaximum telt nu plekken in plaats van soldaten (leger.plekken()); de bovenbalk toont "Army places".
- Nieuw doeltype C (js/loodsen.js): level 6 De Reuzenrug is speelbaar. Slecht twee bouwloodsen van Lambrecht (OBJECT.LOODS, eigenaar rood, 360 leven) buiten zijn muren. Plekken volgen uit de kaart (twee flanken, 11 tegels van rood) en blijven na herladen gelijk; wat gevallen is blijft gevallen en wordt niet herbouwd (strijd.js: roodWeg alleen voor het oorspronkelijke kasteel).
- Druk: vanaf 150 s een golf, daarna elke 100 s, steeds groter (3 + 1 per golf, hooguit 9), rammen vanaf golf 3 en een katapult vanaf golf 5. Valt er een loods, dan komen de golven 1,6 keer zo traag en 40 procent kleiner. Beide weg is winst, een gevallen koning verlies.
- Beloning van level 6: steenwachter (beschikbaar vanaf level 7 en in vrij spel). Teksten van Lambrecht en de uitleg zijn door Claude geschreven.
- Test: tests/ronde39.mjs. Aangepast: test_stap17 (11 menuknoppen), versietests.

## 0.49.1: level 5 moeilijker en de veldheer repareert zich in grote levels
- Aanleiding (Karel, 14 november, level Stillwater): de troepen kwamen niet goed samen aan, het level was te makkelijk, rood mocht vanaf het begin meer troepen sturen en er moesten veel meer soldaten in het kasteel zijn.
- Oorzaak 1, ladders te laat: de ladderdrager zoekt een vrij vakje naast de muur. Rammen en ridders die al onderweg waren hadden die vakjes als bestemming gereserveerd, dus de drager vond niets, gaf drie keer op en bleef staan tot de ram de bres had geslagen (in de test 25 seconden te laat). Nu telt voor de ladder alleen wie er echt staat (strijd.js, plekRond met fysiek = true).
- Oorzaak 2, timing: de veldheer mat de route één keer voor het eerste mannetje en paste die verhouding op iedereen toe. Bij een gracht en ringmuren loopt wie binnen de muren begint een heel andere weg. Nu wordt de route van elk mannetje zelf gemeten (veldheer.js, één zoektocht per beginvak en bestemming). Meting in level 5 met een ringmuur: ram, ladders en ridders binnen ongeveer 5 s van elkaar (eerder 30 s); schutters ongeveer 5 s later en de tweede lijn bewust 22 s later.
- Level 5 (campagne.json, rood): eerste aanval na 150 s (was 200), tempo 130 (was 100), 10 wachters op de muren (was 4), eerste aanval 9 man in plaats van 5 (doelBegin 9, doelPerAanval 2,5, doelMax 30, begin met 140 goud), thuiswacht 20%. Nieuw in modus.js: rood kan begin, doelBegin, doelPerAanval en doelMax per level zetten.
- Bekend: alle waarden zijn schattingen; niet op de iPhone gespeeld. De tweede aanval en later zijn niet gemeten met een spelende speler.

## 0.49.2: level 6 met veel meer troepen, in vaste golven
- De druk in level 6 is nu een vast draaiboek (`druk.golven` in campagne.json, uitgelezen door js/loodsen.js) in plaats van een formule. Zes golven, oplopend tot 25 man: scouts (6, na 150 s), vanguard (8), ram column (11), axe knights (15), siege train (20, met katapult en kruisbogen), whole host (25, met toren). Wachttijden 100, 100, 110, 120, 130 en 150 s; de laatste golf blijft terugkomen.
- Twintig seconden voor elke golf komt een waarschuwing van de verkenners.
- Valt er een loods, dan zijn de golven 40% kleiner en komen ze 1,6 keer zo laat.
- Alle getallen zijn schattingen en door Claude gekozen; nog niet op de iPhone gespeeld.

## 0.49.3: lijfwachten van de rode heer (level 5)
- Wens van Karel (14 november): in Stillwater lopen twee zwaardvechters achter de rode heer aan als lijfwacht.
- Nieuw in campagne.json bij `rood`: `lijfwacht: { soort, aantal }` (hooguit 6), verwerkt in modus.js. Level 5 heeft twee zwaardvechters.
- Gedrag (strijd.js, `lijfwachtDenk`): ze staan bij de start naast de heer, lopen mee als hij over zijn binnenplein loopt (meestal binnen 3 tegels), en vallen aan wie binnen 7 tegels van de heer komt. Valt de heer, dan verdedigen ze de burcht. Ze doen niet mee aan aanvallen en tellen niet als aanvallers. Ze worden bij opnieuw beginnen of laden vers aangemaakt (hun leven wordt niet bewaard). API: `strijd.lijfwachten()` en `strijd.roodKoning()`.
- Test: tests/lijfwacht39.mjs (9 punten). Niet op de iPhone gezien: of twee zwaardvechters naast de heer er goed uitzien en de tegels van het binnenplein niet te vol worden.

## 0.51.1 (eerder 0.49.4 en 0.50.6 genoemd): vrijere rode koning, torens van twee, hoofdkasteel van vijf, rustiger Stillwater, meer soldaten per level
- Rode koning (strijd.js, `koningDenk`): zwerft veel verder (zwerfStraal 22 tegels, in economie.json bij de koning), loopt om zijn kasteel heen en af en toe over eigen muren, torens en het dak van zijn kasteel. Is er onraad (soldaten van jou binnen alarmAfstand 9 van zijn burcht of van hem, een beschadigde burcht, of hij zelf gewond), dan loopt hij meteen terug naar zijn hoofdkasteel. Op een muur die onraad merkt, gaat hij eerst naar beneden.
- Torens (leger.js): in een toren (ook wachttoren) passen altijd twee soldaten; ze staan dan naast elkaar.
- Hoofdkasteel (wegvinden.js, leger.js): het hoofdkasteel van jou en van rood is te beklimmen; er passen samen 5 soldaten op het dak (een per tegel van de ring). Rood zet er zelf nog niemand neer.
- Stillwater (campagne.json level 5): tien aanvallen die oplopen van 4 naar 16 man (doelBegin 4, doelPerAanval 1,35, doelMax 16), geen piekaanvallen meer (`piekElke: 0`, nu per level in te stellen via veldheer.js), en tweemaal zoveel tijd tussen de aanvallen (tempo 130 naar 65, ongeveer 154 s). Na de tiende aanval blijft de aanval van 16 terugkomen.
- Legermaximum per level (`rood.legerMax`, modus.js): level 0 tot 4 blijft 40; level 5 tot 7 wordt 60; level 8 tot 10 wordt 80.
- Tests: koning40, torens40, stillwater40 nieuw; koning, lijfwacht39 (alle binnen 14 tegels, 70% binnen 8) en level5_39 aangepast.
- Aannames (Claude): wachttoren ook twee; alle zwerfgetallen en percentages muur zijn schattingen; level 8 valt onder 80 (Karel noemde 8 twee keer); de rode koning stapt zelf nog niet op het dak van zijn hoofdkasteel als hij daar plek heeft; niet op de iPhone gespeeld.
- Level 1 (Witherheath) is pas open na het winnen van de proloog (`isOpen` in modus.js); eerder mocht je de proloog overslaan. Tests campagne30 en menu19 aangepast.
## 0.50.0: nieuwe titel Aldervale, logo, knoppen en app icoon
- De game heet nu Aldervale, met de ondertitel Banners of the Vale (besluit van Karel, 14 november). Aangepast in index.html (titel, apple-mobile-web-app-title, instellingen, draai-melding) en manifest.webmanifest (name, short_name, description).
- Nieuw logo linksboven op het beginscherm (`beelden/titel/logo.webp`, door Karel gemaakt met Gemini). De ondertitel staat als echte tekst op het lint (`#titel-ondertitel`), zodat de letters niet fout kunnen gaan.
- Nieuwe knoppen Campaign, Free play en Continue: lege houten platen (`beelden/titel/knop_*.webp`) met de tekst door de code erop. Campaign is blauw met goud, Continue hout met goud, Free play hout met ijzer.
- Nieuw app icoon (banier met elzenblad op donkerblauw) in icons/icon-180, -192 en -512. Het maskable icoon gebruikt hetzelfde plaatje.
- sw.js: vier nieuwe bestanden in KERN, versie opgehoogd.
- Bekend: een geïnstalleerde app op het beginscherm toont het oude icoon en de oude naam tot je hem verwijdert en opnieuw toevoegt. Het blad op de banier lijkt meer op een berken of esdoornblad dan op een els. De schaduw rond de letters heeft een zwakke rode rand door de magenta achtergrond.

## 0.50.1: vlaggen wapperen, ondertitel past, knoppen gelijk, tagline weg
- Op het beginscherm wapperen de vlaggen van het schilderij rustig in de wind (nieuw: js/vlaggen.js, canvas `#titel-vlaggen`). De achtergrond `beelden/startscherm.webp` is nu zonder vlaggen; acht vlaggen staan als losse plaatjes in `beelden/titel/vlaggen/`. Wimpels golven op en neer, de grote banier waait van de paal weg. Duur van een golf 5 tot 7 seconden. Bij "minder beweging" (iOS-instelling) staan ze stil. De animatie stopt als het beginscherm dicht is of de levelkaart open staat.
- De ondertitel Banners of the Vale schaalt nu mee met het logo en blijft binnen het lint.
- Campaign, Continue en Free play zijn even groot.
- De zin "Build your keep, lead your people and break the walls of the red lord." is weg.
- Bekend: de vlaggen zijn met een script uit het origineel geknipt (staartjes en randen kunnen op sommige schermen een fractie afwijken). De grote banier laat onderaan, waar hij over de heuvel hangt, een vage vlek in de achtergrond zien als hij wegwaait. Op een echte iPhone nog niet bekeken; de kosten voor de batterij zijn niet gemeten.

## 0.50.2: Continue bovenaan
- Op het beginscherm staat Continue boven Campaign en Free play zodra er een bewaard spel is (wens van Karel, 15 november). Zonder bewaard spel is de volgorde Campaign, Free play.

## 0.50.3: lint onder de titel even breed als ALDERVALE
- Naar Karels wens (15 november) is het lint met Banners of the Vale nu even breed als het woord ALDERVALE. In logo.webp is het lint opnieuw opgebouwd: de uiteinden met staart en krul zijn ongewijzigd, het midden is uitgerekt. De ondertitel is groter en staat gecentreerd op het lint.

## 0.50.4: ondertitel iets lager op het lint
- De tekst Banners of the Vale stond te hoog en raakte de gouden rand boven het lint (melding van Karel, 15 november). Nu staat hij in het midden van het blauwe vlak.

## 0.50.5: grotere knoppen, Continue altijd zichtbaar
- Campaign, Free play en Continue zijn groter (zo breed als de titel en het lint, 281 bij 63 px op 844 breed) en staan 16 px lager onder het logo (wens van Karel, 15 november).
- Continue staat altijd bovenaan. Zonder bewaard spel is hij vaag (38% dekking) en niet in te drukken (`disabled`); met bewaard spel normaal. tests/menu19.mjs controleert dat nu zo.
- Logo: bijna doorzichtige ruis (alfa onder 24) uit logo.webp gehaald; op Karels iPhone was een vage rechthoek rond het logo zichtbaar.
- Bekend: of de vage rechthoek hiermee weg is, is op de iPhone nog niet gezien.
- Lijfwachten lopen ook onderweg een nieuwe route naar de heer als die meer dan 5 tegels weg is (strijd.js `lijfwachtDenk`).
- Broeder Ludolf in level 5 (nieuw: js/gevangene.js, `gevangene` bij het level in campagne.json): een stenen cel op het binnenplein van rood (OBJECT.CEL = 30, decor, blokkeert de tegel) met een monnik in bruine pij achter ijzeren tralies, een deur met slot, stro, een emmer en een ketting. Valt de rode heer, dan staat de cel open (OBJECT.CEL_OPEN = 31: deur open, tralies weg, geen monnik). Bartholt wijst er na 6 seconden op. Plaatjes: `tekenCel` in kunst.js, `dorp.cel` en `dorp.cel_open` in assets.json. Test: tests/cel40.mjs (8 punten). Nog niet: Ludolf die zelf naar buiten loopt, en niet op de iPhone gezien (het plaatje is klein).

## 0.51.0: verhaalbeeld voor elk level
- Nieuw: bij het starten van level 1 tot en met 10 (niet de proloog, niet bij doorgaan met een bewaard spel) komt eerst een schilderij in beeld, altijd 12 seconden, met onderin maximaal vier zinnen verhaal en een dunne voortgangsbalk. Daarna volgt de gewone briefing.
- Geen overslaan. Het spel staat stil zolang het beeld er is.
- data/campagne.json: per level de velden "beeld" (beelden/verhaal/levelNN.webp) en "verhaal" (tekst). Ontbreekt het bestand, dan staat de tekst op een donkere achtergrond.
- Beelden nog niet geleverd: toevoegen aan KERN in sw.js zodra ze in beelden/verhaal/ staan (anders mislukt de installatie van de offline cache bij een ontbrekend bestand).
- ui.js: toonVerhaalbeeld(). main.js: vlag beeldOpen. index.html en css/stijl.css: #verhaalbeeld.

## 0.52.0: tutorial stap voor stap, levendig dorp, 80 vijanden
- Tutorial (nieuw: js/gids.js): geen klok meer. Elke les begint met een kaartje van Bartholt met een knop ("Let's begin", "Start lesson"), de speler bepaalt het tempo. Daarna wijst een pulserende ring de volgende knop aan (hamer, groep, bouwknop, Place, zwaard, soldaat) met één korte zin erbij. Een les is pas af als de speler het echt doet; dan volgt een kaartje met "Next lesson". Na 20 seconden zonder tik klopt de ring harder. De oude timers (6 s, 9 s, 15 minuten) zijn weg. Teksten zijn korter. Alle Engelse teksten zijn door Claude geschreven: nalezen.
- Levendige kaart (kaart.js `FEEST`, `FEEST_GROND`, `FEEST_DORPEN`): een groot dorp ten oosten met kerk (nieuw: OBJECT.KERK = 32, `tekenKerk`), marktplein met put, tenten en vlaggen, en zes gehuchten met platgetreden pleintjes, plus wegen. Het gebied van 14 tegels rond je burcht blijft vrij om te bouwen.
- Rondlopende figuren (nieuw: js/figuranten.js): ongeveer 60 dorpelingen, kinderen en een priester lopen bij hun dorp rond; Wessel en Bartholt wandelen bij de burcht. Nieuwe eenheidsplaatjes (SOORT 23 tot 30, heren.js `burger`). In de avond verdwijnen ze. Karel zelf (je koning) loopt niet rond.
- Nacht van de proloog: één klap van 80 vijanden (70% ridders, 30% boogschutters) in plaats van een kleine golf met versterking. Je hebt geen kans, de scène volgt na 4 minuten of onder 40% burcht. strijd.js: maximum aantal vijanden in de proloog 90 (anders 60).
- Tests: tests/proloog40.mjs (16 punten), tests/proloog35.mjs aangepast (41 punten).

## 0.53.0: groot tutorialkasteel met vier ringen, Karel en de gast lopen rond
- Het kasteel in de proloog heeft vier muurringen (maat 5, 9, 13 en 17; `eigenRingen` in data/kaarten.json, recept aldervale). Alle poorten liggen aan de oostkant op één lijn: de weg naar het grote dorp. Tussen de ringen staan huizen, hutten, hooibergen, vaten en tenten (kaart.js, bij `eigenMuur`), met lege stroken om te lopen en te bouwen.
- Wachters op de muren: 12 schutters en ridders staan vanaf het begin op de vier ringen (proloog.js `zetWachters`). De lessen tellen nu wat erbij komt (soldaten en soldaten op de muur t.o.v. het begin van de les), dus de wachters tellen niet mee. 's Nachts vechten ze mee.
- Ongeveer 140 figuranten: ook tussen de ringen lopen dorpelingen en kinderen rond (figuranten.js).
- Karel (je koning) en Lord Reinout (de gast) lopen nu rond bij de burcht. Nieuw: `leger.wandel(e, x, y)`, een wandeling die niet telt als bevel van de speler. Karel loopt alleen als hij niet is geselecteerd en niet op de muur staat.
- Bij de aanval ('s nachts) rennen alle figuranten, dus ook Wessel en Bartholt, terug naar de burcht en verdwijnen daar naar binnen (figuranten.js `vlucht`). Wie geen weg meer vindt (bijvoorbeeld door vijanden in de poort) duikt na drie pogingen onder; na 70 seconden zijn ze er sowieso niet meer. Wessel liep al vrij rond overdag (hij is een van de figuranten).
- Nog niet op de iPhone gezien: prestaties met 140 figuren en 80 vijanden (headless ruw 60 fps).
- Tests: proloog40.mjs (20 punten), proloog35.mjs (41).

## 0.54.0: bloed, klappen en vermoorde burgers
- Bloed (strijd.js `bloed`, tekenaar.js): bij elke treffer op een eenheid vliegen rode spettertjes weg die vallen; bij een dode meer spetters en een bloedplas op de grond die na ongeveer 24 seconden vervaagt. Maximum aantal effecten van 80 naar 260.
- Vechtanimatie: een soldaat die slaat springt even naar voren (3 px), en bij een klap van dichtbij komt een lichtflits tussen de twee. De bestaande slagpose (sla en schiet) blijft.
- Burgers worden vermoord (nieuw: js/slachting.js, `economie.dodeBoer`): komt een aanvaller binnen 1,5 tegel van een boer van de speler (rondlopend of aan het werk), dan slaat hij hem dood: bloed, een lijk, en de boer verdwijnt uit je volk (een gebouw waar hij werkte wacht op een nieuwe boer). Boeren binnen 6 tegels van een aanvaller rennen naar je burcht. Rood heeft geen zichtbare burgers (zijn economie is een getal), dus de speler kan geen burgers van rood doden.
- Proloog: tijdens de vlucht naar de burcht slaat de overmacht de dorpelingen dood (figuranten.js). In de test sneuvelden 35 van ongeveer 108 en 4 van de 4 boeren. Wessel en Bartholt ontkomen (het verhaal heeft ze nodig).
- Aanname: kans 45 tot 50% per ronde bij 1,4 tot 1,5 tegel afstand; geschatte getallen, niet op de iPhone gezien.
- Test: tests/gevecht40.mjs.

## 0.55.0: rood groeit mee (gebouwen, burgers, wachters, sterkere aanvallen)
- Nieuw: js/roodgroei.js. Hoe langer je wacht, hoe sterker de rode heer: elke 60 tot 87 seconden (per level) komt er een stap bij, tot een maximum. Elke stap: een nieuw gebouw van rood vlak bij zijn dorp (huis, hut, houthakkershut of boomgaard; nooit in de weg van zijn poorten; het herbouwt hij zelf als jij het sloopt), burgers die bij hun huis rondlopen, om de stap een extra wachter op zijn muur (vanaf de andere kant van dezelfde muur), en zijn aanvalsdoel stijgt (`doelBonus`). Houthakkershutten en boomgaarden geven hem ook meer inkomen.
- Schaal per level (aanname van Claude, standaard, per level te overschrijven met `rood.groei` in campagne.json): elke = 90 min 3 per level seconden, max = 6 plus 2 per level stappen, doelPerStap = 0,2 plus 0,06 per level, extra wachters hooguit 1 plus een per twee levels, burgers hooguit 6 plus 2 per level. Vrij spel telt als level 3. Level 1: 8 stappen, hooguit +2,1 doel. Level 6: 18 stappen, hooguit +10 doel. Level 5 (Stillwater) blijft rustig: `groei: { doelPerStap: 0.15, max: 8 }` (+1,2 doel), zodat het bij maximaal 16 man blijft.
- Een melding bij de eerste stap legt het uit: "Red is growing...". Tekst van Claude.
- De groei wordt bewaard (rood.bewaar `g`) en bij opnieuw beginnen teruggezet (`rood.herstel`).
- Jouw soldaten doden burgers van rood als ze erlangs komen (slachting.js): bloed en lijk; burgers rennen weg naar zijn burcht als je soldaten binnen 6 tegels komen.
- Nieuwe API in strijd.js: `zetRoodBouw`, `haalRoodBouwWeg`, `aantalExtraWachters`, `voegExtraWachterToe`. Wachter-nummers vanaf het aantal routes zijn extra wachters (worden niet bewaard, de groei zet ze terug, een per 45 seconden).
- Niet gedaan: rood bouwt geen kazernes of muren erbij; zijn nieuwe burgers werken niet echt (ze lopen alleen rond).
- Test: tests/groei41.mjs (12 punten).

## 0.56.0: bouwveld en lessen over je volk (proloog)

Op Karels feedback (tutorial): bouwen kon bijna nergens, het grasveld linksboven was te ver van de burcht.

- **Bouwveld in het westen** (links boven op het scherm): open gras buiten de buitenste muur met rotsen (voor de steengroeve) en een groepje bomen (houthakker), bereikbaar via nieuwe westpoorten in alle vier de ringen en een weg. Kaartgegevens: `bouwveld` in data/kaarten.json (aldervale), code in kaart.js (5e).
- **Geen bouwafstand in de proloog**: `bouwStraal` 0 (in de gewone levels blijft 14).
- **Gouden bouwplek**: bij elke bouwles een pulserende gouden ruit op de kaart met label ("Woodcutter here"). De camera springt bij "Start lesson" naar de plek; staat de plek buiten beeld, dan een pijl aan de rand. De plek wordt per les gezocht bij een ankerpunt (proloog.js `zoekPlek`) en schuift mee als hij bezet raakt.
- **Uitleg per gebouw**: wat de houthakker, steengroeve, boomgaard, woning en kazerne doen en kosten.
- **Twee nieuwe lessen** (nu 10 in totaal): "See your people" (paneel achter de buidel: boeren, werk, ruimte) en "Set the taxes" (belasting, populariteit, vertrekkende boeren). De gids licht de knoppen uit; de les is af als het paneel gelezen en gesloten is en een belastingstand gekozen.
- **Bugfix**: na een klare les gaat de bouwstand uit (een extra tik zette anders nog een hut). De gids kiest het juiste bouwwerk als er een ander aan staat.
- Tests: proloog42 (nieuw, bouwt met echte tikken op de plekken, werkers lopen naar het veld, economielessen), proloog35 (10 lessen), proloog40 (acht poorten, gast los van toeval).
- Alle teksten van de gids zijn door Claude geschreven en moeten nagelezen worden.
- Ook de lessen "send a soldier" en "put a soldier on the wall" hebben een gouden plek ("Send him here", "Wall here"). Test: proloog35 (52 punten). Volledige reeks: alleen de bekende fouten (campagne30, verhaal31, hut36, bouwstraal38).

## 0.56.1: opleiden in de tutorial wees de verkeerde knop, gids bleef op het titelscherm staan
- Les "Train two soldiers": de gids wees het zwaard aan, maar dat opent alleen de selectiebalk; soldaten leid je op door je kazerne op de kaart aan te tikken. Nu staat er een gouden plek "Barracks" op de kazerne, daarna wijst de gids de opleidknop aan.
- De gids (ring, zin, gouden plek, kaartje) verdwijnt nu zolang er een beeldvullend scherm open is (titel, menu, verhaal, briefing, uitslag, logboek, instellingen) en komt daarna terug.
- Tests: proloog35 (57 punten).

## 0.56.2: voorraadkamer in de tutorial, muurles herkent de soldaat
- Nieuwe les "Build a Storehouse" (na het huis, 11 lessen in totaal) met gouden plek op het bouwveld en uitleg: werkers brengen hout, steen en voedsel erheen, 150 van elk, tikken om overschot te verkopen.
- Les "Put a soldier on the wall": telde niet als af als de speler een groep koos waar de wachters op de muur in zaten, of als de soldaat nog onderweg was. Nu tellen de wachters (herkend aan `e.wachter` en hun posten) nooit mee, en een soldaat van de speler telt zodra hij op de muur staat of er heen loopt (zijn doel ligt op de muurlaag).
- Tests: proloog35 (59 punten, ook "wachters verschuiven telt niet" en "gemengde groep telt wel"), proloog42 (23).

## 0.57.0: Bartholt gaat mee naar de plek van de les
- Bij "Start lesson" verschijnt Bartholt (in een rookwolkje) naast de gouden bouwplek en blijft daar staan; de camera springt erheen. Bij lessen zonder plek (je volk, belasting) staat hij bij de burcht. Het label op de gouden plek heeft zijn portretje.
- Nieuw effect `rook` (strijd.js, tekenaar.js); `figuranten.leid(plek)` en `laatLos()`.
- Test: proloog42 (24 punten, Bartholt staat bij het bouwveld).

## 0.58.0: het leger van Ottger marcheert aan
- In de nacht verschijnt een leger van 100 aan de oostrand: 14 soorten, ook rammen, katapulten, belegeringstorens en ladderdragers. Het marcheert naar een plek buiten de oostelijke poort en wacht daar (`stuurLeger` optie `houd`, `laatOpmarsLos`, `opmarsStand` in strijd.js).
- Terwijl ze wachten volgt een les in vier stappen: boogschutters kiezen, naar de muur bij de poort sturen, ridders kiezen, achter de poort zetten. Bartholt legt elke stap uit, de gids wijst de knoppen en de gouden plek aan (`NACHT_TAKEN` in proloog.js, nieuwe gidssoorten 'kies' en 'stuur').
- Na de laatste stap (of na 150 seconden) gaan de poorten open en stroomt het leger naar binnen.
- Test: proloog43 (22 punten). Andere tests niet opnieuw gedraaid.

## 0.58.1: nachtles soepeler
- De lessen over je leger tellen nu ruimer: elk stuk muur telt voor de boogschutters, de plek bij de poort mag 6 tegels ernaast liggen, en heeft de speler het gevraagde soort niet, dan telt elke soldaat van hem.

## 0.58.2: wachtpost-fix en uitleg van het oog
- Een soldaat die je zelf traint en op een muurpost zet, telde als wachter (hij stond bij een post) en dus niet voor de laatste dagles. Nu zijn alleen de soldaten die bij het begin al op de muur stonden wachters.
- Eerste bevel op de grond (les "Send a soldier"): Bartholt legt eerst het oog uit (muren doorzichtig), de gids wijst het oog aan; daarna pas soldaat en gouden plek. Staat het oog al aan, dan wordt het niet opnieuw gevraagd.
- Nachtles: bij het kiezen telt de groep ook de wachters mee (anders ging les 3 te snel door).
- Tests: proloog35 (62), proloog43 (22, stabieler).

## 0.58.3: gidszin niet over het taaklabel
- Valt de zin van de gids over het taaklabel rechtsboven (zoals bij het oog op een iPhone met veilige randen), dan schuift hij eronder.

## 0.58.4: nachtles strenger, keuzehint weg
- Nachtles 2 en 4 tellen alleen een bevel dat de speler in die les geeft, naar de gouden plek (binnen 6 tegels; bij de muurles op de muur). Soldaten die al op een muur stonden tellen niet meer.
- Na een les met een bevel (dag en nacht) en bij het begin van de nacht is er niemand meer gekozen: de melding "soldier selected" linksonder verdwijnt.
- Test: proloog43 (25 punten, ook een bevel naar een andere muur telt niet).

## 0.58.5: 20 seconden vrij na de dagles
- Na de laatste dagles blijft het nog 20 seconden dag ("The feast goes on"), daarna komt Bartholts avondbericht, 20 seconden schemering en de nacht.

## 0.59.0: gesprekken tussen de dagloessen
- Na les 4 (huis): Wessel en Karel over zijn negende verjaardag. Na les 8 (kazerne): Reinout vraagt Karel uit over de wacht bij de oostpoort. Na les 11: Wessel met de valkenveer van Reinout, Karel roept ze naar het feest. Daarna 20 s vrij, 20 s schemering, nacht.
- Kaartje van de gids kan een portret tonen (`gids.kaart({ portret })`), `GESPREKKEN` en `toonGesprek` in proloog.js. Teksten door Claude geschreven, na te lezen.
- Tests: proloog35 (67), proloog42 (25).

## 0.59.1: bevel-lessen stap voor stap, leger aan de rand
- Les "Send a soldier": eerst wijst de gouden plek je nieuwste soldaat aan ("Tap this soldier"), dan het oog, dan de plek. Muurles: eerst de soldaat, dan het stuk muur.
- Muurles: elk bevel naar een stuk muur telt (ook een wachter verplaatsen).
- Gidszin schuift boven de legerhint linksonder als die elkaar raken.
- Het leger van Ottger begint helemaal aan de oostrand (groepjes langs de rand) en loopt aan op 55% snelheid; bij de storm weer gewone snelheid (`traag` in stuurLeger).
- Tests: proloog35 (68), proloog43 (25).
## 0.59.2: verhaalbeeld ook voor de proloog
- data/campagne.json: level 0 krijgt "beeld" (beelden/verhaal/level00.webp) en "verhaal". Zonder bestand staat de tekst op een donkere achtergrond. De proloog toont dus 12 seconden het beeld voor de briefing van Bartholt.

## 0.59.3: de elf verhaalbeelden
- beelden/verhaal/level00.webp tot en met level10.webp (Gemini, 1024 x 434, samen ongeveer 650 KB) en in KERN van sw.js.
- Tekst level 1: "Karel has put on the black band" (de rouwband komt pas na de proloog).

## 0.59.4: grondles en muurles strenger, oog eerst
- Grondles ("Send a soldier"): volgorde nieuwe soldaat, oog, dan pas de gouden plek. Alleen een bevel op de grond binnen 4 tegels van de plek telt; een soldaat op de muur zetten telt niet meer.
- Muurles: alleen een bevel in die les naar een stuk muur telt (een soldaat die er al stond niet).
- Met het oog aan gaat een tik naar de grond, behalve als je de muur zelf aantikt (main.js). Zonder deze regel ging een tik op de gouden plek achter een muur naar de muurtop.
- `window.spel.gids` voor tests. proloog35 (72 punten) wacht op het verhaalbeeld.

## 0.60.0: hinderlaag in de pas van Sevenwinds (level 2)
- De eerste keer dat een soldaat van de speler binnen 7 tegels van het midden van de pas komt, maakt de rotswand aan beide kanten 4 nissen en staan daar 4 boogschutters van Mechteld. Ze blijven staan, schieten op wat binnen bereik komt (2 tegels extra bereik, zoals op een muur) en lopen er niet achteraan. Mechteld zegt erbij: "Did you think my pass was empty, King Karel? Every rock here has eyes." (door Claude geschreven).
- Nieuw: js/hinderlaag.js, `strijd.hinderlaag(sleutel, vak)`, `hinderlaag` in data/campagne.json bij level 2. Niet bewaard: na herladen kan hij nog een keer komen.
- Test: hinderlaag44 (10 punten).

## 0.59.4: verhaalbeeld 20 seconden, zandloper, ook via de levelkaart
- Het verhaalbeeld staat nu 20 seconden in beeld (CONFIG.verhaalbeeldSeconden) met linksonder een draaiend zandlopertje, zodat het lijkt of het level laadt.
- Kies je een level op de levelkaart, dan komt het beeld ook als je daar al een bewaard spel hebt of in dat level zit. Via Continue (zonder kaart) gaat het spel direct door.
- Test: tests/beeld59.mjs (10 checks).

## 0.60.1: eerst 10 seconden beleg, dan gaat de poort open
- Na de nachtles (of na 150 s) valt het leger aan, maar de poorten blijven 10 seconden dicht ("Hold the walls!"). Daarna gaat de poort van binnenuit open. Test proloog43 (27).

## 0.61.0: garnizoen, logboekles, koning niet onder de helft, ontvoering te paard
- Aldervale begint met ongeveer 40 soldaten (wachters op de muur plus ridders, schutters, zwaardvechters en bijlridders op de binnenpleinen). Die lopen overdag rond (figuranten.js) en tellen als wachter. legerMax in de proloog 80.
- Nieuwe laatste dagles 12 "Read your messages": de gids wijst Bartholts portret linksboven aan; open en weer dicht = klaar. Het laatste gesprek komt daarna.
- Karel zakt in de proloog nooit onder de helft van zijn leven (strijd.js en een controle in proloog.js).
- Einde van de nacht: eerst de ontvoering (8 s). Een ruiter in het zwart met zwarte banier en fakkel galoppeert met Wessel van de burcht door de oostpoorten naar buiten (effect `ruiter`, getekend in tekenaar.js). Daarna de scènekaarten.
- Tests: proloog35 (78), proloog42 (25), proloog43 (27), proloog40 (22).

## 0.61.1: Bartholt meldt het verraad
- Als de poort van binnenuit opengaat zegt Bartholt: "Treason, Sire! We have been betrayed. Someone opened the gate from the inside!" (door Claude geschreven). Test proloog43 (28).

## 0.62.0: poorten open en dicht, 150 tegen ongeveer 80, langer einde
- Poorten: tik je eigen poort aan (zonder gekozen soldaten) om hem dicht of open te doen. Een dichte poort laat niemand door, ook je eigen soldaten niet (wegvinden.js `zetPoortDicht`, main.js `poortOnder`). Na het verraad in de proloog zitten de poorten vast open.
- Nachtles 5 "Close the outer gates": beide buitenste poorten (oost en west) dicht. Proloog43 (33 punten) controleert ook dat je soldaten dan niet meer naar buiten kunnen.
- Leger van Ottger 150 (MAX_VIJANDEN_PROLOOG 200); Aldervale begint met ongeveer 80 soldaten (legerMax 120). Beleg 20 s voor de poort opengaat, nacht 5 minuten.
- Gedetailleerdere zwarte ruiter (tekenRuiter in tekenaar.js): paard met manen, oor, teugels, dekkleed met rode zoom, ruiter met harnas, helm, pluim, wapperende mantel, lans met zwarte banier en fakkel; Wessel met armen en benen.
- Langere slotscène: 13 kaarten, Karel woedend, wil zijn zoon terughalen, vraagt naar Reinout (door Claude geschreven).
- Logboekbericht van Bartholt bij het begin van de proloog: eerst houthakker, voorraadkamer, huis en boomgaard.

## 0.62.1: herstel config.js
- Bij het ophogen naar 0.62.0 veranderde een te ruime zoekopdracht ook het kaartzaad (20261110) in "20.62.00": het spel startte niet. Hersteld. Versies worden voortaan alleen met letterlijke punten vervangen en alle JS-bestanden daarna op syntax gecontroleerd.

## 0.63.0: valhek gaat zichtbaar open en dicht, hoofdkasteel alleen via de deur
- Poorten hebben 9 beelden van het valhek (dicht tot open). Het hek schuift in ruim 2 seconden omhoog en iets sneller omlaag; open zie je een lichte doorgang. Jouw poort staat open tenzij je hem dichtdeed; een poort van rood gaat open als er een rode soldaat vlak bij is (kunst.js `tekenPoort`, tekenaar.js `zetHekDoel`, main.js).
- Op het hoofdkasteel kom je alleen via de deurtegel (midden aan de rechterkant, start x + 1); de andere tegels van de burcht zijn geen opgang meer (wegvinden.js).
- Test poort45 (2 punten plus screenshots); koning40, torens40 en proloog43 groen.

## 0.63.1: poortles alleen de oostpoort
- Nachtles 5 heet nu "Close the east gate": alleen de buitenste poort aan de oostkant, waar het leger staat, moet dicht. De westpoort blijft open. Test proloog43 (32).

## 0.63.2: economiepaneel past altijd op het scherm
- Het paneel achter de buidel is nooit hoger dan het scherm: de uitleg in het midden scrolt (`#volk-scroll`), de grondstoffen, Tax en de knoppen blijven altijd zichtbaar. De hint over gekozen soldaten verdwijnt zolang dit paneel of het handelpaneel open is.
- Sterkte van rood afgerond op één decimaal (was 3.78000000000002).

## 0.64.0: klimmen alleen via een open poort, rode koning schuilt in zijn burcht
- Muren en torens op kan in de hele game alleen nog via een poort die open is (en het hoofdkasteel via zijn deur). Torens en wachttorens zijn geen opgang meer; je loopt er wel overheen. Een dichte poort is geen opgang. Melding als het niet kan: "They can only climb up through an open gate: build a gate in this wall, or open it." (wegvinden.js, leger.js, main.js).
- De rode koning vlucht bij onraad naar het dak van zijn hoofdkasteel (via de deur, achter zijn binnenmuren) en blijft daar nog 25 seconden na het gevaar. Op het dak slaat hij alleen wie binnen zijn bereik komt (strijd.js `koningDenk`).
- Test klim46 (7); torens40 aangepast (toren met poort); gevecht40 zet de opmars direct op zijn plek (`strijd.opmarsDirect`).

## 0.65.0: torenplekken, 40 soldaten per kazerne, Apples, tweehandig zwaard, nieuwe zagerij, hinderlaag bij opnieuw
- Torens: de duurdere (12 steen) heet nu Watchtower en heeft 7 plekken, de goedkopere (8 steen) heet Tower en heeft 3 plekken. Alleen de namen in beeld wisselen; de sleutels `toren` en `wachttoren` blijven (anders raken bewaarde spelstanden stuk). De plekken staan in data/economie.json onder `torenPlekken`; boven op de toren staan de soldaten in een kring (leger.js `schikOpTorens`).
- Legerplafond: elke kazerne en elke magiertoren van jou geeft plek aan 40 soldaten (`legerPerKazerne`, economie.json). Het plafond is het kleinste van 40 maal het aantal van die gebouwen en `legerMax` van het level (levels 1 tot 4: 40, 5 tot 7: 60, 8 tot 10: 80). Is het vol, dan zegt het kazernepaneel: "your army is full (40 places). Each barracks holds 40: build another barracks". Sloop je een kazerne, dan blijven de soldaten leven; je kunt dan pas weer opleiden onder het plafond. De proloog heeft de regel niet (het garnizoen staat er al). De koning telt mee als een plek. Alleen voor jou, niet voor rood.
- Food heet in beeld Apples (grondstofnaam, voorraadkamer, handelpaneel, lessen van Bartholt). Brood blijft Bread. De algemene meldingen over eten ("the food has run out", het woord food in de populariteit) gaan over brood en appels samen en blijven zo.
- De koning (Karel) vecht met een dik tweehandig zwaard en heeft geen schild meer: brede kling met bloedgeul, brede pareerstang, lange greep, beide handen erop (heren.js `koning`). Geldt ook voor de rode koning in vrij spel.
- Nieuw gebouw: de zagerij is niet meer hetzelfde huisje als de voorraadkamer maar een open houten schuur met stammen, een stam op schragen met zaagraam, planken, zaagsel en een rondzaagblad (kunst.js `tekenZagerij`).
- Fix: level 2 Sevenwinds: na "Start over" gaat de hinderlaag weer af. De nissen in de rotsen werden niet teruggezet en `gebeurd` bleef staan (hinderlaag.js `wis`, main.js `opnieuw`).
- Tests: nieuw kazerne_torens47 (17) en hinderlaag_opnieuw47 (6); torens40 aangepast aan 7 en 3 plekken; handel verschuift de camera zodat het paneel de testtik niet opvangt.

## 0.65.1: poorten, hoofdkasteel en koning
- Een open poort van jou laat rood gewoon door; een dichte poort is voor iedereen een muur. Rode poorten blijven voor jou dicht.
- In elk level met een koning gaat het alleen om de koning: geen enkel hoofdkasteel (rood of van jou) krijgt nog schade, en het level is gewonnen of verloren als een koning valt. Rammen en katapulten hebben het kasteel niet meer als doel.
- Jouw soldaten kunnen het hoofdkasteel van rood op via zijn deur en de rode koning op het dak aanvallen. Rood kan hetzelfde bij jou: rode ridders lopen op je koning af, ook op het dak van je kasteel. Op elk hoofdkasteel passen 5 man.
- Grondsoldaten mogen een koning op een dak als doel houden en klimmen erheen (strijd.js: klimtNaar, padNaarDoelOpMuur).
- HUD: "Defeating the red king wins the level." (na te lezen)
- Nieuwe tests: poort_open48, koningsdak48, koningsdak_speler48.
- Bekend: de rode koning is sterk en doodt een kleine groep op het dak; de pijlen van het rode kasteel blijven schieten.

## 0.65.2: geen zwarte balk meer bij het opstarten
- Oorzaak (aanname, niet op een echte iPhone gezien): bij het opstarten als app van het beginscherm geeft iOS soms een verkeerde vensterhoogte door, waardoor het spel te laag of vreemd uitgerekend wordt getekend.
- index.html meet de schermmaat nu zelf (als app: precies de schermmaat, anders het zichtbare venster), zet die in --app-w en --app-h, en meet opnieuw bij draaien, terugkeren naar de app en een paar keer kort na het opstarten. Het canvas past zich daarna aan.
- css/stijl.css gebruikt die maat voor body, de levelkaart en de instellingen.
- Nieuwe test: schermmaat48.

## 0.65.3: leger van 150 en lopen over de muur bij een dichte poort
- Je leger mag vanaf het begin 150 soldaten zijn (economie.json legerMax 150). Latere levels hebben een hogere grens: de levels die 60 hadden zijn nu 150, die met 80 zijn 180 (geschat, na te lezen en te verdelen per level in data/campagne.json). Per kazerne of magiertoren blijven het 40 plekken: voor 150 heb je dus vier kazernes nodig.
- Soldaten die al op een muur staan, kunnen er ook bij een dichte poort overheen lopen (leger.js stuur). Soldaten op de grond komen er met een dichte poort nog steeds niet op.
- Nieuwe test: muur_dicht49. Test kazerne_torens47 aangepast aan 150.

## 0.65.4: nieuw ontwerp voor de storehouse
- De storehouse is geen standaard huisje meer maar een pakhuis (kunst.js tekenPakhuis, vorm "pakhuis" in assets.json): stenen onderbouw, houten bovenbouw, steil dak, open deur met zakken, een luikje onder de nok. Buiten staan stammen (links), een hoop steen (rechts) en een mandje appels voor de deur: de drie dingen die je opslaat.

## 0.66.0: eten, groei, belegering, koning, poorten en aanvalsgolven
- Eten: elke boer (ook wie werkt) en elke soldaat eet een halve voedseleenheid per minuut (economie.json bevolking.voedselElke 60, eetPerPersoon 0.5). Wie niet kan eten, kost 2 populariteit per persoon (stemming.hongerPerPersoon). De oude aparte straf voor honger per halve minuut (honger: -6) is 0, zodat je niet dubbel gestraft wordt. Het paneel van je volk laat zien hoeveel voedsel per minuut nodig is. Let op: de boeren aten eerst 2 per minuut per persoon, nu 0.5: eten is dus veel makkelijker voor boeren, maar nu eten soldaten mee.
- Snelle groei: bij een populariteit van 90 tot 100 komen er 2 boeren per 15 seconden bij (stemming.snelleGroei), anders 1.
- Belegeringstroepen (ram, katapult, ladder, toren) kunnen nooit een muur, toren of kasteel op (leger.js isBelegering, strijd.js).
- Jouw koning gaat bij gevaar altijd naar het dak van je hoofdkasteel (aanvallers binnen 9 tegels van hem of je kasteel), blijft daar 15 seconden na het gevaar en slaat alleen wat binnen zijn bereik komt (strijd.js spelerKoningDenk). De koning van rood deed dit al.
- Poortwacht (js/poortwacht.js): jouw poorten gaan vanzelf dicht als aanvallers binnen 6 tegels komen, en 4 seconden nadat ze weg zijn weer open. Een poort die je zelf dichtdoet, blijft dicht; doe je hem zelf open terwijl er vijanden bij zijn, dan laat de wacht hem 25 seconden met rust. In de proloog (de les) doet de wacht niets, zodat de speler daar zelf de poort sluit.
- Aanvalsgolven: de tijd tussen twee aanvallen van rood is van 100 naar 170 seconden (data/economie.json heer.tussen), per level nog geschaald met tempo. Per level nu: Aldervale 170, Witherheath 170, Sevenwinds 243, Ironmarsh 212, The Fen 170 (tempo 140 naar 100), Stillwater 262, Giant's Spine 170, Greyford 212, White Dike 243, Mourngate 170, Mournkeep 155. De eerste aanval (eersteAanval) is niet veranderd.
- Nieuwe tests: voedsel50, belegering_poort50, koning_vlucht50. Aangepast: stillwater40 (golftijd), ronde39 (zonder kazerne is het maximum 0).

## 0.66.1
- Boeren (ook wie werkt) eten weer 2 food per minuut per persoon. Soldaten blijven 0.5 per minuut eten (`eetPerSoldaat`).
- Het eten gaat echt uit de voorraad: elke ronde (60 s) wordt het opgegeten voedsel van de voorraad afgetrokken. Boeren eten eerst, daarna de soldaten. Wie niet kan eten kost 2 populariteit.
- De voorraadbalk en de uitleg tonen nu het echte verbruik (boeren en soldaten apart).

## 0.66.2: ingeboxte groep
- Na een kader (knop Box) onthoudt het leger die groep. De knoppen links onderin (Melee, Ranged, Siege en de losse soorten) tonen dan alleen de aantallen binnen het kader en kiezen alleen daaruit. Een nieuwe knop "Group N" toont het totaal van het kader en kiest het hele kader opnieuw.
- De groep wordt gewist met All, None, een nieuw kader of een nieuwe losse keuze. Gesneuvelde soldaten tellen niet meer mee.
- leger.js: `kiesKader`, `kiesDeel`, `telling` geeft `deel` en `deelGekozen`. Nieuwe test: selectie_kader51.

## 0.67.0: licht, schaduw en een levende wereld (grafisch A en B)
- Echte slagschaduwen: elk gebouw, elke boom, rots en soldaat werpt een schaduw in de vorm van zijn eigen plaatje (kantelen, daken, kruinen), lang en schuin naar linksvoor, zoals bij een lage avondzon (sfeer.js `tekenSchaduw`, tekenaar.js). Vaste objecten staan samen op één schaduwdoek, eenheden krijgen per beeld hun schaduw. 's Nachts (proloog) verdwijnen de schaduwen.
- Wind: bomen, boomgaarden, graan en feestvlaggen wiegen in een golf die over de kaart rolt, met vlagen.
- Rook uit de schoorstenen van huizen, woningen en de bakkerij (kunst.js geeft de plek van de schoorsteen mee als `rook`).
- Glinsteringen op het water.
- Wolkenschaduwen die langzaam over het land trekken, en twee vluchten vogels met hun schaduw op de grond.
- Zelfbewaking: blijft het beeld langer dan 4 seconden onder ongeveer 30 beelden per seconde, dan gaan wind en wolken vanzelf uit.
- Uit te zetten met `CONFIG.beeld.sfeer = false` of `?sfeer=uit` in de adresbalk (dan de oude schaduwen).
- Proef, standaard uit: nabewerking.js (kleurgrading, gloed, scherptediepte), aan te zetten met `?nabewerking=laag` of `hoog`.
- Te meten op de iPhone: framekosten (in de testbrowser zonder GPU circa 18 naar 27 ms per beeld) en of de zelfbewaking niet te vroeg ingrijpt.

## 0.67.1: geen wolkenschaduwen meer, bomen vallen om en worden weggesleept
- De wolkenschaduwen zijn weg (sfeer.js, tekenaar.js): Karel vond de grote donkere vlekken lelijk.
- Een gevelde boom valt nu om, van de houthakker af: eerst langzaam, dan sneller, met een kleine stuit en een stofwolk (effect 'boomval', tekenaar.js `tekenBoomval`). De houthakker wacht ruim een seconde tot de boom ligt (economie.js `opGeveld`, `w.wacht`) en sleept hem daarna aan de stam achter zich aan naar de opslag, met de kruin over de grond (`tekenSleepboom`). Alleen beeld; wel komt het hout daardoor ruim een seconde later binnen.

## 0.68.0: ruiters, stal en paardenboer
- **Mounted Knight (ruiter):** leven 78 (130%), snelheid 3,6 (180%), schade 10, charge: na 5 tegels lopen doet de eerste klap 2,5 keer zoveel. 130% tegen boogschutters, 50% tegen rammen, katapulten, torens, ladders. Kan niet klimmen, 2 legerplekken, kost 30 goud, 4 koper, 6 tarwe en een boer. Kruisboog doet 200% en ridder (speer) 150% tegen ruiters. Alle getallen zijn schattingen, na te lezen en te testen.
- **Stable (stal):** groep Leger, 30 hout, 20 planken (geen steen). Leidt ruiters op. Hooguit 5 levende ruiters per stal met een paardenboer (`perStal` in economie.json).
- **Horse keeper (paardenboer):** nieuwe werker (beroep met `verzorgt`), loopt met een bos hooi rond bij de stal. Zonder hem geen opleiding.
- **Level 5 Stillwater:** rood koopt vanaf de zesde aanval hooguit 2 ruiters (extra_soorten, gewicht 1,8, tarwe betaalt rood met goud, tarwePrijs). Bericht van Bartholt bij aanval 6. Beloning na level 5: stal en ruiter (open vanaf level 6 en in vrij spel). Regel van Ludolf in de uittekst.
- **Paarden op het erf:** bij elke stal met een paardenboer staat een paard (kop omlaag) voor elke vrije stalplek; alleen decor, niet bewaard, verdwijnt als er een ruiter wordt opgeleid en komt terug als een ruiter sneuvelt.
- **Tarwe voor de paarden:** de bakker laat minstens 20 tarwe in de voorraad liggen (`reserve`), anders bakt hij niet.
- Test: tests/ruiter68.mjs (31 controles).
- Nog niet: een speciale charge in het beeld naast een stofwolkje, balans.

## 0.68.0: details in de kastelen van rood, levels 1 tot 3 (detailronde stap B1)
- Het kasteelontwerp in `data/kastelen.json` kan nu `decor` hebben: [naam, dx, dy] in dezelfde maat als de ringen (kaart.js). Alleen op een lege tegel zonder water; het decor is van niemand (eigenaar 0) en kan niet gesloopt worden. Namen: tent, hooiberg, put, vaten, huis, hut, boom, steen, vlaggen.
- Level 1 (Witherheath): een tent, twee hooibergen, vaten en een put binnen de muur. Level 3 (Ironmarsh): huizen, hut, vaten en een hooiberg buiten de muur.
- Level 2 (Sevenwinds): op elke toren van rood staat een lichte windvaan die met de wind wappert (`wimpels: true` in het ontwerp, sfeer.js `tekenWimpel`, tekenaar.js `zetWimpels`). Alleen met sfeer aan en niet met het oog aan.
- Alles is beeld; de spelregels veranderen niet. Het Rouwlint (zwart lint onder de rode banier) is op verzoek van Karel geschrapt.
- Nieuwe test: kasteeldecor53 (decor aanwezig, geen scriptfouten; beelden in /tmp/s).
- Eerlijk: het decor gebruikt bestaande plaatjes. De houten paardje van Wessel, de gescheurde blauwe gastvlag (level 1) en een echte smederij met gloed (level 3) hebben een eigen plaatje nodig: zie de Gemini-lijst in `claude/kastelenontwerp.md`.

## 0.69.0: IJzerbroek wordt een donkere mijnstad (detailronde, level 3)

- Het kasteel van Hademar heeft nu een eigen materiaal "Coal-black stone" (zwarte muren, donkerder dan het grijs van de andere levels).
- Twaalf mijningangen rond het kasteel, elk met een gemetselde luchtschacht waar zware, donkere rook uit komt, een gloeiende lantaarn, rails en een kar met kolen.
- Veertien steenhouwers bij blokken steen; hun hamer slaat echt en bij elke klap springen stofjes weg. Alleen decor: ze doen niets in het gevecht.
- Nieuwe decorsoorten `mijn` en `houwer` in `data/kastelen.json`; nieuwe tekenvormen `mijngang` en `steenhouwer`; `sfeer.tekenRook` kent nu zware rook en `sfeer.tekenHamer` is nieuw. Alles gaat uit als de sfeer uit staat of de snelheid zakt.
- Nog niet gedaan: echte smederij met gloed (Gemini), ijzeren poort met valhek (Gemini), ertskarren en slakkenhopen, weegschaal boven de poort.

Aanvulling 0.69.0: eigen plaatjes van Karel (Gemini) voor level 3. Twee smederijen met gloeiende vuurplaats (`assets/sprites/smederij.png`) en twee vrijstaande poortgebouwen met ijzeren valhek (`assets/sprites/poort_ijzer.png`), als decor in het kasteel van IJzerbroek. De poortgebouwen vervangen de echte poort van het kasteel niet: die kan openen en dicht en heeft twee richtingen, een plaatje niet. Het open-poortplaatje is nog ongebruikt.

## 0.69.1: feedback op de tutorial (proloog)

- De pijl aan de rand van het scherm wijst nu naar de bouwplek. Oorzaak: de pulsanimatie overschreef de draaiing (de pijl wees altijd naar rechts) en de positie sprong altijd naar een hoek. Nu draait hij via `--hoek` en staat hij op de lijn van het midden naar de plek (gids.js, stijl.css).
- Bouwen in de proloog: alleen het bouwwerk van de les is te kiezen, pas na "Start lesson". Andere bouwknoppen, Slopen en de hamer (zonder bouwles) zijn dicht en grijs (`proloog.bouwSleutel`, `ui.beperkBouw`, guard in `kiesBouw`). In de vrije avond en de nacht kun je dus ook niet bouwen.
- Economie in de proloog staat stil (`economie.bevries`): populariteit staat vast op 100, honger en belasting veranderen haar niet, niemand vertrekt, geen meldingen over ongelukkige boeren. Er komen wel boeren bij zolang er plek is (huis en soldaten opleiden hebben ze nodig). Belasting levert nog wel goud.
- Bartholts uitleg over je volk noemt de echte getallen uit de balk (`{volk}/{ruimte}`) in plaats van vaste 4/6.
- Test: tests/proloog69.mjs.

## 0.70.1: de Mage Tower heet overal Mystic Lodge (bouwmenu, melding "Unlocked", tegelinfo)

## 0.70.0: level 4 (The Fen): klok voor de volgende aanval en een tentenkamp (naar Karels wens van 17 november)

- **Aanvalsklok linksboven.** Onder de adviseur staat nu een klein paneel "Next attack" met de tijd tot de volgende golf van Brandts jagers en "Wave 1 of 5". Vanaf 15 seconden voor de golf kleurt hij rood en pulseert hij. Na de laatste golf (er komt er geen meer in de laatste 15 s) verdwijnt hij; ook bij winst of verlies. De tijd die je de hut moet houden staat ongewijzigd rechtsboven ("Hold Gesina's hut: 7:57 left"). Code: `doel.js` (`volgende()`, `toonKlok`), `ui.toonAanvalKlok`, `#aanvalklok` in index.html en stijl.css. Hij is smal (64 px) zodat de meldingslinten rechts van de adviseur er niet overheen komen.
- **Tentenkamp in plaats van een kasteel.** Het ontwerp "jachtkamp" (muren met vier poorten) is vervangen door "tentenkamp" (`kamp: true` in data/kastelen.json): geen muren, torens of poort. De burcht in het midden is nu Brandts commandotent (materiaal "kamp", vorm `kampburcht` in kunst.js): hoog paviljoen van gestreept doek op houten palen, franje van wimpels, een tentflap als deur en de rode banier op het puntdak. Soldaten klimmen er net zo op als op de burcht (zelfde maten en hoogte).
- **Nieuwe decorsoorten** (kaart.js 38 en 39): `kampvuur` (stenenkring, driepoot met ketel, vlammen en rook) en `jagerstent` (olijfgroen doek, bruine huid, gewei boven de ingang, droogrek). Op het erf staan 23 jagerstenten op een rooster met loopstroken ertussen, 3 kampvuren, 2 gewone tenten, vaten en een put. De commandotent is nu één tegel groot (hoogte 34) op een laag houten podium van 3 bij 3 (hoogte 7, vorm kampvloer); binnen het kamp staan ook bomen en vijf moerasplasjes (`water` in het ontwerp).
- **Bos en moeras rondom het kamp** (`omgeving` in het ontwerp, kaart.js 5b2): tussen 7 en 15 tegels van het kamp dicht bos en moerasplassen, behalve op een open laan van ongeveer 5 breed naar jouw kant en rond de werken van rood. Het gespiegelde dorp van jouw kant (huizen, akkers, weg) rond het kamp is weggehaald. Wat van het kamp af onbereikbaar zou zijn, wordt bos, en het pad tussen de kastelen kapt bij een kamp ook decor weg zodat de weg altijd blijft.
- Het materiaal kan nu een eigen burchtvorm en tweede kleur meegeven (`vorm`, `accent` in `materialen`; main.js).
- Spelregels onveranderd: dezelfde golven, dezelfde hut, dezelfde winregel (hut houden).
- Nieuwe test: `tests/hut70.mjs` (29 controles: kamp zonder muren, bos en water, bereikbaarheid, klok zichtbaar linksboven onder de adviseur, loopt terug, rood vlak voor de golf, springt na de golf, weg in de laatste 15 s en na winst, terug na opnieuw). `kasteel33` kent het tentenkamp (geen poorten of wachterroutes, wel een weg).
- Niet gezien op de iPhone: leesbaarheid van de klok in het spel zelf, snelheid met het dichte bos, en of de commandotent als "kasteel" prettig op de kaart staat. De getallen (15 s rood, 5 golven) volgen uit campagne.json (eerste 150 s, tussen 70 s, duur 480 s).


## 0.70.1 (deel 1): siege gear, unlocks tegen jou en de belegeringswerkplaats
Naar aanleiding van Karels feedback (17 november 2026).

**1. Bevestiging bij siege gear.** Zodra een siege-eenheid een bevel echt heeft ontvangen, krijg je een melding (main.js `meldSiege`, soort Army, ook in beeld). Gewone soldaten krijgen die niet.
- Ladderdrager: "A ladder is being set against the red wall."
- Belegeringstoren: "The siege tower is being placed against the red wall. Then your soldiers can climb over it."
- Stormram: "The battering ram is going to break through the red {wall, gate, ...}."
- Katapult: "The catapult is going to fire at the red {wall, ...}."
- strijd.js: `zetLadderBevel` en `valBouwAan` hebben een extra parameter `uit`: daar komen de eenheden in die het bevel kregen. Een melding komt alleen voor wie het bevel echt kreeg (niet bij "cannot reach"). Alle teksten zijn door Claude geschreven: na te lezen.

**2. Wat je unlockt, wordt in dat level tegen je gebruikt.** Regel: wat je als beloning van level N krijgt, zet rood in level N tegen jou in, in de loop van het level (niet in de eerste aanval of golf).
- Level 1 (toren): rood koopt vanaf zijn eerste aanval een belegeringstoren (`extra_soorten.toren`, vanaf 1, max 1). Dus in zijn tweede aanval rolt er een toren tegen je muur (de bestaande melding "Red is rolling a siege tower against your wall!").
- Level 2 (katapult): `extra_soorten.katapult` vanaf 1, max 1. (Kruisboog zat er al in.)
- Level 4 (vlammenwever): de golven om de hut van Gesina krijgen vanaf de derde golf een vlammenwever (`doel.golven.leger.vlammenwever = { aandeel, vanaf }`). doel.js ondersteunt nu `{ aandeel, vanaf }` naast een getal; vanaf telt golven, begint bij 0.
- Level 5 (heler): `rood.leger.heler` vanaf 2.
- Level 6 (steenwachter): `rood.leger.steenwachter` vanaf 2, plus 1 steenwachter in de golven "siege train" en "whole host" van de loodsen.
- Al in orde: level 3 bijlridder, level 4 sluipmoordenaar, level 5 zwaardvechter en banierdrager, de proloog (ram en ladder in het nachtleger).
- rood.js: brood betaalt rood met goud (`heer.broodPrijs` 1), anders kon hij nooit een heler kopen. economie.json: gewicht van de steenwachter van 0 naar 3 (geschat, na te lezen), anders telde hij niet mee voor de sterkte en kocht rood er eindeloos.
- Gebouwen en mijnen in een beloning (kopermijn, magiertoren) doen niet mee.
- Voor volgende levels (7 tot 10): zet nieuwe beloningen meteen ook in het leger van rood. Uitleg staat onderaan `_uitleg` in data/campagne.json. Test siege52 bewaakt dit voor elk speelbaar level.

**3. Aparte barak voor siege gear: de Siege Workshop.**
- Nieuw gebouw `belegeringswerkplaats` (OBJECT 40, `leidtOp: "belegering"`). Hier leid je op: stormram, katapult, belegeringstoren, en alles wat later nog bij siege komt (zet `"kazerne": "belegering"` bij de soldaat in economie.json). De ladderdrager blijft bij de gewone kazerne.
- Kosten 20 planken en 10 steen (geschat, na te lezen). Geeft net als een kazerne 40 legerplekken. Beloning van de proloog, samen met ram en ladder (dus niet in de proloog zelf te bouwen).
- Ontwerp (kunst.js `tekenBelegeringswerkplaats`): niet de stenen kazerne en niet de open zagerij, maar een erf met donkere balken en ijzer, een half afgebouwd belegeringstorenskelet dat boven alles uitsteekt (met valbrug, kruisverbanden en een wimpel in teamkleur), een ram aan kettingen onder een rood afdak, een stapel balken, een los wiel en een ketel pek.
- Het paneel toont bij dit gebouw alleen siege gear; bij de kazerne geen ram, katapult of toren meer. Bericht na opleiden: "... is ready at the siege workshop."
- Ook in brand te steken (houtlijst in strijd.js).

**Tests.** Nieuw: `tests/siege52.mjs` (data, regel per level, werkplaats, paneel, meldingen met echte tikken, rood koopt en gebruikt). Versie op 0.68.0 in config.js, sw.js, test_stap15 en test_stap17.

**Bekend / open.**
- Niet op de iPhone gezien: ontwerp van de werkplaats op het scherm, en of de melding niet over andere berichten heen komt (hooguit twee tegelijk in beeld).
- Balans van de nieuwe aanvallen (toren in level 1 vanaf aanval 2, heler en steenwachter) is niet gespeeld. De steenwachter vanaf aanval 2 in level 6 komt in de praktijk later, omdat rood eerst zijn machines koopt.
- Bestaande bewaarde spellen met een ram, katapult of toren blijven werken; wie er een wil bijmaken, heeft nu de werkplaats nodig.

## 0.70.1 (deel 2): de mystieke kazerne wordt een sjamaanhut
- De Mage Tower is vervangen door de "Mystic Lodge": een ronde hut van huid met kegeldak, gewei met veren en botten, geschilderde tekens, een vuurplaats en een totempaal. Lager en breder dan de torens, zodat hij niet op de Siege Workshop lijkt.
- Alleen het plaatje (js/kunst.js, tekenMagiertoren), de naam en de tip zijn veranderd. Interne sleutels (magiertoren, MAGIERTOREN, leidtOp mystiek) blijven gelijk, dus bestaande opslag en tests werken door.
- De Siege Workshop blijft zoals hij was (besluit na drie rondes ontwerpen).

## 0.70.1 (deel 3): machines van rood slaan niet meer op het hoofdkasteel
- Een stormram of katapult van rood gaat niet meer op jouw hoofdkasteel af. Hij gaat op weg naar de burcht en slaat het eerste wat in de weg staat kapot (muur, poort, toren). Is de weg vrij, dan kiest hij het dichtstbijzijnde andere bouwwerk van jou (kazerne, werken, huizen enz.); is er niets meer, dan wacht hij. Het hoofdkasteel zelf raken alleen soldaten en de koning (strijd.js `kiesBelegerDoel`, `breekDoor` met `doelB` null).
- Nieuwe test: tests/siege53.mjs (machines kiezen het hoofdkasteel nooit, level 1 en 3).
- Let op bij de balans: in een level waar jij nog niets gebouwd hebt, doen rammen en katapulten niets tot er een muur of gebouw staat.

## 0.70.1 (deel 4): sjamaanhut hoger
- De muren van de Mystic Lodge zijn hoger, het dak lager, de deur groter, de tekens hoger op de wand en de rook staat naast het gewei in plaats van erdoorheen.

## 0.71.1: een gewonnen level opnieuw spelen gaf meteen weer "Defeat"
- **Klacht van Karel (18 november):** bij level 4 (The Fen, de hut bewaken) kwam bij opnieuw spelen het scherm "Your king fell during attack 0", terwijl de koning niet gevallen was, en "Start over" bracht hem steeds op hetzelfde scherm terug.
- **Oorzaak:** na een gewonnen level wordt de stand bewaard. Bij herladen (opnieuw spelen) is het level dan al beslist, en main.js zette de koning alleen neer als er nog geen uitslag was (`if (!strijd.uitslag()) leger.zetKoning(...)`). Daardoor kende leger.js het thuisvak van de koning niet (`koningThuis` bleef -1). "Start over" (`leger.herstel()`) haalde alle soldaten weg en zette de koning niet terug; de volgende rekenstap zag dat je koning ontbrak en gaf meteen verloren, elke keer opnieuw. De tekst "attack 0" komt doordat er dan nog geen golf was.
- **Fix:** nieuwe `leger.zetKoningThuis(vak)` onthoudt het thuisvak altijd (main.js), ook bij een beslechte bewaarde stand. De koning zelf wordt nog steeds alleen neergezet als het level nog loopt.
- **Test:** `tests/opnieuw_na_winst71.mjs` (12 punten): level 4 winnen, herladen, Start over, koning terug, hut heel, klok loopt, nog een keer. Zonder de fix faalt de test met exact de melding van Karel.
- Versie op 0.71.1 in config.js, sw.js, test_stap15 en test_stap17.
- **Niet nagegaan:** of dezelfde lus ook in andere levels met een eigen doel (6 loodsen, 8 sluis) optreedt na een bewaarde winst. De oorzaak zit in gedeelde code (leger.js, main.js), dus de fix geldt daar ook, maar alleen level 4 is getest.

## 0.71.0: rood verzamelt en marcheert samen op (de veldheer, laag 1 opnieuw)
- Aanleiding (Karel, 17 november): de aanvallen van rood waren nog vaak ongecoördineerd; machines kwamen eerder aan en waren al kapot voordat de soldaten er waren. Gekozen: rood verzamelt zichtbaar voor jouw muren.
- Oorzaak: de veldheer rekende bij vertrek één keer wachttijden uit en liet iedereen daarna zelfstandig lopen. Elk oponthoud onderweg (vechten, omlopen, poorten) gooide dat in de war, en een ram had geen regel om op begeleiding te wachten.
- Nieuw (js/veldheer.js): elke groep heeft drie fasen.
  - Verzamelen: een open plek buiten bereik van jouw torens, muren en poorten (minstens 8 tegels), 9 tot 16 tegels (liefst 12) van de bres, aan de kant van het leger. Ieder krijgt een eigen vakje. Opmars als 85% er is, of 25 s nadat de helft er is, of na 120 s.
  - Opmars: ridders voorop, machines direct erachter, schutters achteraan. Een machine loopt nooit voor de voorste ridder uit; ridders lopen hooguit 3 tegels voor de achterste machine uit. Klaar als de achterste machine bij de muur is (zonder machines: als de ridders er zijn), als de bres al gevallen is, of na 100 s.
  - Aanval: iedereen vrij. Is er van een groep geen soldaat meer over, dan gaat een machine die nog niet bij de muur is terug naar het verzamelpunt en sluit hij aan bij de volgende aanval.
  - De flank vertrekt zo dat hij tegelijk met de hoofdmacht aankomt; de tweede lijn verzamelt mee en vertrekt pas 22 s (niveau 5: 16 s) nadat de hoofdmacht aanvalt. Verkenners vertrekken meteen, zoals voorheen.
  - Terugtrekken (niveau 5) kan nu in elke fase.
  - Meldingen (door Claude geschreven): "Red gathers outside your west wall!" of "The red army gathers before it strikes." en "The red army advances!".
- Nieuw in strijd.js: wie verzamelt of in de opmars loopt, jaagt niemand ver na (alleen wie binnen bereik plus 1,5 tegel komt); een ladderdrager wacht ook (hij bleef eerst doorlopen).
- De oude rekensom met wachttijden blijft als reserve als er geen verzamelpunt te vinden is.
- Meting (level 5, ringmuur, 4 zwaardvechters, 4 ridders, 3 schutters, 2 rammen, 1 ladder): verzamelen tot 44 s, opmars 44 tot 61 s; de eerste ram raakt de muur met 3 tot 4 eigen soldaten binnen 5 tegels; geen machine liep meer dan 1 tegel voor de ridders uit; de flank kwam 2 tot 4 s na de hoofdmacht aan de andere kant aan.
- Test: tests/opmars40.mjs (7 punten); veldheer38 aangepast aan de nieuwe werkwijze. Bekend: veldheer38 "zonder plan ... ver uit elkaar" faalt ook zonder deze wijziging (11,8 s in plaats van meer dan 15), net als losse punten in hut36, ronde39 en campagne30; die komen uit eerdere versies.
- Risico's: aanvallen komen 30 tot 60 s later op gang dan voorheen, dus lagere levels voelen mogelijk makkelijker; het verzamelpunt is niet op elke kaart bekeken; het plan wordt nog steeds niet bewaard bij opslaan.
## 0.72.0: een eigen landschap per level (naar Karels wens van 17 en 18 november)
- **Landschapsprofielen** in `data/landschappen.json`; een level kiest er een met `landschap` in data/campagne.json. Alleen uiterlijk: het terrein heeft geen invloed op het spel (besluit Karel). Proloog en vrij spel blijven groen.
  | Level | Profiel | Grond | Bomen | Weer en vogels |
  |---|---|---|---|---|
  | 1 Witherheath | heide | oker en bruin, paarse heidevlekken | berken, dorre bomen | stof, warm licht |
  | 2 Sevenwinds | wind | grijsgroen met rots | scheve windsparren | windstrepen en blaadjes |
  | 3 Ironmarsh | kool | grauw met zwart gruis, roestig water | kale en dode bomen | as, raven |
  | 4 The Fen | veen | donkergroen, modder, groen water, riet | treurwilgen, elzen | mist |
  | 5 Stillwater | meer | bleek groen, helder water, riet | elzen | pluisjes, meeuwen |
  | 6 Giant's Spine | rug | schraal gras met rots | brede eiken | wind, grijs licht |
  | 7 Greyford | kloof | mosgroen en grijs | smalle sparren | mist, raven |
  | 8 White Dike | polder | fris groen, klei, riet | knotwilgen | meeuwen |
  | 9 Mourngate | sneeuw | sneeuw met rots, ijs (geen golfjes) | besneeuwde dennen, sneeuwkap op rotsen | sneeuwval, geen vogels |
  | 10 Mournkeep | rouw | donker grijsolijf met as, zwart water | dode zwarte bomen | regen, af en toe bliksem, raven |
- Code: `landschap.js` (kleuren, tweede grondkleur in vlekken, bloemen, steentjes, riet, schuim, rimpels uit het profiel), `kunst.js` (16 boomsoorten, `tekenBoom` met `stijl`, rots met sneeuwkap), `sfeer.js` (`tekenWeer`: waas en deeltjes in schermmaat; meeuwen en raven), `tekenaar.js` (vijfde argument profiel), `main.js` (`laadLandschap`). Bij een traag beeld (sfeerLicht) vallen de deeltjes weg, de waas blijft.
- **Level 10: kerk met begraafplaats** op een open plek in het dode bos rechts van Mournkeep: nieuw decorobject GRAF (41, `dorp.graf`, vier varianten met grafstenen, kruisen, grafheuvels, kaarsjes). Decor `kerk` en `graf` mogen bomen wegkappen (kaart.js).
- Nieuwe test `tests/landschap71.mjs` (32 controles; zet levels 7 tot 10 voor de proef open). Groen gebleven: kasteel33, kasteeldecor53, hut70, kaartvorm34, siege52, kaarten24, stillwater40, proloog35, test_stap17.
- Niet gezien op de iPhone: snelheid met sneeuw (110 vlokjes) en regen (120 strepen), en of de bliksemflits prettig is. Levels 7 tot 10 zijn nog niet speelbaar; hun landschap staat klaar.

## 0.72.3: opnieuw spelen werkt in de hele game (geen defeat-lus meer)
- **Aanleiding (Karel, 18 november):** niet alleen level 4: ook in andere levels kwam je na opnieuw spelen op "Defeat" terecht en kwam je er niet uit.
- **Gemeten:** met de fix van 0.71.1 tijdelijk uit ging het in alle zes speelbare levels en in vrij spel (rustig, normaal, zwaar) fout na een winst en herladen: "Start over" gaf meteen weer "Your king fell during attack 0". Het was dus één oorzaak in gedeelde code, niet per level.
- **Extra beveiliging in `opnieuw()` (main.js):** na `leger.herstel()` wordt de koning altijd neergezet (`leger.zetKoning`), wat de bewaarde stand ook was. Samen met `leger.zetKoningThuis` (0.71.1) kan "Start over" niet meer in een defeat-lus eindigen.
- **Test:** `tests/opnieuw_alle_levels71.mjs` (167 punten): level 1 tot 6 en vrij spel (rustig, normaal, zwaar, vrede), elk met winst en verlies, direct en na herladen. Daarna "Start over", koning terug, geen uitslag, 3,5 s later nog steeds geen defeat. Het verhaalbeeld van 20 s wordt in de test ingekort.
- **Niet gedekt:** de proloog (level 0) heeft een eigen herstart (herladen met schone kaart) en is niet meegenomen. Niet op de iPhone gezien.

## 0.72.1: het weer hangt in de wereld (Karels feedback van 18 november)
- Mist, sneeuw, regen, as, stof en windstrepen bewogen mee met de camera (ze stonden in schermmaat). Nu staan ze in de wereld, in tegels van 1100 bij 640 wereldpixels die zich over de kaart herhalen: schuif je de kaart, dan blijft de mist hangen waar hij hangt (sfeer.js `tekenWeer`). Alleen de kleurwaas, de stofvlaag en de bliksemflits liggen nog over het hele scherm (`tekenWaas`).
- Alvast in de code, nog niet vrijgegeven: de windzanger (soort WIND 34, mystieke kazerne). Een windvlaag blaast een soldaat van een muur of toren naar de grond ernaast (18 schade, 2,5 s verdoofd), niet van het dak van een hoofdkasteel. Wordt de beloning van level 7.
- Bekend rood, los van deze wijziging: mystiek27 (vindt de knop van de sluipmoordenaar niet; ook rood zonder deze wijziging).

## 0.72.2: level 4 (The Fen): garnizoen in het kamp en het Stille Volk komt na de acht minuten (naar Karels wens van 17 november)

- **Garnizoen.** Het tentenkamp staat vol soldaten: 40 man, waarvan 20 rode ninja's (sluipmoordenaars), 12 boogschutters en 8 ridders (`rood.garnizoen` in campagne.json, maximaal 60). Ze staan verspreid tussen de tenten en bomen, bereikbaar vanaf de ingang van de commandotent, en blijven op hun post. Komt er iets van jou in zicht, dan gaan ze erop af, maar niet verder dan 9 tegels van hun post; daarna lopen ze terug. Ze tellen niet als aanvaller (komen dus niet op je hut of burcht af) en worden apart bewaard (`strijd.garnizoen()`, `bewaarStand().garnizoen`). Bij opnieuw beginnen staan ze er weer. De ninja's zijn voor jou half doorzichtig tot je dichtbij komt: dat is de gewone regel van de sluipmoordenaar.
- **Na de acht minuten wint je niet meer.** Is de hut-tijd om, dan komen er vanuit de linkerbovenhoek van de kaart 80 vlammenwevers tevoorschijn (8 batches van 10, om de 0,6 s), die van jou zijn: je kiest ze en stuurt ze zoals je eigen leger. De camera kijkt naar de hoek en Gesina vertelt wat er gebeurt. De hut hoeft dan niet meer te blijven staan (`strijd.hutVrij()`), de aanvalsklok verdwijnt en rechtsboven staat "Defeat Huntmaster Brandt: 40 guards left". Je wint door Brandt in zijn kamp te verslaan; verlies je koning, dan verlies je. Instelling: `doel.versterking` in campagne.json (soort, aantal, hoek als deel van de kaart, perBatch, tussen).
- De wevers tellen mee in je leger maar de grens houdt ze niet tegen (`leger.geef`); level 4 heeft `legerMax` 250 zodat ze ook na herladen terugkomen. Herladen in de tweede fase werkt: de wevers, het garnizoen en de fase blijven, er komen er geen bij. Na de winst begint de klok van dit level de volgende keer opnieuw (`doel.klaar()`).
- Maximum aantal rode soldaten tegelijk van 60 naar 90, zodat het garnizoen de golven van de jagers niet blokkeert.
- Teksten: intro, `uit` (winst) en de doelrol rechtsonder zijn aangepast aan de tweede fase.
- Nieuwe test: `tests/versterking71.mjs` (35 controles: garnizoen 40 met 20/12/8, blijft staan, ritueel-einde geeft geen winst, 80 wevers links boven en van jou, herladen, het level is met de wevers te winnen, opnieuw beginnen, doorspelen). `hut70` en `hut36` kennen nu de tweede fase.
- Niet gezien op de iPhone: snelheid met 80 wevers en 40 vijanden tegelijk. In de simulatie wint het Stille Volk vrij gemakkelijk (het garnizoen is na ongeveer 30 seconden vechten weg en er blijven zo'n 45 wevers over): de getallen zijn makkelijk bij te stellen als dat te snel gaat.
## 0.73.0: level 7 Greyford is speelbaar, met de windzanger als beloning
- Level 7 (Greyford, Governor Everhard) staat open na level 6. Kaart grauwvoort (kloof), tolburcht met drie poorten achter elkaar (drie_poorten), landschap kloof (mist, sparren). Winst: de rode koning doden.
- Rood: vooral zwaardvechters met banierdragers, boog- en kruisboogschutters, wat ridders; lijfwacht van 3 zwaardvechters; 12 wachters; eerste aanval na 130 s (startwaarden, na te lezen). Vanaf zijn derde aanval neemt hij ook windzangers mee (regel: wat je in een level wint, gebruikt rood daar al tegen je). Katapult vanaf aanval 3, belegeringstoren vanaf aanval 4.
- Beloning: de windzanger (Mystic Lodge, 24 goud en 6 brood). Haar windvlaag blaast een soldaat van een muur of toren naar de grond (18 schade, 2,5 s verdoofd); op de grond doet ze maar 4 schade. Ze kiest bij voorkeur iemand op een muur. Niet van het dak van een hoofdkasteel.
- Nieuwe Engelse teksten (intro, uitkomst, vier berichten): door Claude geschreven, na te lezen.
- Test: `tests/level7_72.mjs` (9 controles). test_stap17 telt het aantal levels in het menu niet meer vast.

## 0.73.1: zachter weer (Karels feedback van 18 november)
- De mist had een harde rechte rand: het mistplaatje werd aan de bovenkant afgesneden. Een mistbank is nu een onregelmatige wolk van 18 zachte bollen die elk geleidelijk uitlopen naar doorzichtig.
- Ook de rest zachter: stofkorrels zijn ronde stipjes, windstrepen zijn dunner, doorzichtiger en golven, regen is dunner en lichter, en de stofvlaag over de grond loopt geleidelijk in plaats van met een rechte rand.
- Alles blijft in de wereld hangen (sinds 0.72.1): schuiven met de kaart beweegt het weer niet mee.

## 0.73.2: level 4 (The Fen): het garnizoen loopt rustig rond (naar Karels wens van 18 november)

- De soldaten in het tentenkamp stonden stil. Nu slentert om de 2 tot 8 seconden ongeveer een derde van hen naar een ander vrij plekje binnen 3 tegels van zijn post (korte paden van hooguit 8 stappen) en blijft daar even staan. Komt er iets van jou in zicht, dan vallen ze nog steeds aan (tot 9 tegels van hun post) en lopen daarna terug. Code: `garnizoenDenk` in strijd.js (`GARNIZOEN_SLENTER`).
- `tests/versterking71.mjs` uitgebreid (38 controles): na 40 seconden staan minstens 10 soldaten ergens anders, er lopen er tegelijk een paar maar niet allemaal, en niemand komt verder dan 4,5 tegels van zijn post.
## 0.74.0: level 8 The White Dike is speelbaar, met de saboteur als beloning
- Level 8 (Dike Reeve Rutger) staat open na level 7. Kaart witte_dijk (polder), kasteel met gracht, landschap polder.
- **Doel in twee fasen** (doeltype C uit loodsen.js, nu algemener): eerst de stenen sluis slopen (object SLUIS 42, 700 leven, aan het water vlak voor zijn kasteel), daarna Rutger zelf verslaan. Zolang de sluis staat kan de rode koning niet sneuvelen (strijd.js `beschermKoning`). loodsen.js kent nu `object`, `bijWater`, `daarna: 'koning'` en `teksten` per level; level 6 werkt ongewijzigd.
- Rood: veel boog- en kruisboogschutters, lijfwacht van 2 kruisboogschutters, eerste aanval na 120 s. Vanaf zijn derde aanval zet hij saboteurs in (max 2), katapult vanaf aanval 3, toren vanaf aanval 4.
- **Saboteur** (soort SABOTEUR 35, Mystic Lodge, 26 goud en 4 koper): sluipt (pas op 3 tegels te zien), vecht niet met soldaten, blaast muren en gebouwen op (30 per 3 s), twee keer zo hard tegen poorten, torens, de sluis en loodsen. Melding bij een bevel: "The saboteur sneaks toward the red ... with a powder keg."
- Windzanger: staat er geen vrije grond naast de muur (gracht), dan blijft het doelwit staan maar krijgt het wel de 18 schade van de vlaag.
- Alle Engelse teksten en getallen: door Claude, na te lezen.
- Tests: nieuw `tests/level8_74.mjs` (10 controles); `level7_72` test de windvlaag nu in vrij spel. Bekend rood en niet van deze reeks: ronde39 ("zes golven oplopend tot 25", ook rood zonder deze wijziging), mystiek27.

## 0.75.0: level 9 The Mourngate is speelbaar, met de ziener en de verborgen reserve
- Level 9 (Marshal Falconer) staat open na level 8. Nieuwe kaart `rouwpoort` (brede bergpas), bergfort met twee ringen, landschap sneeuw. Winst: Falconer doden.
- **Verborgen reserve** (js/reserve.js): 24 man (ridders, bijlridders, kruisboog, zwaardvechters, banierdrager) wacht onzichtbaar op 15 tegels opzij van het fort. Je ziet ze niet en kunt ze niet aanvallen, tenzij een soldaat van jou vlakbij komt (2 tegels) of een ziener binnen 10 tegels staat. Ze vechten alleen met wie vlak bij hen komt. Ze vallen aan zodra je soldaten binnen 8 tegels van zijn burcht komen (in je flank), als ze ontdekt en benaderd worden, of na 9 minuten. Niet bewaard in de strijdstand; de stand (al los of niet) staat in localStorage, Start over zet ze terug.
- **Ziener** (soort ZIENER 36, Mystic Lodge, 20 goud en 8 brood): vecht niet; ziet de verborgen reserve en maakt sluipmoordenaars en saboteurs van de andere kant binnen 10 tegels zichtbaar. In level 9 krijg je twee zieners van het Stille Volk mee; zelf opleiden kan vanaf level 10 (beloning). Rood koopt in level 9 vanaf aanval 2 ook zieners, en gebruikt saboteurs en windzangers.
- tekenaar.js tekent onzichtbare eenheden niet (`e.onzichtbaar`).
- Engelse teksten en alle getallen: door Claude, na te lezen.
- Test: `tests/level9_75.mjs` (10 controles).

## 0.76.0: level 10 Mournkeep is speelbaar: Wessel bevrijden en het slot
- Level 10 (Duke Ottger) staat open na level 9. Nieuwe kaart `rouwburcht`, kasteel met drie ringen, landschap rouw (regen, dode bomen, raven), kerk met begraafplaats achter het kasteel.
- **Doeltype D** (js/bevrijding.js): Wessel zit in de **Raaftoren** (object RAAFTOREN 43, decor van niemand, dus onkwetsbaar) tussen de buitenste en de middelste ring, aan de achterkant. Breng een soldaat naar de deur (binnen 1,7 tegel) en houd 15 seconden achter elkaar stand; de taakbalk telt af. Ottger vecht niet: zijn koningsfiguur kan niet sneuvelen (`beschermKoning`).
- **Reinouts gat**: de buitenste ring heeft een open stuk van 3 tegels zonder muur (kastelen.json `open: ['rechts']`, kaart.js). Rood herbouwt dat niet, want het hoorde nooit bij zijn muur.
- **Het slot**: is het doel gehaald, dan staakt het gevecht (strijd.js `staak`: niemand beweegt of vecht nog), de camera gaat naar de toren en er volgen drie kaartjes (Wessel, Wessel, Ottger, elk 6 s). Daarna het winstscherm met de epiloog in `uit`. `beslis('gewonnen', { staak: true })` laat de vijanden in leven (Ottger blijft).
- Rood: alles wat hij heeft, beste startgoud, lijfwacht van 4 zwaardvechters, 16 wachters, eerste aanval na 90 s, saboteurs en zieners vanaf aanval 1, ruiters vanaf 2, plus een verborgen reserve van 24 man (js/reserve.js). Geen beloning na level 10.
- Engelse teksten (intro, Reinout, slot, epiloog) en alle getallen: door Claude, na te lezen.
- Test: `tests/level10_76.mjs` (11 controles: toren, gat, bereikbaarheid, kerkhof, bescherming, reserve, 15 s, staken, winst, epiloog).

## 0.76.1: tutorial na een speelsessie van Karel

- Geen klok meer in de nachtlessen: het leger van Ottger valt pas aan na "Hold" (de oude grens van 150 s, die ook tijdens het lezen doorliep, is weg).
- Wachtende vijanden in de opmars vechten niet en worden niet beschoten (ook niet door boogschutters op de poortmuur of door de burcht); pas na laatOpmarsLos (strijd.js `wachtBuiten`).
- Zolang een kaartje van de gids openstaat, lopen de klokken van de tutorial niet. Bij avond en nacht staat dan alles stil, ook het leger; overdag leeft het dorp door (main.js).
- Volgorde: de voorraadkamer is les 2. Gesprek met Wessel nu na het huis (les 5), Reinouts opmerking bij de boomgaard.
- 60 hout extra bij het begin van de proloog (120 in totaal; de bouwlessen kosten 95), zodat niemand op hout hoeft te wachten.
- Teksten van boomgaard, huis, volk en belasting kloppen met de vaste populariteit ("in battle ..."). Na te lezen.
- Avond: geen 20 s vrije tijd meer; meteen een kaartje van Bartholt ("To the walls"), dan 8 s schemer en de nacht.
- Kiesles in de nacht telt alleen als je precies die soort gekozen hebt.
- Gevonden met de nieuwe test: (a) de gouden plek "Wall here" lag op de grond en stuurde de soldaat naast de muur; nu op de bovenkant (main.js plekNaarScherm met `boven`). (b) Het oog uit les 10 bleef aan in de muurles, waardoor een tik op de muur als grond telde; het oog gaat nu uit bij elke muurles. (c) In de logboekles verdween de gids zodra het logboek open was; nu wijst hij het portret om te sluiten. (d) Bij bevel-lessen kijkt de camera eerst naar je nieuwe soldaat en na het kiezen naar de doelplek (die lag soms onder de knoppen).
- Bartholts raad over de eerste gebouwen staat niet meer in de proloog, maar is het eerste bericht in elk ander level (campagne.json `eersteBericht`, verhaal.js, modus.js).
- Test: tests/proloog70.mjs speelt de hele tutorial met een trage lezer (4 s per kaartje) en alleen tikken waar de gids wijst, plus level 1. proloog35, proloog40 en verhaal31 bijgewerkt (verhaal31 houdt zijn 5 oude fouten).

## 0.76.2: einde van de tutorial en de oogles (Karels feedback van 18 november)

- Ontvoering zodra Karel in de storm op de helft van zijn leven staat (lager kan niet). Vangnet blijft: 5 minuten nacht of burcht onder 40%.
- De ruiter rijdt over een echte route (wegvinden, team rood, poorten open) van de burcht door de vier oostpoorten naar buiten, niet meer over de muren. In en net achter een poortdoorgang is hij even onzichtbaar, zoals gewone eenheden (effecten worden boven alles getekend). Ritduur volgt de lengte van de route (4,5 tegels per seconde, minstens 8 s).
- Tegelijk trekt het hele leger van Ottger zich terug naar buiten (strijd.js `trekTerug`, `tak.aftocht`): ze vechten niet meer en worden niet meer aangevallen. Wie geen weg heeft (bijvoorbeeld op een muur) blijft staan.
- De ruiter in kleur: bruin paard met witte bles, rood dekkleed met gouden zoom, stalen harnas en helm, rode mantel en pluim. De banier blijft zwart (de Rouwbanier) met een zilveren rand. Na te bekijken op de iPhone.
- Oogles: aan het begin van les 10 (soldaat sturen) gaat het oog uit en vraagt de gids altijd naar het oog, ook als de speler het eerder al eens aantikte (toen sloeg de gids de stap over).
- Melding: "A rider breaks out of the keep... he has Wessel! The Mourning Banner is falling back with him." Na te lezen.
- Test: tests/proloog77.mjs (oog, ontvoering, route, aftocht, scène). proloog43 meet nu het hoogste aantal binnen tot de ontvoering.

## 0.76.3: oogles, pauze, ruiter en lijfwacht van Karel (Karels feedback van 18 november)

- Grondles (les 10) in vaste volgorde: 1. het oog (ring om het oog, nog geen gouden plek), 2. de nieuwe soldaat kiezen, 3. de gouden plek. Het bevel telt alleen na het oog en op of vlak naast de plek (1,5 tegel; was 4). Zonder oog: melding "First tap the eye...".
- De gouden plek van de grondles ligt op open grond waar niemand binnen 2,5 tegels staat; loopt er toch iemand op, dan schuift de plek op (proloog.js `vrijeGrondplek`). Eerst lag hij klem tussen twee muurstukken, midden tussen Karel, Reinout en het garnizoen.
- Pauze zonder trillen: als het spel stilstaat (menu, titel, kaartje 's nachts) wordt de vorige plek van elke eenheid gelijk aan de huidige, zodat het tekenen tussen twee rekenstappen niet blijft heen en weer springen (main.js `stilzetten`).
- Ruiter: zit in het zadel (bovenbeen naar voren, onderbeen langs de flank, heup op het zadel), 20% kleiner; bij een poort vervaagt hij geleidelijk (ook de fakkelgloed) in plaats van ineens weg te springen.
- Lijfwacht van Karel: bij het begin van de nacht staat Karel aan de oostkant van de burcht met 20 zwaardvechters op vaste posten om zich heen (proloog.js `zetLijfwacht`, strijd.js `karelWachtDenk`). Niet te kiezen of te besturen (leger.js `kies`); ze vechten alleen met wie binnen 2,5 tegels van hun post komt en lopen daarna terug. Karel houdt zelf ook zijn plek. Zolang er nog 5 of meer leven, raakt Karel geen leven kwijt. Gemeten in proloog43: van de storm tot de ruiter ongeveer 50 s (was 16 tot 21 s). Na herladen worden de wachten opnieuw gemarkeerd via `s.lijfwacht`.
- Tests: proloog77 (volgorde oogles, vrije plek, pauze, lijfwacht), proloog35 en proloog43 bijgewerkt.

## 0.76.5: nachtlessen pas klaar als het leger er staat, lijfwacht blijft op zijn post (Karels feedback van 18 november)

- Nachtles 2 (boogschutters naar de poortmuur) en 4 (ridders achter de poort) zijn pas klaar als de gestuurde groep stilstaat en er minstens één op de plek staat (boogschutters: op de muur). Onderweg staat in de taakregel "...: on their way...". Pas daarna komt de poortles, en pas na "Hold" valt het leger aan.
- Lijfwacht van Karel: geen wraak en geen bevelen meer; een wacht vecht alleen binnen 3 tegels van zijn post, breekt een achtervolging af en loopt terug. Gemeten: verst 3,5 tegel van de post.
- Grondles: de gouden plek ligt buiten het loopgebied van Karel en Reinout (minstens 6 tegels van de burcht) en moet bereikbaar zijn voor de soldaat van de les; lukt dat niet, dan een bereikbare plek dichterbij. Eerst kon de plek achter een dichte poort liggen, en dan lukte geen enkel bevel.
- Muurles: kiest een stuk muur waar de soldaat van de les echt kan komen.
- Tests: proloog70 (wacht op aankomst in de nachtlessen), proloog43 (afstand lijfwacht), proloog77 (testsoldaat op een bereikbare plek).

## 0.76.6: in de tutorial alleen wat de les vraagt (Karels feedback van 18 november)

- Overdag (de lessen) kun je alleen doen wat de les vraagt (proloog.js `mag`, `magKiezen`):
  - Soldaten kiezen alleen in de grond- en muurles, en dan alleen de soldaat van de les (leger.js `zetKiesFilter`). Ook Alle, Kader en dubbeltik kiezen niets anders.
  - Het zwaard (legerpaneel) is overdag dicht; de buidel en de voorraadbalk alleen in de lessen over je volk en de belasting; het oog alleen in de grondles; het portret (logboek) alleen in de logboekles. Dichte knoppen zijn grijs (ui.js `beperkKnoppen`, klasse `tut-dicht`).
  - Een tik op de kazerne opent het paneel alleen in de opleidles; de voorraadkamer (handel) en poorten doen overdag niets.
  - Het kazernepaneel gaat vanzelf dicht zodra de opleidles klaar is (stond na twee soldaten nog open).
- 's Nachts is het leger vrij te besturen, behalve de lijfwacht. In de poortles kiest een tik bij de poort geen soldaat meer (de boogschutters op de muur ernaast werden gekozen in plaats van dat de poort dichtging; dan bleef de gids om "None" vragen).
- Tests: proloog70 (knoppen en kiezen in de huisles), proloog35, proloog77 bijgewerkt.

## 0.76.7: belastingles, nachtlessen, posten en het einde (Karels feedback van 18 november)

- Belastingles: alleen de omcirkelde stand telt; de andere belastingknoppen zijn dicht tijdens de les (gids.js `belastingDoel`). De zin noemt de stand bij naam. Eerst liet elke knop de les doorgaan.
- Bovenbalk (voorraad) niet meer doorzichtig: de tik wordt geblokkeerd met `tut-klik` (alleen pointer-events), zonder hem grijs te maken.
- Bij het begin van de nacht glijdt de camera in 3 s naar het aanvallende leger (camera.js `glijNaar`, met zachte start en landing).
- Nachtlessen: na een goed bevel zegt de gids "Your archers/knights are on their way..." (geen "Tap the golden spot" meer), er komt een melding, en de keuze vervalt (de hint "31 soldiers selected" weg). Klaar zodra er minstens één op de plek staat en een derde van de groep stilstaat (eerst moest iedereen stilstaan).
- Kiesles: valt de groepsknop (bijvoorbeeld Knight) buiten de rij, dan zegt de gids "Swipe the row of groups sideways to find Knight, then tap it."
- Bij "Hold" krijgt elke soldaat van de speler op de grond een vaste post (zijn plek, of zijn bestemming als hij nog loopt). Hij vecht alleen binnen 3 tegels en loopt terug (strijd.js `karelWachtDenk` met `e.post`); een nieuw bevel heft de post op (leger.js `stuur`). Eerst liepen de ridders achter de poort om, om te gaan vechten.
- Einde: eerst een gesprek van vier kaartjes (Bartholt ziet de ruiter, Wessel, Karel, Bartholt houdt hem tegen), daarna rijdt de ruiter weg, dan de scène (nu negen kaarten). De camera glijdt mee. Open berichten worden eerst weggehaald, anders verbergen ze de kaartjes.
- Gemeten in proloog43: storm tot ruiter 27 tot 83 s (wisselt per keer).
- Tests: proloog35 (82), proloog43 (33), proloog70 (43), proloog77 (31), proloog40 (22).

## 0.77.0: het spel blijft liggend, ook als de telefoon rechtop staat

- Probleem: een iPhone negeert `orientation` in het manifest en laat een webapp niet vastzetten in liggende stand (`screen.orientation.lock` bestaat in Safari niet). Wie de telefoon rechtop hield, kreeg de melding "Turn your phone sideways".
- Nu: staat de telefoon rechtop, dan draait het spel zelf 90 graden en blijft het liggend. Het meetscript in index.html zet de klasse `gedraaid` op `<html>` en rekent de opmaak in de liggende maat (`--app-w` lang, `--app-h` kort, `--scherm-w/h` de echte schermmaat). css/stijl.css draait `body` (`translateX(--scherm-w) rotate(90deg)`); de bovenkant van het spel staat dan rechts op het scherm, dus draai de telefoon tegen de klok in om hem goed te lezen.
- Nieuw: js/scherm.js (`naarSpel`, `deltaNaarSpel`, `vak`, `spelBreedte`, `spelHoogte`) zet vingerplekken en schermmaten om. Gebruikt in invoer.js (kaart schuiven, knijpen, tikken, kader), ui.js (rijen knoppen schuiven) en gids.js (ringen, pijlen en zinnen van de gids).
- CSS: `vw` en `vh` zijn vervangen door `--vw` en `--vh` (meegedraaid), en `env(safe-area-inset-*)` door `--sa-*`, die bij een gedraaid scherm van kant wisselen (de uitsparing van de iPhone zit dan links in het spel).
- De melding "Turn your phone sideways" verschijnt niet meer. Ingesloten in een andere pagina (het artifact) blijft alles zoals het was.
- Waar de browser het toestaat (Android als app) wordt de stand bovendien echt vergrendeld (`screen.orientation.lock('landscape')`).
- Tests: tests/gedraaid77.mjs (19 controles: staand en liggend, omrekening van vingerplekken, tik op de hamer, veeg, draaien van de telefoon, app op het beginscherm, ingesloten). Bestaande tests schermmaat48, hud35, beeld59, proloog35 (82) en proloog77 (31) groen. aanraking.mjs faalde al voor deze wijziging ("doel kreeg schade (katapult)"), zonder verband met het scherm.
- NIET op een echte iPhone getest. Te controleren door Karel: of de veilige randen kloppen (uitsparing en onderbalk), of tikken precies landen, en of het opstarten als app van het beginscherm direct liggend is.

## 0.77.1: tutorial, oogles, rood bij de oostmuur, lijfwacht (Karels feedback van 19 november)

- Grondles: zolang het oog niet is aangetikt, is de soldaat niet te kiezen, ook niet met een tik precies op hem (proloog.js `magKiezen`). Volgorde: oog, dan soldaat (gouden plek op hem), dan de plek.
- Nachtlessen: zolang het leger buiten wacht, kiest een tik op de kaart geen soldaat (`magTikKiezen`); kiezen gaat via het zwaard en de groepen. Eerst verving één aangetikte soldaat de hele groep.
- Bij "Hold" gaan alle poorten van de burcht op slot (proloog.js `sluitAllePoorten`, ook na herladen in het beleg). Rood heeft dan geen route, loopt niet meer om naar een andere poort maar slaat op de oostmuur en de poort. Bij het verraad gaan alle poorten open. Gemeten: rood bleef tijdens het beleg minstens 18,5 tegel oostelijk van de burcht.
- Lijfwacht van Karel: blijft stilstaan en slaat alleen wie binnen zijn bereik komt, tot Karel zelf een rode soldaat aanvalt; dan gaat de hele lijfwacht los en vecht vrij (strijd.js `lijfwachtLos`).
- Tests: proloog77 (tik op de soldaat voor het oog), proloog43 (poorten op slot, rood blijft oost, lijfwacht los), proloog70, proloog35, proloog40 groen.

## 0.77.2: geen leeg veld met knoppen meer vóór het beginscherm

- Probleem (Karels screenshot, 19 november): bij het opstarten stonden eerst alleen de knoppen (adviseur, hamer, zwaard, tandwiel) op een donker veld, en pas daarna kwam het beginscherm. De knoppen staan al in index.html; het beginscherm komt pas als main.js klaar is met laden.
- Nu: `#laden` in index.html dekt alles af met hetzelfde schilderij en dezelfde donkere rand als het beginscherm (css/stijl.css). main.js laat hem vervagen en haalt hem weg direct na `toonTitel()` (of meteen als het spel zonder beginscherm start). Vangnet: na 20 s verdwijnt hij hoe dan ook; een foutmelding (`#fout`) ligt erboven. Het schilderij wordt vooraf geladen (`<link rel="preload">`).
- Test: tests/gedraaid77.mjs controleert dat `#laden` tijdens het laden de knoppen afdekt en daarna weg is (21 controles). schermmaat48, hud35 en proloog35 groen.
- NIET op de iPhone gezien: Karel, kijk of het opstarten nu direct het schilderij toont.
## 0.77.3: grotere lijfwacht en kruisboogschutters op de binnenmuur (Karels wens van 19 november)

- Lijfwacht van Karel: 30 zwaardvechters (was 20).
- Nieuw: 15 kruisboogschutters op de muur van de binnenste ring, gelijk verdeeld rondom (proloog.js `zetMuurwacht`, `s.muurwacht`). Ze houden hun plek (`e.vastePost`): niet te kiezen, lopen nooit weg, schieten alleen op wat binnen hun bereik komt (strijd.js). Na herladen opnieuw gemarkeerd.
- Gemeten in proloog43: verraad tot ruiter 29 tot 34 s.
- Tests: proloog77 (35, met muurwacht), proloog43, proloog70, proloog35, proloog40 groen.

## 0.77.4: wachtscherm 10 seconden met knop "Continue to level" (Karels wens van 19 november)

- Het verhaalbeeld voor een level staat nu 10 seconden (was 20; `CONFIG.verhaalbeeldSeconden`). Daarna stopt de zandloper, verdwijnt de balk en komt de knop "Continue to level"; pas na een tik begint de briefing (of het level). Wie nog niet klaar is met lezen, kan dus doorlezen.
- Bij heropenen van het spel verschijnt het wachtscherm niet nog eens voor hetzelfde level (localStorage `burcht-banier.beeldGezien`); kies je een level op de kaart, dan komt het wel.
- Tests: tests/hulp_beeld.mjs (`autoVerder`) tikt de knop automatisch; toegevoegd aan de tests die het beeld passeren. beeld59 aangepast (14 controles groen). hut36 faalt op "briefing door Gesina", ook zonder deze wijziging.
- NIET op de iPhone gezien: de plek van de knop boven het blauwe lint, ook in de gedraaide stand.

## 0.77.5: level 4 (The Fen) later en rustiger, zodat je tijd hebt om voor te bereiden (Karels feedback van 19 november)

- Probleem: de eerste aanval kwam al na 150 s, terwijl je maar 1 soldaat, 30 goud en 4 boeren hebt. Gemeten met een bot die zuinig speelt (kazerne, daarna boogschutters en ridders zodra er goud is, alles naar de hut): hij had op 150 s 6 tot 8 soldaten en verloor rond 320 s, omdat golf 3 (5 man met 2 sluipmoordenaars) zijn hele leger in ongeveer 12 s wegveegde.
- Nu (data/campagne.json, level 4, `doel.golven`): eerste golf na 240 s (was 150), 90 s tussen golven (was 70), begin 2 man (was 3), 1 erbij per golf, hooguit 3 (was 8). Dat zijn drie golven: 2, 3 en 3 man (op 240, 330 en 420 s).
- Gemeten met dezelfde bot (belasting Geen, Low en High, versneld 8x): alle drie de keren de 8 minuten gehaald, hut op 879 tot 896 van 900. Daarvoor testte ik 3 en 4 golven van 2 tot 6 man: bij golven van 4 of meer man verloor de bot.
- Tests aangepast: hut70 (klok 3:5x of 4:00, "Wave 1 of 3", 29 controles groen), bouwstraal38 (nieuwe golfwaarden).
- Aannames, NIET op de iPhone gespeeld: de bot is een ondergrens (geen huizen, geen eigen economie), een echte speler met meer boeren heeft meer soldaten. Of drie golven nog spannend genoeg zijn moet Karel beoordelen; dit is eenvoudig op te schroeven via `max` en `erbij`.
- Niet aangepast, wel opgemerkt: het garnizoen van het tentenkamp (`rood.garnizoen`, 40 soldaten) stond bij mijn meting op 0 vijanden aan het begin van het level. Nog uitzoeken of dat zo hoort.

## 0.77.6: level 4 duurt 10 minuten (Karels wens van 19 november)

- Hut houden: 600 s (was 480 s; `doel.duur` in data/campagne.json). De intro zegt nu "ten minutes"; de melding van Gesina rekent het zelf uit.
- Met 600 s en 90 s tussen golven kwam er een vierde golf bij (op 510 s). Dat brak mijn zuinige testbot twee van de drie keer bijna (hut op 365 en 240 van 900). Daarom nu 120 s tussen golven: nog steeds drie golven van 2, 3 en 3 man, op 240, 360 en 480 s, en daarna 2 minuten zonder nieuwe golf.
- Gemeten met de bot (versneld 8x): belasting Geen en Low halen de 10 minuten met de hut op 897 en 899 van 900. Belasting High verloor een keer: zijn leger sneuvelde in golf 2 en met hoge belasting kreeg hij geen goud meer voor nieuwe soldaten. Dat is een eigenschap van de bot, geen bewijs dat het level te zwaar is; een speler koopt wel nieuwe soldaten.
- Tests: hut70 (29 controles, 4 minuten naar 10), hut36 (tijd om op 599 s). NIET op de iPhone gespeeld.
- Nog te doen in de projectdocs: campagne-verhaal.md noemt nog "8 minuten" als voorstel.

## 0.77.7: level 4: de vijand komt niet meer met vlammenwevers (Karels wens van 19 november)

- De golven van Brandt (`doel.golven.leger` in data/campagne.json) bestaan alleen nog uit sluipmoordenaars, boogschutters en ridders. De vlammenwever die vanaf de derde golf meekwam is eruit.
- Het garnizoen en `rood.leger` van level 4 hadden al geen vlammenwevers. De 80 vlammenwevers na het ritueel blijven van jou.
- Gecontroleerd: hut70 (29 controles). Niet opnieuw gemeten met de bot; zonder vlammenwever wordt de derde golf zwakker.

## 0.77.8: level 4: golven 4 keer zo groot, vlammenwevers komen aanlopen (Karels feedback van 19 november)

- Golven van Brandt (`doel.golven` in data/campagne.json): begin 8 man (was 2), 4 erbij per golf (was 1), hooguit 12 (was 3). Nog steeds drie golven: 8, 12 en 12 man op 240, 360 en 480 s.
- De 80 vlammenwevers na het ritueel verschijnen niet meer uit het niets. Ze stappen aan de linkerrand van de kaart binnen (`hoek.x` 0), per 5 man elke 1,5 s (`perBatch`, `tussen`), en lopen naar een verzamelplek 14 tegels verder (`loop`, js/doel.js `loopNaarVerzamelplek`, via `leger.wandel`). De camera kijkt naar het midden van die route. Je kunt ze kiezen en sturen zodra ze er zijn; je eigen selectie verandert niet door hun komst. Het duurt ongeveer 25 s voor alle 80 binnen zijn.
- Gesina's tekst: wacht tot ze verzameld zijn en stuur ze dan naar Brandt.
- Tests: versterking71 aangepast (42 controles groen: eerst een groepje van 5 aan de rand dat naar binnen loopt, daarna alle 80, het kamp is te winnen). De tweede speelronde gebruikt nu de testknop voor winst, want een tijdsprong laat alle golven tegelijk los. In de tests en bot-runs stuurde ik de koning eerder per ongeluk mee in een aanval; dat is nu uit de test gehaald. hut70 groen.
- Meting met de zuinige bot (zonder huizen of eigen economie, 7 soldaten op 240 s): verliest nu op 320 s tegen de eerste golf van 8 man. Dat is een ondergrens; een speler met meer boeren, kazernes en muren heeft meer. NIET op de iPhone gespeeld. Wil Karel het milder: `begin`, `erbij` en `max` in campagne.json.
- Het garnizoen van het kamp (40) bestaat wel: mijn eerdere melding dat het op 0 stond was een fout in mijn meetfilter.
- hut70: de aanloop-simulatie is van 60 naar 25 s, want een golf van 8 man sloopt de onverdedigde hut anders al tijdens de test (29 controles groen).

## 0.77.9: level 4: laatste golf 20 man, 60 soldaten in het kamp (Karels wens van 19 november)

- Golven van Brandt: 8, 12 en een laatste golf van 20 man (nieuwe instelling `doel.golven.laatste` in data/campagne.json, js/doel.js `stuurGolf`). Nog steeds op 240, 360 en 480 s.
- Het tentenkamp heeft 60 soldaten (was 40): 30 sluipmoordenaars, 18 boogschutters, 12 ridders (`rood.garnizoen`, zelfde verdeling als eerst).
- `MAX_VIJANDEN` in strijd.js van 90 naar 110, anders kon de laatste golf worden afgekapt als het kamp (60) en overgebleven golven samen boven de 90 kwamen.
- Tests: nieuw golven77 (5 controles: 60 in het kamp, golven 8, 12 en 20), versterking71 aangepast aan 60 (42 groen), hut70 groen. In de test van het kamp innemen houdt de speler met alle 80 wevers nog ongeveer 11 over (was 39 tot 43 bij 40 kampsoldaten), dus het kamp is nu aanzienlijk zwaarder. NIET op de iPhone gespeeld.
- Open punt 0.77.9 (balans, NIET opgelost): met 60 kampsoldaten verliezen de 80 vlammenwevers in versterking71 ("het level is te winnen met de wevers" faalt, 3 van 4 runs; één run won met 11 wevers over). Een proef met 120 wevers won schoon (56 over). De test stuurt alle wevers als één blok en gebruikt geen eigen soldaten, dus een speler die slimmer speelt doet het beter. Keuze aan Karel: 120 wevers (`doel.versterking.aantal`), of minder kampsoldaten (`rood.garnizoen`), of laten zoals het is.
- versterking71: de controle "ieder op een eigen tegel" van het garnizoen is losgelaten naar "minstens 55 van 60", omdat een enkeling al loopt als de test meet.

## 0.77.10: level 4: 120 vlammenwevers (Karels keuze van 19 november)

- `doel.versterking.aantal` van 80 naar 120 (data/campagne.json). Ze lopen nog steeds in groepjes van 5 binnen, nu ongeveer 40 s lang. Gesina's tekst en de melding noemen het getal zelf.
- Lost het open punt van 0.77.9 op: in versterking71 wint de speler het kamp van 60 nu met ongeveer 40 wevers over (eerder 120 wevers: 56 over; 80 wevers: meestal verloren). Test: 42 controles groen. NIET op de iPhone gespeeld.

## 0.77.11: level 4: golven van 12, 20 en 25 man (Karels wens van 19 november)

- Golven van Brandt (`doel.golven` in data/campagne.json): begin 12, erbij 8, max 25, laatste 25. Dus 12, 20 en 25 man op 240, 360 en 480 s. Test golven77 (5 controles) groen, hut70 groen.
- `MAX_VIJANDEN` in strijd.js van 110 naar 130 (kamp 60 plus overgebleven golven van 12, 20 en 25).
- NIET gemeten met de bot en NIET op de iPhone gespeeld. Mijn zuinige bot verloor al tegen 8 man op 240 s; dit is drie keer zo zwaar voor wie weinig soldaten heeft. De winnende opstelling hangt van jouw economie en muren af. Mijn schatting is dat een speler zonder kazerne en muren dit niet haalt.

## 0.77.12: fout bij een huis neerzetten naast een ander huis (Karels schermafbeelding, level 4)

- Foutmelding: "TypeError: undefined is not an object (evaluating 't.beeld.beeld')" in tekenaar.js. Oorzaak: `maakSchim` koos het plaatje van de groene schim voor ieder gebouw met varianten op zijn buren (bedoeld voor muren). Een huis heeft drie losse varianten (op toeval); met een huis ernaast kwam er een nummer buiten de lijst uit en was het plaatje leeg. Een gebouw met `kies: 'toeval'` kiest nu net als het echte gebouw (`tegelToeval(x, y, 4)`), plus een terugval op variant 0 en een vangnet bij het tekenen.
- Test: nieuw schim77 (alle 17 bouwwerken, los en naast buren). hut70 groen. Zoals bij elke melding van Karel: niet op de iPhone nagespeeld, wel de fout in de browser nagebootst en weg.

## 0.78.0: geluidseffecten (stap 46)

- Nieuw: `js/geluid.js` (geluidsmotor met Web Audio), `data/geluiden.json` (lijst, volume en minimale tussentijd per geluid) en `geluid/` (54 mp3's, 1,3 MB). Gemaakt met ElevenLabs Sound Effects, door Karel gekozen op 20 november 2026 uit 118 varianten. Zie projectdoc `claude/geluiden-status.md`.
- iPhone: de audio gaat pas aan bij de eerste aanraking (`ontgrendel`). Daarvoor is alles stil.
- Positie: een geluid met een plek op de kaart klinkt zachter naarmate het verder buiten beeld is, en wat zachter ver uitgezoomd. Hooguit 14 tegelijk; per geluid een minimale tussentijd; elke keer een willekeurige variant met een iets andere toonhoogte (7 procent).
- Waar het klinkt: elke knop (ui_click, sluit/terug ui_back); soldaat kiezen, lopen, aanvallen; belegeringsbevel; bouwen, slopen, bouwen geweigerd; opleiden (per kazerne een eigen geluid, plus een kreet); verkopen (munten); werkers (bijl, beitel, fruit, hooi, oven); boom valt en wordt weggesleept; goederen afgeleverd; voorraad vol; zwaard, bijl, dolk, zwaar zwaard van Karel; pijl, kruisboog, vuurbal; inslag van pijlen (vlees, schild, steen); bloed, sneuvelen, vermoorde burger; genezen; charge van de ruiter; ladder tegen de muur en omgeduwd; muur stort in, gebouw kapot; levelkaart.
- Menu achter het tandwiel: "Sound: on/off" en een volumeschuif, bewaard in localStorage (`aldervale.geluid`).
- Ronde 2 (zelfde dag, 34 goedgekeurde varianten erbij, samen 88 bestanden, 3,4 MB, 75 geluiden): stormram, katapult (afvuren en inslag), slag op een gebouw, poort kapot, poort open en dicht (eigen poort aantikken), belegeringstoren krijgt bevel, brand, hoorn bij elke aanval, koning valt, eenheid vrijgespeeld (eindscherm), aftelling in de laatste 10 s van de aanvalsklok, dialoog (verhaalbericht), zandloper (verhaalbeeld), voetstappen bij een loopbevel (gras) of de muur op (steen), ladder beklimmen. Extra varianten van pijl, bijl, beitel en knop.
- Omgeving: een lus per landschap (`omgeving` in data/geluiden.json): proloog dorp, groen bos, veen moeras, meer, kloof en polder rivier, rouw regen, de rest wind. Kerkklok af en toe in de proloog en level 10. Donder bij elke bliksem in level 10 (sfeer.js). In de achtergrond staat de audio stil.
- Niet gebruikt: drawbridge (geen ophaalbrug in het spel), amb_battle_far, build_working, build_done, horse_gallop.
- Muziek maakt Karel zelf.
- NIET op de iPhone gehoord. Volumes per geluid zijn geschat (na te stellen).

## 0.78.2: geen omgevingsgeluid op het startscherm (Karels melding van 20 november)

- Het water (of ander omgevingsgeluid) klonk ook op het startscherm. Nu draait de omgevingslus zacht naar nul zolang het startscherm of de levelkaart open is (`geluid.zetStil`, main.js: `titelOpen` of `#titelscherm` zichtbaar), en komt terug in het spel. Knoppen klinken wel.
- Test geluidmix78 uitgebreid (12 controles).

## 0.78.3: geluid zakt geleidelijk weg (Karels melding van 20 november)

- Wat al klinkt volgt de camera (elke 0,1 s): uitzoomen of wegschuiven maakt het geleidelijk zachter, terugkomen weer harder. Eerst bleef een geluid op zijn beginvolume tot het af was.
- Rand van het scherm: geen harde grens meer; tot 80 pixels buiten beeld loopt het volume af naar stil.
- Zoom: stil vanaf 0,6 (was 0,45), vol vanaf 1,6. Het laatste stuk uitzoomen is dus helemaal stil; bij de startzoom 1,2 ongeveer 60 procent.
- Een verdrongen geluid draait in ongeveer een halve seconde weg in plaats van in 0,15 s.
- Test geluidmix78: 13 controles groen; geluid46 groen.

## 0.78.4: dertig hinderlagen met een sluipmoordenaar in level 4 (Karels wens van 20 november)

- Nieuw: `js/sluipers.js`. Op de kaart van The Fen liggen 30 onzichtbare plekken, verspreid over de hele kaart (raster over de kaart, vast zaad 404, dus elke keer dezelfde plekken). Loopt een werker of soldaat van jou binnen 1,3 tegel van zo'n plek, dan duikt er uit het niets precies één rode sluipmoordenaar naast hem op, en die valt aan. Elke plek werkt één keer. Rood zelf lost niets uit.
- De plekken liggen op droog land dat begaanbaar is, minstens 13 tegels van jouw kasteel, minstens 6 van de hut en minstens 4 van elkaar. Zo komt er niet meteen een sluipmoordenaar bij je eerste werkers.
- De stand (welke plekken al gebruikt zijn) staat in localStorage, dus herladen geeft ze niet opnieuw. Bij "Start over" staan alle 30 weer klaar.
- Instelling: `sluipers` bij level 4 in `data/campagne.json` (aantal, soort, straal, mijdKasteel, mijdHut, zaad). Nieuw in strijd.js: `duikOp(soort, vak)`.
- Test: nieuw sluipers78 (22 controles: 30 plekken, verspreid over vier kwarten, werker en soldaat lossen uit, één keer per plek, rood niet, herstart). 
- Let op: de plekken liggen verspreid, dus werkers die ver weg hout halen kunnen er ook op lopen. De aantallen en afstanden zijn schattingen en niet op de iPhone gespeeld. Balans met de 60 rode soldaten en de golven van 12, 20 en 25 niet opnieuw uitgeprobeerd.

## 0.78.5: level 6 (De Reuzenrug) moeilijker en als werkplaats (Karels wensen van 20 november)

- Elke bouwloods staat nu in een eigen versterkte buitenpost, ongeveer 21 tegels van het kasteel van rood (eerder 11): ringmuur van 7 bij 7 met hoektorens, wachttorens en een poort naar jouw kant. Het erf is vrij voor het garnizoen. Nieuw in `js/kaart.js` (5f, `ontwerp.posten` in data/kastelen.json, `kaart.posten`); `js/loodsen.js` zet de loodsen in het midden van de posten en negeert een bewaarde stand met oude plekken.
- Bewakers: `rood.postGarnizoen` in campagne.json (level 6: 4 ridders, 2 zwaardvechters, 6 boogschutters, 4 kruisbogen per post, dus 32). `strijd.js` `maakPostGarnizoen`: zwaardvolk dicht bij de poort, schutters achter op het erf. Wordt een bouwwerk bij een post geraakt, dan slaat het garnizoen alarm en rukt 30 s lang tot 16 tegels uit op wie het deed (`alarmPost`), zodat katapulten buiten bereik niet ongestraft schieten.
- Bouwloods heeft 1000 leven (was 360). Een loods achter de muur kan alleen door schutters of katapulten worden beschoten, of nadat de muur of poort is gesloopt.
- Werkplaatssfeer: vier nieuwe getekende gebouwen in `js/kunst.js` (geen plaatjes nodig): houtkraan, werkbank met zaag, houtstapel, half gebouwde stormram op schragen (OBJECT 44 tot 47). Ze staan in `werven` (9 kleine werven verspreid over de kaart, `kaart.js` 5g) en rond het rode kasteel.
- Geschrapt op Karels verzoek: de smederij (nu ook uit level 3, twee stuks) en de mijningang in level 6. Het plaatje en de objectsoort blijven bestaan voor oude opslag.
- Tests: nieuw posten79 (19 controles). ronde39 aangepast aan de posten. NIET op de iPhone gespeeld. Aantallen bewakers en levens zijn schattingen (na te stellen). De garnizoenen staan niet op de muren zelf.

## 0.79.0: Siege Engineer en trebuchet, de steenwachter eruit (Karels wens van 20 november)
- De steenwachter (golem) is uit level 6 gehaald: geen beloning meer, niet meer in het rode leger en niet meer op te leiden (economie.json: kazerne "geen"). De eenheid blijft in de code, zodat de proloog en de oude tests blijven werken.
- Nieuwe beloning van level 6: de Siege Engineer (ingenieur), op te leiden in de belegeringswerkplaats, vanaf level 7. Soldaat met hamer (soldaten.js: ingenieur, in code getekend).
- De ingenieur bouwt een trebuchet (machines.js: trebuchet, in code getekend). Knop Trebuchet in de legerbalk zodra een ingenieur gekozen is, daarna een tik op een vrij vak. Bouwtijd 20 s, daarna staat de trebuchet vast.
- Trebuchet (economie.json): staand, alleen bouwwerken, bereik 14 (katapult 9), dode zone 5, schade 70 per worp, een worp per 8 s, 220 leven. Hij schiet alleen zolang zijn ingenieur (levend, binnen 3,5 tegels) erbij staat. Maximaal 2 per kant tegelijk (regels.strijd.trebuchetMax). Een nieuw bevel aan de ingenieur stopt het bouwen.
- Rood gebruikt ze ook: vanaf aanval 2 komen er rode ingenieurs mee (level 6), die zelf een plek kiezen op 6 tot 12 tegels van een bouwwerk van jou en daar een trebuchet bouwen. Bartholt waarschuwt er voor. Kill de ingenieur, dan zwijgt de machine.
- Nieuw wachtschermbeeld voor level 6 (Lambrecht met de trebuchet, door Karel gemaakt met Gemini) en nieuwe verhaaltekst, uit-tekst en wessel-tekst (Engels, na te lezen).
- Alle getallen zijn schattingen (na te lezen): bereik, dode zone, schade, bouwtijd, kosten 35 goud en 25 planken, maximum 2.
- Test: tests/trebuchet80.mjs (18 checks). mystiek27 en ronde39 aangepast aan de steenwachter.
- Trebuchet bijgewerkt (Karels opmerkingen): de sprite stond 10 pixels te hoog (zweefde), nu staat de voet op de grond (machines.js, AY 72). Na elk schot zwaait de arm door: gespannen, recht omhoog, voorover, daarna met de windas terug (drie beelden, `e.schotTijd`, tekenaar.js). De steen is groter, vliegt in een hoge boog met schaduw en staart (`groot`), en de schade komt pas als hij landt (strijd.js `vluchten`). Geluid: de trebuchet gebruikt de katapultgeluiden (catapult_launch en catapult_impact, impact na de vliegtijd). Bevestiging bij een bevel: "The trebuchet is going to hurl stones at ...".

## 0.79.1: Trebuchet duur, twee bouwers, nieuw ontwerp (Karels wensen van 20 november)
- De trebuchet kost 80 hout en 60 steen (economie.json, schatting, na te stellen). Je betaalt bij het bevel; stopt de bouw (een ingenieur valt of krijgt een ander bevel), dan krijg je alles terug (economie.geefAllesTerug, strijd `opTerug`).
- Een trebuchet bouwen doen nu twee vrije ingenieurs samen: ze lopen allebei naar de plek (aan de voorkant, zodat je ze ziet), en pas als ze er allebei zijn begint het hameren (20 s). Met een ingenieur gekozen kan het niet ("takes two free siege engineers"). Beide blijven daarna bij de trebuchet en draaien aan de windas zodra hij schiet. Hij zwijgt pas als beide ingenieurs weg zijn.
- Rood: twee rode ingenieurs zoeken samen een plek (zonder maat bouwt een rode ingenieur niets, en rood betaalt niets). Level 6: waves 5 en 6 sturen twee ingenieurs; een ridder minder om het aantal gelijk te houden. Bartholt en de uit-tekst aangepast (Engels, na te lezen).
- Nieuwe sprite naar Karels voorbeeld: grotere houten trebuchet met twee A-schragen, lange arm met slinger, kist met stenen als tegengewicht, trap met bordes, windas en een stapel stenen (machines.js, 100x104).
- Fix: de houding van een bouwende of bedienende ingenieur werd elke stap gereset (strijd.js krijgerStap).
- Tests: trebuchet80 uitgebreid (23 controles: kosten, twee bouwers, teruggave, beide bedienen, rood met twee). NIET op de iPhone gespeeld.

## 0.79.2: Een ingenieur volstaat, Release crew, bereikring (Karels wensen van 20 november)
- Is er maar een ingenieur gekozen, dan helpt de dichtstbijzijnde andere vrije ingenieur van je leger vanzelf mee (strijd.js bouwTrebuchet). Zijn er geen twee vrije ingenieurs: "Train another engineer first".
- Bediening zit nu aan de trebuchet vast: alleen de ingenieurs die hem bouwden (en niet losmaakten) bedienen hem (heeftBediener).
- Kies je een trebuchet, dan verschijnt de knop Release crew (index.html knop-ontkoppel, strijd.ontkoppel): de ingenieurs zijn vrij en de trebuchet zwijgt. Aanvallen blijft zoals het was: trebuchet kiezen en een bouwwerk van rood in bereik aantikken (valBouwAan).
- Plaatsen met voorbeeld: in de modus Trebuchet toont de eerste tik een groene stippelring (bereik), een rode zone (dode zone) en rode markeringen op de bouwwerken van rood die hij vanaf daar raakt (tekenaar.js, strijd.trebuchetDoelen). Dezelfde plek nog eens aantikken of de knop Build here bouwt.
- Test trebuchet80: 24 controles. NIET op de iPhone gespeeld.

## 0.80.0: Bouwmeesterfort met twee ronde ringen, level 6 in twee fasen, bouwmenu en ballista (Karels wensen van 20 november)
- Level 6, het kasteel van Lambrecht ("Builder's fort", optie C): twee ronde ringen (maat 6 en 10, 8 torens per ring, poorten voor en achter), met steigers en hamerbanieren langs de binnenkant en meer werkplaatssfeer (kraan, werkbank, houtstapels, ramgeraamten, kampvuren, vaten). Nieuwe ringsoort `rond: true` in data/kastelen.json (kaart.js): de muur ligt op afstand `maat` van het midden, de torens staan tussen de poorten in, de wachterroutes lopen om de ring (kaart.js routesRond). Nieuwe decorobjecten HAMERVLAG (48, rode banier met gouden hamer) en STEIGER (49) met `ring.vlaggen` en `ring.steigers` (hoeken in graden).
- Level 6 in twee fasen (hergebruikt `daarna: 'koning'` van level 8): eerst de twee loodsen slopen, daarna kan Lambrecht zelf vallen. Zolang een loods staat, kan hij niet sneuvelen. Nieuwe teksten voor de taak en de omschrijving; de uit-tekst is herschreven: de bouwtekeningen van de trebuchet vind je op zijn lijk. Engels, na te lezen. Naam in de teksten: Lambrecht Cooper (zoals `heer`); de oude standaardtekst in loodsen.js zei Kuyper (nog te kiezen).
- Bouwmenu voor de ingenieur: knop Build, daarna Trebuchet (twee ingenieurs, op de grond) of Ballista (een ingenieur, op een muur of toren). Lijst in economie.json (`bouwLijst` bij de ingenieur, `bouwOp` en `bouwDoor` per bouwsel), zodat er later meer bijkomen.
- Ballista (nieuwe eenheid, `geschut: true`): reuzenkruisboog op een stuk muur of toren van jou. Een ingenieur klimt erop (via een open poort of trap, zoals je soldaten), bouwt 20 s en bedient hem. Kost 50 hout en 30 steen, 110 leven, schade 42 met bonus tegen ram, katapult, ladder en toren, bereik 10 (op de muur 12), doorboort schilden. Schiet op soldaten en machines, niet op gebouwen. Een trebuchet staat buiten bereik: de ballista negeert hem. Alles wat een ingenieur bouwt staat vast: niet te besturen, wel Release crew (dan zwijgt de ballista). Maximum 4. Sprite in machines.js (60x54, in code getekend).
- Ingenieurs mogen nu de muur op (leger.js magOpMuur, naarMuur). Fix: een bouwbevel via de muur werd gezien als een loopbevel en brak de bouw af.
- Alle getallen van de ballista zijn schattingen (na te lezen). NIET op de iPhone gespeeld.
- Tests: nieuw ballista80 (19 controles), ronde39 aangepast aan de twee fasen van level 6, kasteel33 slaagt met de ronde ringen. siege52 heeft 4 oude fouten over level 4 (vlammenwever), die er al waren.

## 0.80.1: Level 6 beter bezet en aangekleed (Karels wensen van 21 november)
- Torens van rood (level 6): op de helft een ballista, op ongeveer een kwart een kruisboogschutter (campagne.json, level 6, `rood.torens`: ballista 0.5, kruisboog 0.25). Ze staan vast op hun toren (`e.torenPost` in strijd.js), schieten alleen op wat binnen bereik komt en hebben geen ingenieur nodig. Valt een toren, dan staat de bemanning op de grond en doet mee met de aanval. Bewaard en teruggezet met het spel (`torenPosten`).
- Balans: een ballista op een rode toren reikt 6 tegels (`torens.bereik`) en doet 0.6 keer de schade (`torens.schade`). Zonder die beperking bestreken de 15 ballista's ook de buitenposten. Beide getallen zijn schattingen van Claude (na te lezen).
- Meer soldaten: nieuw `rood.slotGarnizoen` (8 zwaardvechters, 3 ridders, 5 boogschutters, 4 kruisbogen op het plein van het grote kasteel) en `wachters` van 10 naar 16 op de muren. Aantallen zijn schattingen (na te lezen).
- Meer levendigheid (Karels correctie: hij wilde juist nog meer werkers): `rood.groei.burgersMax` 14 en nieuw `rood.groei.werkvolk` 40 (roodgroei.js `maakVolk`, `volkStap`). Dat zijn rode ingenieurs die tussen kranen, werkbanken, houtstapels, ramgeraamten, houwers, vuren en vaten lopen (alleen werkplekken binnen 12 tegels, route hooguit 30) en daar 4 tot 10 seconden met de hamer slaan. Jouw soldaten kunnen ze doden (slachting.js, via `groei.burgers()`). Niet bewaard: na herladen komen ze opnieuw. Aantal en tempo zijn schattingen (na te lezen).
- Meer steigers (8 aan de binnenring, 9 aan de buitenring) en meer decor in het Builder's fort: hamerbanieren, vuren, vaten, tenten, hooibergen en houwers rond de ringen. Het decor buiten de ring blijft aan jouw kant, zodat de werken van rood (houthakker, steengroeve, boomgaard) een plek houden (kasteel33).
- Tests: nieuw torens81 (14 controles), kasteel33, posten79, ronde39 en ballista80 slagen. NIET op de iPhone gespeeld.

## 0.81.0: spannendere aanvallen van rood
- Aanleiding (Karel, 20 en 21 november): rood verzamelde binnen bereik van zijn schutters en stond daar als open doelwit; verkenners hakten alleen op een muur onder een toren; de golven waren niet spannend. Gevraagd: alle zes voorstellen, lastig maar te winnen.
- 1. Verzamelen buiten bereik (veldheer.js): een dreigingskaart van al jouw schutters, kruisbogen, vlammenwevers en katapulten met hun echte bereik (op de muur of in een hinderlaag 2 verder) plus 2 tegels marge. Het verzamelpunt en elk vakje liggen daarbuiten; muren, poorten en torens houden 6 tegels afstand. Geen plek binnen 16 tegels van de bres? Dan tot 22 of 28.
- 2. Onder vuur (elke seconde gecontroleerd): wordt de groep geraakt, staat iemand binnen bereik, of komen jouw schutters binnen bereik van het verzamelpunt, dan wijkt rood uit naar een nieuw punt (minder dan 60% er, hooguit 2 keer) of valt meteen aan (60% of meer). Meldingen: "Red pulls back out of your archers' reach." en "Under fire, the red army charges!".
- 3. Rood meet jouw sterkte (rood.js, veldheer.js): zijn aanvalsdoel is minstens `aanpas` keer jouw leger (in zijn gewichten, ridder = 1, plus 1 per toren), oplopend: aanval 1 een derde, aanval 2 twee derde, daarna volledig; hooguit 36. Kan hij dat niet betalen terwijl het tijd is, dan krijgt hij `hulp` goud per seconde. Per niveau (economie.json, heer.aanval.niveaus): aanpas 0,6 / 0,8 / 1,0 / 1,15 / 1,3; hulp 0,3 / 0,6 / 1,0 / 1,3 / 1,6.
- 4. Koningsjagers (niveau 3): de verkenners lopen nu mee met de hoofdmacht in plaats van alleen een muur aan te vallen. Na de opmars kijkt een jager elke 2 s of er een weg naar jouw koning is (bres, open poort, ladder) en rent dan naar hem toe. Melding: "Red king-hunters are through! Protect your king!". Op niveau 2 lopen ze gewoon mee.
- 5. Schijnaanval (niveau 3): de flank valt eerst aan ("Red storms your north side!"); de hoofdmacht met de ram vertrekt pas als de flank 20 s aanvalt ("The main red host advances on your east wall!"), hooguit 75 s extra wachten.
- 6. Belegering (niveau 4): heeft de hoofdmacht een katapult, dan beschiet die eerst de bres (tot de helft kapot, 60 s of onder vuur) terwijl de rest buiten bereik wacht ("Red catapults open fire on your walls!"). Rood koopt vanaf aanval 3 een katapult (was 5).
- 7. Grote bestorming (niveau 4): elke vijfde aanval is 1,6 keer zo groot en de tweede lijn volgt na 8 s ("A great assault! Red throws everything at you.").
- Proef zonder speler (level 5, ringmuur, 10 schutters en 6 ridders, niemand traint bij of repareert): eerste aanval 5 man, dan 9 en 8; de passieve verdediger verliest na ongeveer 13,5 minuten (voorheen hield hij 15 minuten vol). Level 3: verlies na 9,3 minuten (voorheen 10,5). Een speler die bijtraint en repareert hoort het te halen; niet op de iPhone gespeeld.
- Tests: tests/aanval41.mjs (15 punten); veldheer38, opmars40 en level5_39 aangepast (verkenners lopen mee, schijnaanval komt bewust eerder). Bekende fouten die ook zonder deze versie optreden: veldheer38 (zonder plan), hut36 (4 punten), campagne30.
- Alle meldingen zijn door Claude geschreven; alle getallen zijn schattingen.

## 0.81.1: trebuchet reikt twee keer zo ver, ingenieurs werken, arm beweegt soepel
- Wens van Karel (21 november).
- Bereik van de trebuchet 28 tegels (was 14), zicht 30 (was 16); de dode zone blijft 5 tegels (economie.json).
- Arm (machines.js, tekenaar.js): 24 standen in plaats van 3. Worp in 0,65 s (versnellend, dan afremmend), even nazwaaien, 0,7 s stil voorover, dan in 4 s rustig met het touw van de windas terug. De steen blijft in de slinger tot de arm bijna rechtop staat.
- Ingenieurs (strijd.js): tussen 1,8 en 5,8 s na een schot draaien ze samen aan de windas (gelijk met de arm); met een doel leggen ze daarna een nieuwe steen klaar; zonder doel doen ze om de 9 s een tijdje onderhoud met de hamer. Ze werken niet precies tegelijk.
- Test: trebuchet80 uitgebreid (27 punten). Niet op de iPhone gezien; geheugen: 24 beelden per kant per team voor de trebuchet.

## 0.82.0: rood valt aan als een leger (belegering, één klap, door het gat)
- Aanleiding (Karel, 21 november): de aanvallen bleven ongeorganiseerd en onstrategisch. Claude heeft het nu gemeten in plaats van beredeneerd: level 5 met een ringmuur, torens, 13 schutters op de muur en 6 zwaardvechters, rood 12 minuten zijn gang laten gaan, elke seconde per aanvaller vastgelegd wat hij deed.
- Wat de meting liet zien (0.81.1): rood had nooit een ram of ladder (die kosten planken, rood maakt geen planken en mocht ze pas vanaf aanval 3); de thuiswacht hield juist de schutters thuis; aanvallen vielen uiteen in groepjes van 3 tot 9 die apart sneuvelden; voetvolk liep om het kasteel heen om een vrij vakje naast één bres te vinden; een open gat werd genegeerd. Resultaat: drie aanvallen, jouw kant verloor 1 soldaat.
- Belegering (veldheer.js belegNodig, rood.js): heb jij minstens 6 stukken muur, dan koopt rood vanaf niveau 2 eerst 1 ladder per 6 man en vanaf aanval 2 1 ram per 8 man, en zorgt hij dat minstens een kwart schutters zijn. Ontbrekend hout betaalt hij met goud (2 per hout); hij wacht hooguit 40 s extra op zijn tuig.
- Thuiswacht neemt eerst voetvolk; de schutters gaan mee. Rode schutters mikken liefst op jouw schutters op de muur.
- Eén klap: een schijnaanval alleen als de hoofdmacht minstens 12 man heeft en de schijngroep minstens 5; een tweede lijn alleen bij minstens 14 man, en die komt 10 s (niveau 5: 7 s, bestorming: 4 s) na de hoofdmacht aan in plaats van 22 s nadat die al vecht.
- Breed in plaats van rondjes: het voetvolk verdeelt zich met drie per stuk over de bres en tot twee stukken muur, poort of toren ernaast; de ram neemt liefst de poort.
- Door het gat: is er al een weg naar jouw burcht (vernielde poort, gat in de muur), dan hakt rood niet maar loopt erdoor ("Red pours through the gap in your defences!"). Jouw poorten tellen daarbij als dicht (die gaan dicht als rood nadert).
- Opmars: wie binnen bereik van jouw schutters staat, wacht niet meer op de ram; de opmars wordt drie keer per seconde bijgestuurd.
- Meting na de wijziging (zelfde opstelling, passieve verdediger die niets herstelt): level 5 jouw kant 19 naar 6 (was 19 naar 19); level 3: in aanval 1 valt de poort, in aanval 2 loopt rood door het gat en sneuvelt de koning na 7 min 18 s (was: na 12 min nog 11 van 19 over). Een speler die zijn poort herstelt en reageert hoort het te halen; niet op de iPhone gespeeld.
- Tests: aanval41, opmars40, veldheer38 aangepast aan de nieuwe regels. Bekende fouten die ook zonder deze versie optreden: hut36 (4), campagne30, veldheer38 (zonder plan).
- Meldingen door Claude geschreven; alle getallen schattingen.

## 0.83.0: Greyford opnieuw (fase 1: kloof, drie dikke muren, rotseiland)
- Aanleiding (Karel, 21 november): level 7 was saai. Jij onderaan, rood bovenaan, drie dikke muren ertussen (2, 4 en 6 lagen, strak tegen elkaar, dubbele poorten achter elkaar), een zandlopervormige kloof en een rotseiland met twee torens voor de laatste muur.
- Kaart (data/kaarten.json, grauwvoort): 53 x 96 tegels, start [0.49, 0.875], vorm 'tol'. Nieuw kasteelontwerp 'tolhuis' (kastelen.json) met een blok 'tol': muren (rij, lagen, half, sterkte), eiland (y, straal, torens, sterkte). Level 7 gebruikt 'tolhuis' in plaats van 'drie_poorten'.
- kaart.js, sectie 5h: na het spiegelen worden de rotswanden, de drie muren, de poorten (eerste en laatste laag, ertussen een gang van een tegel), torens en wachttorens, de wachtersroutes (voorste laag per muur) en het eiland gezet. De kaart geeft tolMuren, eilandTorens en eilandSterkte terug. Het proefkasteel-ring dat bij een klein kasteel (maat 3) overbleef wordt bij 'tol' ook weggehaald.
- strijd.js: elke volgende muur is sterker (sterkte 1, 1.6 en 2.4 keer, eilandtorens 4 keer; schattingen). De eilandtorens nemen alleen schade van katapulten en trebuchets en zijn nooit over te nemen. Zij hebben altijd bezetting (ballista en kruisboogschutter).
- campagne.json level 7: wachters 20, torens { ballista 0.25, kruisboog 0.25 } (schattingen van Claude).
- Nog niet gedaan (volgende fasen): Moordgatentoren, hellebaardier en vuurboogschutter, voorposten, ruiterreserve, weer en decor, briefing en teksten.

## 0.84.0: de Moordgatentoren (Greyford, fase 1 deel 2)
- Nieuw bouwwerk 'moordgatentoren' (Murder-Hole Tower, object MOORDGATENTOREN = 50): kokende olie op alle vijanden binnen 2 tegels, elke 1,5 s; 150% tegen ram, ladder en belegeringstoren. Geen bereik, geen bemanning nodig. Getallen in economie.json (moordgaten) en bouwwerken.json (leven 350, kosten 10 steen en 1 plank), allemaal schattingen van Claude.
- Rood gebruikt in level 7 alleen deze torens op de muren en in het kasteel (kastelen.json: tolhuis, ring.moord); de eilandtorens blijven gewone torens met bemanning.
- Een toren van rood treft jouw soldaten, een toren van jou treft die van rood. Nieuw olie-effect (tekenaar.js) en nieuwe tekening (kunst.js, tekenMoordgatentoren).
- Beloning van level 7 is nu windzanger en moordgatentoren: vanaf level 8 bouw je hem zelf.
- Test: tests/tol83.mjs (13 controles).
- Let op: rode muurtorens zonder bemanning schieten niet meer; de verdediging van de muren komt van wachters, olie en later hellebaardiers.

## 0.85.0: hellebaardier en vuurboogschutter (Greyford, fase 2)
- Hellebaardier ("Halberdier"): zwaar harnas, 110 leven, 12 schade per 1,6 s, bereik 2, 2,5 keer schade tegen ruiters, pijlen doen 40% minder. Vuurboogschutter ("Fire Archer"): 32 leven, bereik 6, extra schade tegen ram (3x), katapult (3x), trebuchet (3x), belegeringstoren (3x), ladder (2x), ballista (2x). Allemaal schattingen van Claude, na te lezen; engelse tips ook.
- Nieuwe tekeningen in soldaten.js, nieuwe soorten in eenheden.js (HELLEBAARDIER 40, VUURBOOG 41), plaatjes in assets.json en tekenaar.js.
- Level 7: rood heeft ze in zijn leger (hellebaardier vanaf aanval 1, vuurboogschutter vanaf aanval 2) en het slotgarnizoen heeft 6 hellebaardiers. Jij krijgt ze als beloning van level 8 (dus vanaf level 9), zodat level 7 niet te veel nieuws geeft (Karel kan dit nog veranderen).
- Test: tests/tol83.mjs uitgebreid (16 controles).

## 0.86.0: voorschansen, ruiterreserve, bouwgebied dat meeschuift (Greyford, fase 3)
- Vier voorschansen (kastelen.json tolhuis.tol.schansen): kleine versterkte posten in de voorhoven, twee voor muur 1 (op jouw bouwgebied) en twee in de voorhof daarachter. Ze tellen als buitenposten: rood.postGarnizoen (level 7: hellebaardier, zwaardvechter, 2 boogschutters, vuurboogschutter) staat erin.
- Ruiterreserve (strijd.js maakRuiterReserve, jagerStap): twee stallen binnen muur 1 en muur 2 met 4 en 6 ruiters (campagne level 7: ruiterReserve). Ze jagen op een ingenieur, trebuchet of katapult als er hoogstens 3 soldaten van jou binnen 7 tegels staan (een ingenieur gaat voor), tot 45 tegels ver, en gaan daarna terug naar de stal. Is je trebuchet goed bewaakt, dan blijven ze thuis.
- Bouwgebied (bouwen.js): in Greyford schuift het mee. Daarvoor mocht je tot 14 tegels van je burcht bouwen; zijn beide poorten van een muur gebroken, dan mag je tot 14 tegels voorbij die muur bouwen (de hamervlag van het leger). Melding: "this is too far from your keep (break the next wall to build further)".
- Tegenbatterij (rode trebuchet die jouw trebuchet beschiet) en de paalkrans voor de speler zijn nog niet gebouwd. Slapende sectoren zijn niet nodig: 0,17 ms per rekenstap met het hele leger van rood.
- Test: tests/tol83.mjs (21 controles). veldheer38 heeft nog de bekende fout (ram komt veel later).

## 0.87.0: mist, tolweg en nieuwe teksten (Greyford, fase 4 en 5)
- Mist (sfeer.js zetWaasFactor, tekenaar.js): in Greyford trekt de mist op met 30% per gevallen muur (beide poorten weg); na drie muren is nog 10% over. Het weer (motregen, mist, raven) en het geluid (kloof: rivier) bestonden al in het landschap 'kloof'.
- Decor (kaart.js, 5h): een tolweg van aarde door de hele kloof, bij elke muur twee tolloketten (hutten), vaten en een hooiberg voor de poort.
- Teksten level 7 (campagne.json): intro, verhaal en de berichten van Bartholt noemen nu drie muren, de olie en de ruiters achter muur 1 (nieuw bericht na 70 seconden). Engelse tekst door Claude geschreven: na te lezen.
- Het bestaande verhaalbeeld level07.webp (muren van rots tot rots) past nog bij de nieuwe kaart; geen nieuw beeld nodig.
- test_stap15 faalt soms op "bewaren: reserve terug" (onregelmatig; bevestigd ook op de code van voor 0.83.0, dus niet door Greyford veroorzaakt).

## 0.88.0: Greyford op een grijze berg
- Nieuw landschap 'berg' (landschappen.json, "Grey mountain"): grijs gras en grijze vlekken over de helft van de grond, grijs zand en aarde, grijsblauw water, grijze rotsen, haast geen bloemen, veel losse steentjes, mist, raven en een lichte grijze waas voor een grijze middag. Geluid: wind (geluiden.json, berg: amb_wind).
- Level 7 gebruikt 'berg' in plaats van 'kloof'. Geen bomenbos meer (kaarten.json bos 1.2). Alleen de vindplaats bij jouw kasteel houdt een klein groepje kale grijze bomen, anders heeft de speler geen hout; de houthakker blijft dus werken.
- Test level7_72 controleert nu 'berg'.

## 0.89.0: tegenbatterij (Greyford)
- Vier vaste trebuchets van rood, twee achter muur 2 (rij 35) en twee achter muur 3 (rij 15), elk met twee ingenieurs (kastelen.json tol.batterijen, kaart.batterijPlekken, campagne rood.tegenbatterij.aantal 4, modus.js, strijd.js maakTegenbatterij). Ze beschieten bouwwerken van de speler binnen bereik 28; leggen de ingenieurs om (ruiters, boogschutters), dan zwijgt de trebuchet.
- Een trebuchet raakt alleen bouwwerken, geen eenheden: "terugschieten op jouw trebuchet" kan dus niet; de batterij slaat wel jouw muren, torens en schansen. Wat jij vooruit bouwt na een doorbraak komt binnen bereik.
- Test tests/batterij89.mjs (6 checks). Aantal en plekken zijn schattingen: na te spelen.

## 0.90.0: tolsfeer (Greyford)
- Papieren in de wind (sfeer.js, landschap 'berg' papier: true): kleine lichte vellen waaien en draaien door de kloof.
- Tolarchief achter muur 3 (kaart.js 5h): stapels kisten en papieren, een vat en twee hutten tegen de voet van rood, uit bestaande tekeningen.
- Nog niet gedaan, omdat er nieuwe tekeningen voor nodig zijn: lakzegel op de poort dat breekt, een echte archieftoren en ijzeren banden om muur 3.

## 0.91.0: vier ontwerpen voor het hoofdkasteel van Greyford (om te kiezen)
- kunst.js burchtStijl: de 3 x 3 keep van rood kan vier stijlen krijgen, alleen decor boven op de gewone tegels (hoogte voor soldaten en gedrag blijven gelijk): a hoge donjon met rood dak, warme vensters en vier torentjes; b rotsburcht met terrassen en leistenen dak; c tolpoort-kasteel met breed poortgebouw met valhek en lagere donjon; d scheve burcht met een ronde toren, een vierkante toren en een erker.
- Proberen: voeg ?burcht=a (of b, c, d) toe aan het adres; ?burcht=uit zet het weer uit. Zonder keuze verandert er niets (ook materiaal.stijl in kastelen.json kan er een kiezen). Het geldt voor elk level met een rood kasteel van een materiaal, ook de andere levels.
- Nog te kiezen; daarna wordt de gekozen stijl vast ingesteld voor level 7 in kastelen.json (materiaal of eigen veld).

## 0.92.0: vier plattegronden voor het kasteel van Greyford (om te kiezen)
- kaart.js: een ring kan van het midden af staan (ring.midden [dx, dy]) en bastions hebben (ring.bastions: blok torens op de hoeken, uitspringende torens in het midden van elke zijde en twee naast de poort); ringen mogen nu maat 2 zijn. De omvang van het kasteel rekent dat mee.
- kastelen.json tolhuis.varianten, kiezen met ?kasteel=1 (rond fort), 2 (dubbele ring), 3 (tolhof: keep achterin, binnenplaats met hutten en vaten), 4 (bastionfort); ?kasteel=uit of niets: de oude vorm. Te combineren met ?burcht=a tot d.
- Bij alle vier: batterijen, garnizoen en console blijven in orde. Nog te kiezen; daarna wordt de gekozen vorm de vaste vorm van level 7 en gaan de andere eruit.

## 0.93.0: het kasteel van Greyford, definitieve vorm
- Gekozen door Karel: bastionfort (ring maat 3 met bastions, poort naar jou toe met twee zware torens ernaast) met de hoge donjon (stijl a: rood leistenen dak, warme vensters, vier torentjes, banier). kastelen.json tolhuis: ring.bastions, burchtStijl a en een beetje decor op de binnenplaats (hut, vaten, houtstapel). De andere varianten en de adresopties ?kasteel en ?burcht zijn weer weg; de stijlcode in kunst.js (a tot d) blijft beschikbaar voor andere levels (materiaal.stijl of ontwerp.burchtStijl).
- Dakkleur iets dieper rood zodat de mist hem minder weg wast. De binnenplaats is bereikbaar vanaf de poort (gecontroleerd). Balans niet gespeeld: er staan nu meer Moordgatentorens rond de poort van rood (18 in plaats van 13): na te spelen.

## 0.94.0: Greyford, lakzegel, archieftoren en ijzeren banden
- Lakzegel: elke poort van de drie muren draagt een rood lakzegel met een wit lintje. Valt de poort, dan blijven er rode scherven op de grond liggen. Alleen getekend (tekenaar.js), geen invloed op het gevecht.
- Ijzeren banden: de voorkant van de laatste muur (muur 3, 6 lagen dik) heeft twee donkere ijzeren banden met klinknagels. Alleen visueel.
- Archieftoren (OBJECT.ARCHIEFTOREN 51, decor, dorp.archieftoren): smalle hoge toren achter muur 3 rechts van het kasteel, met verlichte ramen, hijsbalk met mand brieven en een wimpel met zegel. Vervangt de oude archiefhoek; hij staat met kisten, een hut en een houtstapel eromheen.
- Het bouwen van een schans of paalkrans door de speler is op verzoek van Karel geschrapt.

## 0.95.0: Greyford, meer hout en een zachtere eerste golf
- Na het spelen: te weinig hout en de eerste golf te zwaar.
- kaart.js: tol.bosjes ([x, y, straal]) zet kleine groepjes bomen op het land van de speler. kastelen.json tolhuis: 10 bosjes, verspreid over het veld tussen jouw burcht en muur 1 (ook achter jouw burcht).
- De twee voorschansen vlak bij jouw start ([14, 73] en [38, 73]) zijn weg; de twee tussen muur 1 en muur 2 blijven. Test tol83 aangepast (twee posten).
- campagne.json level 7: aanvalsniveau 4 naar 3 en eersteAanval 130 naar 200 seconden. Niet gespeeld: na te spelen.

## 0.96.0: Greyford zonder akkers
- Op verzoek: de gele akkers naast jouw burcht passen niet bij de grijze sfeer. kaart.js: kaartveld geenAkkers slaat de akkers bij de startburcht over; alleen grauwvoort (Greyford) gebruikt het. Andere levels houden hun akkers.

## 0.97.0: Everhard, de rode koning, dichter bij zijn portret
- heren.js everhard: smallere gestalte, dikke grijsgroene kap om de schouders met rode voering, duidelijke ronde brilletjes, geen donkere gezichtsholtes meer (ze leken een baard), groter rood zegel als broche, rode zoom onder de mantel, lichter grijs haar. De ring met zegels en de hellebaard blijven.
- Alleen uiterlijk. Na te kijken in het spel; wat nog niet klopt met het portret hoor ik graag.

## 0.98.0: Greyford, rood reageert ook op een bewaakte trebuchet
- Probleem (gemeld na het spelen): rood deed niets tegen een trebuchet. Oorzaak: de ruiterreserve valt alleen een trebuchet, katapult of ingenieur aan met hoogstens 3 eigen soldaten binnen 7 tegels (rood.ruiterReserve.bewaking). Met meer bewakers bleef rood passief, en de vaste trebuchets van rood (tegenbatterij) beschieten alleen gebouwen, geen eenheden. Zonder bewakers deed rood het wel: in een test viel de reserve twee ingenieurs binnen 10 seconden aan.
- campagne.json level 7: bewaking van 3 naar 8. In de test met zes bewakers reageert rood nu met de hele reserve (10 ruiters; de bewakers verloren, vier van de zes vielen).
- Niet gedaan: rode trebuchets die jouw trebuchet beschieten (tegenbatterij tegen machines). Dat zou het een stuk zwaarder maken; zeg het als je dat wilt.

## 0.99.0: Greyford, zwarte olie en rood herbouwt niet
- Moordgatentoren: de olie is nu een dikke zwarte straal die vanaf de toren op de soldaat valt, met spetters en een zwarte plas met glans (eerder alleen kleine druppels, deels goud). De straal wordt na de muren getekend, zodat hij niet achter de toren verdwijnt. tekenaar.js en strijd.js (effect krijgt de torenpositie mee). Alleen visueel; de schade is hetzelfde.
- Level 7: rood herstelt zijn muren, torens en poorten niet meer (campagne.json rood.geenHerbouw, modus.js en rood.js). Wat sneuvelt blijft weg. Andere levels houden het herstel.

## 0.100.0: rood bouwt nooit meer muren terug
- Op verzoek, in alle levels: rood herstelt geen muren, torens, wachttorens, moordgatentorens en poorten meer (rood.js VERDEDIGING). Zijn werken (hout, steen, voedsel) herstelt hij nog wel, behalve in level 7 (geenHerbouw).
- tests/test_stap15.mjs: de check "muur hersteld" is omgedraaid naar "muur wordt niet hersteld".

## 0.101.0: aanvalsrooster in Greyford (geen sparen, zes soorten aanval, formatie, uitval)
- Wens van Karel (23 november): de aanvallen op zijn kasteel in Greyford waren altijd kansloos. Hij wil: geen sparen, een rooster; hoe sterker hij is, hoe sterker rood; voetvolk voorop, belegering ertussen, schutters erachter als dekking; en alles wat het gevaarlijker en interessanter maakt. Eerst in Greyford, daarna uitrollen.
- Gemeten (0.95.0): met een veldleger van 55 man voor muur 1 spaarde rood voor een aanval van 61 ("Red 38/61") en liep die aanval altijd in het veldleger. Greyford stond bovendien op aanvalsniveau 3, lager dan level 5 en 6.
- Rooster (rood.js, veldheer.js, `rood.rooster` in campagne.json): eerste aanval na 200 s, daarna elke 150 s, steeds 6% korter, minstens 80 s. Het leger wordt bij vertrek samengesteld: 6 + 2,5 per aanval + jouw sterkte thuis (binnen 16 tegels van je burcht, plus torens) + een kwart van je veldleger, met een aanloop (aanval 1 40%, 2 60%, 3 80%, daarna alles), pieken en bestormingen, hooguit 42. Rood koopt alleen nog een reserve van 9 voor uitvallen. De balk toont de soort en de klok ("Assault 1:20").
- Zes soorten, afwisselend (nooit twee keer dezelfde; overval vanaf aanval 2, koningsmoord vanaf aanval 3; aanval 1 altijd een bestorming), met 40 s vooraf een waarschuwing van de verkenners:
  - Bestorming: het gewone leger met ladders (1 per 6) en rammen (1 per 8).
  - Belegering: katapulten beschieten eerst de bres, de rest wacht buiten bereik.
  - Overval: ruiters komen langs de rotswand binnen (een plek ver van je veldleger, minstens 12 tegels van je kasteel), plunderen huizen, velden en werken buiten je muren, en blijven daarna in de buurt.
  - Brand: vlammenwevers mikken op je poort en houten gebouwen dicht bij de muur.
  - Schijn: altijd een schijnaanval op een tweede muur.
  - Koningsmoord: sluipmoordenaars (hooguit 6) met ladders, langs de rotswand minstens 26 tegels van je kasteel, allemaal koningsjagers.
- Formatie: op het verzamelpunt staat het voetvolk vooraan (het dichtst bij de muur), de belegering in het midden, de schutters achteraan. Schutters blijven staan zodra de bres binnen hun bereik ligt en schieten (liefst op jouw muurschutters) tot de bres valt.
- Koningsjagers bij een gewone aanval pas vanaf aanval 3.
- Uitval: staan jouw belegeringswapens, schutters of ladders binnen 8 tegels van een muur van rood, dan valt zijn reserve uit aan zijn kant van die muur, gaat 30 s op je af en keert terug (hooguit 12 tegels najagen). "Red sallies out against your siege with 8 men!"
- Om je heen: het verzamelpunt mijdt je veldleger (strafpunten binnen 12 tegels); overvallers en sluipmoordenaars komen langs de rotswand binnen.
- Onder vuur op het verzamelpunt telt alleen voor wie er al staat (wie onderweg slaags raakt, laat de belegering niet overslaan).
- Greyford aanvalsniveau 4 (tot 5). Andere levels ongewijzigd.
- Proeven zonder speler (niemand reageert): met 8 schutters en 4 zwaardvechters thuis en 25 man in het veld valt de koning in aanval 1 via de ladders (5 min); met 20 schutters thuis in aanval 2 (7 min, voorheen 8 min 47). Een speler die op de waarschuwing reageert hoort het te halen; niet op de iPhone gespeeld.
- Test: tests/rooster96.mjs (18). aanval41 aangepast. Bekende fouten die ook op main zonder deze versie optreden: kasteel33 (12), hut36, campagne30, veldheer38 (zonder plan).
- Alle meldingen door Claude geschreven (Engels); alle getallen schattingen.

## 0.102.0
- Menu's in de stijl van de medaillons (na Karels feedback, mockup in het project Stronghold).
- Gekozen medaillon blijft een medaillon met gloed. Fout opgelost: `button.actief` gaf hem een egale bruine vulling.
- Bouwbalk: groepen als houten planken met een goudkleurig lijnicoon (Castle, Work, Village, Army), gekozen in goud. Gebouwen als perkamentkaartjes met naam en prijs. Demolish in roodbruin hout.
- Legerbalk: groepen met icoon (Melee, Ranged, Siege, King) en het aantal in een rood zegel (`teller_zegel.webp`). Box, All en None als ronde ijzeren knoppen met icoon.
- Schuifbare rijen (bouw en leger) krijgen rechts een vervaging zolang er meer is (ui.js `volgSchuif`).
- Paneel over je volk: ondoorzichtig perkament met titel "Your people", kruisje rechtsboven (aria-label Close, id blijft `volk-sluit`), voorraad met een balk, belasting als perkamenttegels. Het paneel ligt nu boven de verhaalregel (z-index 31).
- De lijniconen zijn door Claude getekend (SVG in ui.js `LIJN` en index.html); later te vervangen door plaatjes. "Your people" is nieuwe Engelse tekst: na te lezen.
- Tests groen: balk38, selectie, selectie_kader51, hud35, test_stap17, ballista80, proloog35.

## 0.103.0
- Een tik op een medaillon begint dat menu bij het begin (Karels wens).
  - Hamer terwijl de bouwbalk in een groep staat (bijvoorbeeld Village) of een bouwwerk gekozen is zonder plek: terug naar de groepen, het menu blijft open. Hamer aan het begin: de bouwbalk sluit.
  - Staat er een bouwwerk klaar op een geldige plek, dan zet de hamer het nog steeds neer.
  - Zwaard: stopt het bouwen en zet de bouwbalk terug naar het begin; de rij met groepen begint bij het openen weer links.
  - Paneel over je volk opent altijd bovenaan.
- Test: tests/menureset103.mjs (8). Groen: balk38, hud35, selectie_kader51, proloog35, ballista80.

## 0.104.0
- Legerbalk in twee lagen, net als de bouwbalk (Karels wens: te veel opties in één rij).
  - Laag 1: de ingeboxte groep (na een kader), Melee, Ranged, Siege en King, met rechts Box, All, None.
  - Een tik op een groep kiest de hele groep en opent laag 2: ‹ Back en alleen de soorten in die groep. Een groep met maar één soort opent geen laag 2.
  - Het zwaard en Back brengen je terug naar laag 1. Bij een nieuwe laag begint de rij links.
- Code: main.js `legerOpen`, ui.js `opLegerBegin`. Test selectie.mjs aangepast (10). Groen: selectie_kader51, hud35, menureset103, proloog35, ballista80, balk38.
## 0.105.0 (deel 1): moordgatentoren, olie alleen recht voor de toren en recht omlaag
- Bereik van de olie van 2 naar 1 tegel (economie.json moordgaten.straal): alleen soldaten die recht voor de toren staan en hem aanvallen worden geraakt, niet meer op afstand. Geldt ook voor jouw eigen moordgatentoren.
- De straal valt nu altijd loodrecht omlaag, precies boven de geraakte soldaat (dus links van de toren links, rechts van de toren rechts), geen boog meer. Tekst in bouwwerken.json aangepast.
- Gevolg voor de balans (niet gespeeld): de torens zijn nu veel minder sterk tegen leger op afstand. De 13 tot 18 torens bij de rode poort raken alleen wie er vlak naast staat.

## 0.105.0 (deel 2): trebuchet opnieuw bemannen en slopen
- Kies je ingenieurs en tik je op een eigen trebuchet, dan gaan ze hem bedienen (max 2 per trebuchet). Niets gebeurt automatisch.
- Knop "Release crew": eerste druk maakt de ingenieurs vrij en zet de trebuchet stil, tweede druk op een stille trebuchet zonder bedieners breekt hem af. Je krijgt een deel van de kosten terug (fractie van economie.geefTerug, na te lezen).
- Limiet van 2 trebuchets tegelijk blijft; afbreken maakt dus ruimte voor een nieuwe.
- Test: tests/bemannen101.mjs.

## 0.106.0: Greyford, het rode kasteel is inloopbaar
- De poort van het rode kasteel is nu een open doorgang (3 breed, ring.open), zonder torens ernaast. Is muur 3 doorbroken, dan loop je het kasteel in.
- Olietorens bij het kasteel: van 12 naar 4. Nieuwe ringoptie `moord: "hoeken"`: alleen de vier hoektorens hebben olie, de rest is gewone torens. De drie muren in de kloof en de schansen zijn niet aangeraakt.
- Test: tests/kasteelopen105.mjs.
## 0.107.0: Greyford, aanvallen die een volle muur aankunnen
Aanleiding: Karel (24 nov) met 62 schutters op torens en muren en 22 melee, ook de grootste aanvallen van rood kansloos. Alles hieronder geldt alleen met een aanvalsrooster (nu alleen Greyford); andere levels blijven gelijk.
- Zwaardere aanval tegen een volle muur: een schutter op muur of toren telt dubbel mee voor de grootte van de aanval (rooster.muurGewicht 2), maximum van 42 naar 60.
- Schilden: wie van rood verzamelt, opmarcheert of als schutter dekking geeft, krijgt de helft van een pijl (rooster.schild 0.5). Bij de aanval op de muur zelf zijn de schilden weer laag.
- Katapulten tegen volle torens: staan er 12 of meer schutters op je muren, dan neemt rood bij elke aanval 1 tot 3 katapulten mee (vanaf de katapultaanval van het niveau), bij een belegering tot 4. Ze schieten op de toren met de meeste schutters bij de bres, daarna op de volgende. Melding: "Red catapults shell your … tower".
- Katapult van rood reikt 2,5 tegel verder (rooster.katapultBereik): hij staat buiten bereik van een schutter op de toren (8). Jouw katapult verandert niet.
- Instorten: valt een toren of muur, dan krijgt wie erop stond 60% van zijn leven als schade en valt eraf (rooster.instort 0.6). Geldt voor beide kanten.
- Proef (Claude, passieve verdediging, ring met 8 torens vol schutters plus 16 zwaardvechters): belegering en bestorming van 60 doden de koning in 2,5 tot 3,5 minuut; een toren valt met 7 schutters. Karels echte verdediging is sterker dan deze proef (de oude proef verloor ook al, Karel niet), dus de echte balans moet uit spelen blijken.
- Test: tests/torens107.mjs (8). Groen: rooster96, aanval41, trebuchet80, posten79. Bestaande fouten onveranderd: veldheer38 "zonder plan", siege52 (4).

## 0.108.0: kruisboog minder sterk (alle levels, ook voor rood)
Aanleiding: Karel vroeg of de kruisboog te sterk was. Ja: 9,5 schade per seconde (2,5 keer de boogschutter, bijna een zwaardvechter) op 6 tegels, en schild of pantser helpt niet tegen zijn bout.
- Schade per schot 18 naar 16, tijd tussen schoten 1,9 naar 2,6 s: 6,2 schade per seconde (1,6 keer de boogschutter). Hij blijft door schild en pantser heen schieten: tegen zwaardvechter, hellebaardier en steenwachter blijft hij de beste schutter.
- Gevecht bij gelijke kosten (tests/balans.mjs, goud + planken + 2 per koper): tegen boogschutters van +25 naar -17, tegen ridders van -33 naar -54 (de boogschutter: -51). Waarden zijn schattingen van Claude.
- Ook rood wordt iets zwakker: kruisbogen in zijn leger (vanaf aanval 3) en op de torens van het rotseiland in Greyford, en de 12 van Ottger in de proloog (de lijfwacht van Karel valt iets later, de ontvoering komt een paar seconden later).
- Tests: soldaten26 (16 in plaats van 18), proloog77 wacht tot de lijfwacht gevallen is, torens107 vraagt alleen nog dat er een toren valt. Bestaande fouten onveranderd: soldaten26 knoppen, soldaten36 werkers, ruiter68 (2).

## 0.109.0: windzangers al in Greyford beschikbaar
- De melding van Bartholt in level 7 ("wind singers wait at your Mystic Lodge") klopte niet: de windzanger was de beloning van level 7 en dus pas vanaf level 8 op te leiden.
- Beloning verplaatst: windzanger nu in de beloning van level 6 (Giant's Spine), level 7 geeft nog alleen de moordgatentoren. Vanaf level 7 kun je ze opleiden in de Mystic Lodge; vanaf level 8 blijft alles gelijk.
- Tests level7_72 en level8_74 aangepast.

## 0.110.0: zelf kiezen vanaf hoeveel hout de zagers planken maken
- Karels probleem: de ingenieur kost meer dan 30 hout, en vanaf 30 hout zaagt de zager alles tot planken, dus je spaart nooit genoeg hout.
- Tik een zagerij aan: paneel met Keep 0, 10, 20, 30, 50, 80, 120. De zager laat zoveel hout in de voorraad liggen en zaagt alleen wat erboven zit. Keep 0 = alles zagen. Standaard blijft 30.
- De keuze geldt voor elke zagerij tegelijk, ook voor zagerijen die je later bouwt. Wordt bewaard bij opslaan, gaat terug naar 30 bij een nieuw level.
- Code: economie.js (`eigenReserve`, `restVan`, `reserveVan`, `zetReserve`, in `bewaarStand`/`zetStand`/`herstel`), main.js (`toonZagerij`, gebruikt het handelpaneel). Niet in de proloog.
- Nieuwe Engelse teksten (na te lezen): het paneel, de meldingen en de tip van de zagerij. Keuzes 0 tot 120 zijn een schatting.
- Test: tests/zager106.mjs (gebouwd als 0.106.0, opgehoogd na samenvoegen) (13). Groen: planken21, handel.

## 0.111.0 (deel 1, was 0.108.0): havens in The White Dike (level 8), hopboerderij en kroeg
- Kaart White Dike (kaarten.json `witte_dijk`): meer water. Zee iets dichterbij (zee 0.22 naar 0.20), meer plassen (water 0.1 naar 0.2), vier plassen in het midden (soort `WATER` in `midden`), en een havenbekken met een geul naar zee bij jouw burcht (`havens`, kaart.js 5a2), gespiegeld bij rood. Bij rood staat een haven als decor aan zijn bekken (eigenaar 0, met rood wimpeltje en rood schip).
- Haven (Port, groep Village, 30 hout + 10 planken): moet direct naast water staan (`aanWater` in bouwen.js). Ontgrendeld na level 7 (beloning), dus vanaf level 8; in vrij spel altijd.
  - Tik hem aan: Buy/Sell, partij 10, 20 of 50, en een knop per goed. Kopen: goud nu, goederen na 2 minuten. Verkopen: goederen nu weg, goud na 2 minuten, ongeveer het dubbele van de voorraadkamer.
  - Een schip per haven, een bestelling tegelijk; meer havens is meer schepen. Is de voorraad vol als het schip terug is, dan wacht het aan de kade tot er plek is.
  - Het schip ligt aan de kade, vaart zichtbaar uit (30 s, vervaagt), en vaart de laatste 30 s weer binnen.
  - Code: js/haven.js (nieuw), economie.js `lever`, `neem`, `munt`, main.js `toonHaven` (hergebruikt het handelpaneel, klasse `haven`), tekenaar.js tekent de schepen, kunst.js `tekenHaven`, `tekenSchip`. Prijzen en reistijd in economie.json `haven` (schattingen, na te lezen). Bestellingen worden bewaard.
- Havenles aan het begin van level 8 (js/havenles.js, campagne.json `havenLes`): Bartholt, dan bouwen (hamer, Village, Port, gouden plek aan het water), de haven aantikken, hout kopen, slotkaartje. Zolang de les loopt staan de oorlog en de berichten stil. Je krijgt zo nodig genoeg hout, planken en goud om de les te doen. Gids (gids.js) kent nu soort `haven`. Les wordt maar een keer gegeven (bewaard).
- Hopboerderij (Hop Farm, Work, 15 hout) met hopboer, en kroeg (Tavern, Village, 20 planken + 10 steen) met waard: beloning level 8, dus vanaf level 9. Een kroeg kan pas als je een hopboerderij hebt. Nieuwe grondstof Hops (icoon hop.svg).
  - Per ronde (30 s) schenkt elke kroeg met waard 2 hop en geeft +3 populariteit, maximaal 3 kroegen (economie.json `kroeg`, schattingen). Zonder hop geen bonus. In het volkspaneel staat "tavern".
- Nieuwe Engelse teksten (havenles, haven, kroeg): na te lezen.
- Test: tests/haven106.mjs (30). Groen: test_stap15 (22), test_stap17 (23), level8_74 (11). kasteel33: dezelfde 12 tolhuis-fouten als voor deze versie.

## 0.111.0 (deel 2, was 0.109.0): White Dike opnieuw: tien golven van Rutger de Gekke, Vikingdorp, Rutger als held
- Doel van level 8 is nu overleven (Karels wens): geen sluis en geen koning meer verslaan. Nieuw doeltype `golven` (js/golven.js, campagne.json level 8 `doel`).
  - Tien golven. Rutger stuurt ze met drakenschepen vanaf zijn dorp over het water naar landingsplekken bij jouw kust (twee of drie, 9 tot 22 tegels van je burcht, over land bereikbaar). De mannen gaan daar aan land en vallen aan. Golfgrootte 8, plus 4 per golf, max 44; vanaf golf 3 kruisbogen, vanaf 5 hellebaardiers, vanaf 6 saboteurs, vanaf 7 vuurboogschutters. Eerste golf na 3 minuten, daarna elke 110 s. Schattingen, na te lezen.
  - Golf 10: Rutger vaart zelf mee. Hij is een held (economie.json soldaat `rutger`: 3000 leven, 45 schade, raakt zijn doel en vier anderen). In de test hield hij 30 ridders tegen en verloor maar 640 leven. Hij kan niet sterven (`onsterfelijk`, strijd.js raak): op 1 leven is hij verslagen, lacht, sluit zich bij je aan, en na 6 s heb je gewonnen.
  - Geen rode koning in dit level (`rood.geenKoning`, strijd `geenRoodKoning`); de gewone aanvallen van rood staan uit (eersteAanval 99999).
  - Rutger is een gekke Viking met eigen teksten bij elke golf (Engels, na te lezen).
  - Tijdens de havenles staan ook de golven stil.
- Kaart: het rode kasteel is een Vikingdorp (kastelen.json `vikingdorp`, materiaal `viking`): langhuizen met schilden en drakenkoppen, runenstenen, kampvuren, en midden de grote zaal van Rutger (kunst.js `tekenJarlshal`, `tekenLanghuis`, `tekenRunensteen`, `tekenErf`). Langs het water rond het dorp de witte dijk (OBJECT DIJK, kaarten.json `witteDijk`).
- Rutger als figuur: nieuwe Viking-figuur (heren.js `viking`: hoornhelm, vlechtbaard, berenvel, blote beschilderde armen, baardbijl), mantel in de kleur van zijn kant. Drakenschip met gestreept zeil en schilden (assets `schip.viking`).
- Beloning level 8: ook `rutger`. Vanaf level 9 staat Rutger bij het begin naast je koning als held die je zelf bestuurt (main.js, alleen in de campagne, alleen bij een nieuwe start van het level).
- Tests: tests/golven109.mjs (14). tests/level8_74.mjs weg (testte de oude sluis). kasteel33: vikingdorp telt als kamp; dezelfde 12 oude tolhuis-fouten. Groen: haven106 (30), test_stap15 (22), test_stap17 (23).
- Niet gedaan: de rode soldaten zien er in dit level nog niet uit als Vikingen; het verhaalbeeld en het portret van Rutger tonen nog de oude dijkgraaf (Gemini).

## 0.111.0 (deel 3, was 0.110.0): Vikingdorp vol kroegen en hopvelden, en de berserker
- Het dorp van Rutger (kastelen.json `vikingdorp`) heeft nu 8 kroegen en 10 groene hopvelden als decor (kaart.js DECOR kent `kroeg` en `hopveld`; ze tellen niet mee voor jouw economie of bouwregels).
- Nieuwe soldaat: berserker (economie.json `berserker`, SOORT 45, kazerne klassiek). Onbloot bovenlijf, rode baard, band in teamkleur, twee strijdhamers (soldaten.js `berserker`). Snel (3,1), 42 leven, 13 schade per slag, slagtijd 0,8.
- Sprong (strijd.js `springStap`, regels `sprong`): vanaf 2,5 tot 7 tegels springt hij op zijn doelwit, landt er vlak voor, doet 34 schade (en de helft aan twee anderen binnen 1,4 tegel) en slaat daarna gewoon door. Wacht 8 s tussen twee sprongen. Springt niet vanaf of naar een muur en niet tijdens een bevel om ergens heen te lopen. De boog van de sprong komt uit `e.sprongH` (tekenaar.js tilt de figuur op).
- Beloning level 8: ook `berserker` (jij kunt hem vanaf level 9 opleiden). Rutgers golven bevatten hem vanaf golf 2 (aandeel 3).
- Test tests/berserker110.mjs (7). Groen: golven109 (14), haven106 (30), test_stap15 (22), test_stap17 (23).
- Alle getallen zijn schattingen (na te lezen). Niet op een iPhone gezien; sprite en sprong niet als screenshot bekeken.

## 0.111.0 (deel 4, was 0.110.1): nieuw portret van Rutger en nieuw wachtschermbeeld van level 8
- `beelden/portretten/rutger.jpg` (256 x 256): Rutger de Gekke met hoornhelm, vlechtbaard, berenvel en bijl (Gemini, door Karel gemaakt). Vervangt de dijkgraaf.
- `beelden/verhaal/level08.webp` (1024 x 434): Karel aan zijn kust, de witte dijk met het Vikingdorp (langhuizen, hopvelden, kroegen), Rutger met zijn berserkers en zes drakenschepen onderweg. Vervangt het oude beeld met de sluis.
- Alleen beelden en versienummer; geen code. De verhaaltekst van level 8 (campagne.json) is al die van 0.109.0.
## 0.112.0 (deel 1): Greyford, de aanvallen zijn milder
- Wens van Karel (25 november): de waves in Greyford waren nog iets te zwaar.
- rood.rooster in campagne.json (level 7): eerste aanval na 260 s (was 200), daarna elke 190 s (was 150), krimp 0,96 (was 0,94), minimaal 110 s (was 80). Aanvalsgrootte: basis 5 (was 6), per aanval +2 (was 2,5), jouw sterkte thuis telt 0,75 (was 1), veldleger 0,2 (was 0,25), minimaal 6 (was 8), hooguit 40 (was 60). Ruwweg een kwart kleinere aanvallen en een derde meer tijd ertussen; schattingen van Claude, niet gespeeld.
- Niet aangeraakt: soorten aanval, ruiters, uitval, olietorens. Het kan nog zachter via dezelfde getallen.

## 0.112.0 (deel 2): Greyford, de koningsmoord (ninja's) is milder
- Wens van Karel (25 november): de aanval waarin voor het eerst sluipmoordenaars komen was kansloos. Eerder in deze sessie had ik per ongeluk The Fen bekeken; die wijziging is teruggedraaid, level 4 is ongewijzigd.
- Koningsmoord komt pas vanaf aanval 4 (was 3): nieuwe rooster-optie moordVanaf (Greyford 4).
- Samenstelling: sluipmoordenaars 2 tot 4 (was 3 tot 6), gewoon voetvolk 0,3 van het gewicht (was 0,45), 2 ladders (was 3). Schattingen van Claude, niet gespeeld.
- Eerder (0.111.0) was het hele rooster van Greyford al kleiner en trager gemaakt.

## 0.113.0: Greyford, de eerste drie aanvallen op de helft
- Wens van Karel (25 november): de eerste drie aanvallen moeten maar de helft van de soldaten zijn.
- Nieuwe rooster-optie beginFactor (Greyford: 0,5 voor aanval 1, 2 en 3), een extra factor bovenop de aanloop. Aanval 4 en verder ongewijzigd. Minimale aanvalsgrootte 4 (was 6), anders hield de ondergrens de eerste aanval op te veel mannen.
- Ladders en rammen komen er nog bij. Meting bij een kasteel zonder leger: aanval 1 en 2 op 4 man, aanval 3 op 5 (zonder factor: 4, 4, 10); met een groter leger thuis halveert het gewoon. Niet gespeeld.
- Test: rooster96 (19).


## 0.114.0 (deel 1, was 0.111.1): White Dike als twee eilanden, veel rode havens, veel schepen, meer hout, burgers op het rode eiland
- Kaart `witte_dijk` (kaarten.json): 96 x 96 (was 64 x 64). Nieuwe vorm `eilanden` (kaart.js): een brede zeestraat diagonaal over het midden en zee rond de twee eilanden. Jouw eiland en dat van rood hangen niet aan elkaar; stap 5c (het pad tussen de burchten) is voor deze vorm uit. `kaart.eilanden` is waar, `kaart.verbonden` onwaar. De losse plassen in het midden zijn weg.
- Rode havens: zes extra bekkens met havenkade, alleen voor rood (`alleenRood` in kaarten.json), samen met de oude zeven. Schepen van rood liggen er als decor.
- Golven (golven.js): elk schip vertrekt van een andere rode haven (breedte eerst per haven), tot vijf landingsplekken bij jouw kust (was drie), tot vier schepen per landing. Level 8: 6 man per schip, begin 8, erbij 7 per golf, maximum 72: golf 10 is ongeveer 12 schepen (was 5).
- Beginvoorraad per level (`begin` in campagne.json, main.js): level 8 start met 140 hout en 40 planken (was 60 en 20), zodat de haventutorial je hout niet opmaakt. Meer dan 140 past niet: de burcht houdt 150 vast.
- Rode burgers: `rood.groei.dorpelingen` (roodgroei.js): 36 burgers lopen vanaf het begin rond het Vikingdorp. De groei van rood zelf (nieuwe gebouwen, wachters) staat uit in dit level.
- Tests: tests/eilanden111.mjs (10), haven106 aangepast (geen verbonden land meer, 6 of meer rode havens). Alle getallen zijn schattingen (na te lezen). Niet op een iPhone gezien; 96 x 96 kan op een oudere iPhone zwaarder lopen.

## 0.114.0 (deel 2, was 0.112.0)
- White Dike krijgt zeeleven (nieuw js/zeeleven.js, aan via `zeeleven: true` in campagne.json): alles is decor behalve de gelukkige walvis en de kist.
- Walvissen springen af en toe langs de kust op, met plons, kringen in het water en een melding. Een walvis bij jouw kust blijft even zichtbaar: tik hem aan voor 25 voedsel (hoogstens 3 keer per level).
- Meeuwen cirkelen boven alle havens. Bij elke rode haven vaart een kleine rode vissersboot heen en weer (tekenaar: `schaal` per schip).
- Zeemist trekt af en toe over het water; vlak voor een golf (35 seconden ervoor) kleurt het scherm oranje (avondlicht).
- Rutger staat vooraan op de dijk, het stuk dat het dichtst bij jou ligt (golven.js), en schreeuwt tussen de golven door, met een tekstballon en een melding.
- Twee eilandjes in de zeestraat (kaarten.json `eilandjes`, kaart.js) met een kist. Tik het eilandje aan: je schip van jouw haven vaart erheen en terug (planken en goud). Zonder eigen haven meldt het spel dat je er een nodig hebt. Het ophalen wordt niet bewaard bij herladen.
- Test: tests/zeeleven112.mjs (17).
## 0.115.0: ruiters van rood liepen de kaart af
- Gemeld door Karel (25 november, schermafbeelding): tijdens een aanval stonden twee ruiters van rood in de zwarte leegte buiten de kaart ("Attack!" bleef staan).
- Oorzaak (nagebootst en gemeten: een ruiter kwam op y 181 terecht bij een kaart van 96 hoog): ruiters jagen op je koning. Staat die op het dak van je burcht, dan eindigt de route op een dakvak (vak + N). Wie de muur niet op kan, las dat in eenheden.js als een gewoon vak en liep naar een plek ver buiten de kaart.
- Fix (eenheden.js): wie de muur niet op kan stopt bij zo'n routestap, en een vangnet houdt iedereen binnen de kaartrand. De ruiters blijven nu bij de burcht staan in plaats van te verdwijnen.
- Test: tests/buitenkaart113.mjs (faalde zonder de fix: 146 metingen buiten de kaart, nu 0). trebuchet80 liep achter sinds 0.109.0 (beloning level 6 heeft nu ook de windzanger): verwachting aangepast.

## 0.116.0: handelles in level 1 (Witherheath)
- Karels wens (25 november): in het eerste level een tutorial voor verkopen in de storehouse, en daarna nog genoeg spullen hebben.
- Nieuw js/handelles.js (aan via `handelLes: true` in campagne.json, level 1), zelfde opzet als de havenles: Bartholt met kaartjes en de gouden plek, geen klok. Zolang de les loopt staan aanvallen, berichten en het doel stil.
- Stappen: kaartje, storehouse bouwen op de gouden plek (alleen als je er nog geen hebt), kaartje, storehouse aantikken, Wood tikken (10 hout voor 2 goud), slotkaartje. Bewaard: na herladen of opnieuw spelen komt de les niet terug zolang de stand bestaat.
- Genoeg spullen: Bartholt brengt de 30 bouwhout voor de storehouse mee en een extra kar van 10 hout voor de verkoop. In de test: hout 80 voor en 80 na, goud 40 naar 42, steen, voedsel en planken gelijk.
- Gids (gids.js): nieuwe taaksoort `voorraad`. Economie: `aantalVerkocht()`.
- Fout opgelost (ui.js): het handelpaneel opende onder de vinger en de klik die de browser na de tik stuurt landde op Close, waardoor het paneel meteen weer dicht ging. Binnen 400 ms na openen tellen Close en de verkoopknoppen niet.
- Test: tests/handelles116.mjs (20). haven106, handel, opslag20 blijven groen. Engelse teksten van Bartholt: na te lezen. Niet op een iPhone gezien.

## 0.116.1: handelles zonder tweede kaartje
- Karel (25 november): het kaartje van Bartholt over de extra kar hout hoeft niet. Na het bouwen wijst de gids meteen de storehouse aan; de extra 10 hout komt stil. tests/handelles116.mjs: 19 goed.


## 0.117.0 (was 0.114.1): havenles begint elke keer weer
- De havenles van level 8 begint elke keer dat je het level vanaf de levelkaart start, ook als er een bewaarde stand is (main.js). Bij een herlaad midden in het level blijft de les gedaan.
- Start over zet de havenles ook terug (havenles.js: zetOpnieuw).
- tests/haven106.mjs: twee controles erbij (32).

## 0.118.0: nieuwe White Dike
- De witte dijk is geen rij losse platte blokjes meer: het is een doorlopende lage wal van witte kalksteen met er bovenop een houten Vikingpalissade (scherpe palen, ronde schilden, af en toe een rode wimpel). kunst.js `tekenDijk`: 16 varianten naar de buren, net als een muur; kaart.js `aansluiting` kent de dijk.
- Gaten op diagonale hoeken worden gedicht (kaart.js), zodat de dijk één lijn is. Bij de haven blijft een opening.
- De dijk blijft decor.

## 0.118.1: dijk als kalkoever
- De muur met palissade (0.118.0) zag er te rommelig uit: een zaagtand langs de kust. De White Dike is nu een witte kalkoever: platte kiezel, kalk en witte keien langs het water, met hier en daar twee palen met een rond schild of een hoge paal met rode wimpel. Geen doorlopende wal meer, geen gaten dichten; hij volgt elke kustlijn rustig (kunst.js `tekenDijk`, 12 varianten op toeval).

## 0.118.2: de White Dike als echte dijk
- Een gebogen grasdijk langs het water in plaats van blokken: een voet van witte kalksteen, een talud met gras, een gebogen top en een zandpad erover (kunst.js `tekenDijk`). Elke tegel kijkt naar al zijn 8 buren (kaart.js `dijkMasker`, tekenaar.js), zodat de dijk één vloeiende lijn is zonder naden. 256 kleine plaatjes.
- De proefstijlen (kalkoever, kade, rotsen, blokken, duin) zijn weer weg.

## 0.118.3: White Dike: witte dijk met palissade en havenpoorten
- De dijk loopt vanaf het land als grashelling omhoog naar een witte kruin; aan de waterkant een muur van witte steen met voegen en schuim op de waterlijn. Geen slang op het gras meer: geen slagschaduw en geen bolle randen aan de landkant.
- Binnen 6 tegels van een haven staat er een houten palissade op de dijk.
- Waar de dijk voor een haven ophoudt staan twee witte poortpijlers met rode kap, banier en een open houten deur naar de haven (kaart.js `dijkPoorten`).
- Elke tegel kiest zijn plaatje op buren, waterkant, palissade en poort (kaart.js `dijkSleutel`); plaatjes worden pas getekend als ze nodig zijn. Losse dijkstukjes zonder buur verdwijnen.

## 0.118.4: dijk rond het hele eiland, houten muren bij het dorp
- De hele kust van het eiland van rood is nu dijk (kaart.js: alle oevertegels die je vanaf zijn burcht over land bereikt), niet meer alleen binnen 15 tegels.
- Geen palen meer op de witte dijk. Dicht bij het dorp van rood (witteDijk.straal) is de kust een houten muur: een lage aarden wal met een palissade van puntige stammen en twee regels. Witte dijk en houten muur sluiten op elkaar aan.
- Bij de havens: witte poortpijlers in de dijk, dikke houten poortpalen in de houten muur, allebei met een open deur naar de haven.

## 0.118.5: schepen tussen de bomen en het land
- De zeilen van de schepen verdwenen achter bomen en land dat er in werkelijkheid achter lag, omdat schepen op de grond werden getekend. Ze worden nu op diepte gesorteerd en tussen de objecten door getekend (tekenaar.js `tekenSchepenTot`): alleen wat echt vóór een schip staat, kan het nog afdekken.

## 0.119.0: nieuw havenbord met bevestigknop
- Het havenmenu is een handelsbord (eigen paneel `#havenpaneel`): bovenaan de scheepsregel met een voortgangsbalk en je goud, dan Buy/Sell en de partij (10, 20, 50), dan de goederen als kaartjes met icoon, prijs en voorraad, onderaan het totaal, Close en één grote bevestigknop.
- Een goed, kant of hoeveelheid aantikken kiest alleen nog. Pas "Buy for 6 gold" of "Sell for 6 gold" bestelt. De knop is grijs met de reden als het niet kan (geen goud, geen ruimte, schip op zee). Geen gele tooltip meer over het menu.
- haven.js `waaromNiet` (zelfde controle als `bestel`, zonder iets te doen). De havenles loopt nu: Buy, Wood kiezen, bevestigen. Voorraadkamer en zagerij zijn ongewijzigd. Alle teksten zijn Engels en na te lezen.

## 0.120.0: Fisherman's Hut (vissershut) en de visles in level 8
- Karels wens (27 november): een hut aan de kust, een bootje dat zichtbaar uitvaart om te vissen, terugkomt bij zijn eigen hut en het eten automatisch in de voorraad zet, met een les aan het begin van het level.
- Nieuw gebouw `vissershut` (Fisherman's Hut, groep Work, OBJECT.VISSERSHUT 58): 20 hout en 10 planken, direct naast water (`aanWater`, eigen reden `waterReden`), kost een boer (beroep `visser`, blijft bij zijn hut en boet netten). Ontgrendeld als beloning van level 7, dus vanaf level 8; in vrij spel altijd.
- Nieuw js/visserij.js: per bemande hut een bootje. Rust 4 s aan de hut, vaart over water naar een eigen visplek (5 tot 11 stappen, minstens 2 tegels van land, niet op de plek van een andere hut), vist 25 s (zeil gestreken, net met drijvers, kringen, springende vis), vaart terug en lost 12 voedsel in de voorraad. Volle voorraad: de vangst wacht aan de hut. Zijn de schepen van Rutger op zee (golven.js `onderweg`), dan blijft het bootje aan wal; was het buiten, dan keert het om met wat er al in het net zat. Getallen in data/economie.json "visserij".
- Nieuw js/visles.js: na de havenles (level 8, `visLes: true` in campagne.json). Kaartje, hut bouwen op de gouden plek (aan de kust, met open water ervoor), kaartje, kijken: de gids volgt het bootje met een label, de eerste tocht vist maar 8 s. Na de eerste vangst het slotkaartje. Zolang de les loopt staat de oorlog stil. Is er geen vrije boer, dan komt er stil een bij. De les begint weer bij starten vanaf de levelkaart en na Start over, net als de havenles.
- Gids (gids.js): taaksoort `kijk` met een bewegend doel (`volg`); de gouden ruit wordt dan een stippellijn. Bij een bouwles schuift de rij bouwknoppen de juiste knop in beeld (de groep Work past niet meer op het scherm).
- Tekeningen (kunst.js): `tekenVissershut` (hut op palen met rieten dak, droogrek met vis, net tussen palen, mand, vat, wimpel) en `tekenVisboot` (roeiboot met visser in teamkleur: varen, vissen, terug met volle mand). Werker `visser` met net en vis (soldaten.js).
- Niet bewaard: waar een bootje is. Na herladen ligt het weer aan zijn hut.
- Test: tests/visserij120.mjs (31). golven109 slaat nu ook de visles over (14). Groen: haven106 (34), eilanden111 (10), zeeleven112 (17), zager106 (13), handelles116 (19), berserker110 (7), test_stap15 (22), test_stap17 (23). Alle getallen en Engelse teksten zijn schattingen of na te lezen. Niet op een iPhone gezien.

## 0.120.1: het gouden avondlicht in level 8 is weg
- Het oranje avondlicht over het scherm in de minuut voor een golf is helemaal verwijderd (zeeleven.js `tekenLicht` en de klok `licht`, tekenaar.js). De zeemist blijft.

## 0.120.2: de klok naar de volgende wave telt pas als de laatste man dood is (level 8)
- Voorheen liep de klok naar de volgende golf door vanaf het moment dat de vorige vertrok. Nu start hij pas als geen enkele man van de vorige golf meer leeft (schepen onderweg en mannen aan land, golven.js `s.aftel`, `s.golfBezig`, `mannenOver`). Daarna loopt de gewone wachttijd (`tussen`) af.
- Tijdens een golf toont de klok linksboven "Raiders, N left" in plaats van een tijd, en de taakregel zegt hoeveel mannen er nog zijn. Als de golf verslagen is, komt een melding met de tijd tot de volgende.
- Na een herladen midden in een golf tellen alle aanvallers van rood mee (de namen van de golfmannen zijn dan niet bewaard). `zetTijd` (test) springt naar een moment en wist de wachtstand. Tests golven109 (twee nieuwe checks) en eilanden111 aangepast. Teksten Engels, na te lezen; de wachttijd (100 s) is een schatting.

## 0.121.0: vis als eigen voedselsoort
- Karels wens (27 november): vis is een nieuwe voedseleenheid naast appels en brood, vanaf level 8.
- Nieuwe grondstof `vis` (Fish) in data/economie.json: opslag 150 per burcht of storehouse, je volk eet hem (`eet`: brood, voedsel, vis), verkopen in de storehouse (10 voor 2 goud), haven koopt (6) en verkoopt (4). Icoon beelden/hud/res/vis.svg.
- De vissershut levert vis in plaats van appels (visserij.js), de visser heeft `haalt: "vis"`. De gelukkige walvis geeft nu 25 vis (zeeleven.js).
- In de voorraadbalk zodra je een vissershut hebt of vis in voorraad; alleen te zien in levels waar de vissershut ontgrendeld is.
- Afwisseling: per extra soort eten +2 populariteit (twee soorten +2, drie soorten +4; was altijd +2). Alleen merkbaar waar je drie soorten kunt hebben.
- Teksten: tip van de hut, slotkaartje van de visles en de hongertip noemen vis (Engels, na te lezen).
- Tests: visserij120 (34), zeeleven112 (17, walvis geeft vis). Groen: haven106, handelles116, golven109, eilanden111, berserker110, zager106, brood22, opslag20, koper23, hud35, test_stap15, test_stap17.

## 0.122.0: bouwbalk opnieuw ingedeeld, soldaten los als de bouwbalk opengaat
- De groep Work is gesplitst in Resources (Woodcutter's Hut, Sawmill, Stone Mine, Copper Mine) en Food (Wheat Field, Bakery, Orchard, Fisherman's Hut). Hop Farm staat nu bij Village, naast de Tavern. Elke groep in ketenvolgorde (data/bouwwerken.json). Sleutels van gebouwen ongewijzigd, bewaarde spelstanden blijven heel.
- Eigen gouden lijniconen voor Resources (houweel) en Food (korenaar) in ui.js `LIJN`. Een groep waarin je nog niets mag bouwen wordt niet getoond.
- Gaat de bouwbalk open (hamer, ook vanuit het legermenu), dan worden alle gekozen soldaten losgelaten (ui.js `opBouwOpen`, main.js). Het legermenu openen laat de keuze staan.
- Test bouwlos121 (7). Groen: menureset103, proloog69, proloog35, proloog40, proloog42, gevecht40, visserij120, handelles116, haven106, balk38, zager106, berserker110. proloog43 (gids wijst Archer) was al rood zonder deze wijziging.
- Open: Army past net niet op één rij (lange prijs bij Mystic Lodge, schuift); niet op iPhone gezien.

## 0.122.1: geen "+NaN fish" meer en de visles eindigt
- Karels melding (27 november): de walvis gaf "+NaN fish" en de visles bleef doorlopen nadat de visser vis had gebracht. Oorzaak: een oud data/economie.json (zonder grondstof vis) uit de cache naast de nieuwe code. Dan werd de vis-telling NaN en zag de les de vangst nooit. Nagespeeld in tests/visvers121.mjs: oude code geeft precies "+NaN fish" en een les die blijft hangen.
- economie.js `lever`: een onbekende grondstof begint bij 0, nooit NaN. visserij.js telt alleen echte getallen.
- Visles: eindigt ook zodra een bootje met vangst terug is, ook als de voorraad vis vol is (`visserij.tochten()`).
- sw.js: .js, .json, .css en .html worden altijd bij de server nagevraagd (`cache: 'no-cache'`, bij installeren `reload`), zodat oude gegevens niet naast nieuwe code komen. Plaatjes en geluid niet.
- Test: nieuw tests/visvers121.mjs (17).

## 0.122.2: tekst bovenin korter en eerlijk
- De regel bovenin (Survive Rutger's raids) toont de timer naar de volgende wave alleen als hij echt telt ("wave 2 of 10, next in 1:40"). Terwijl een wave bezig is staat er "wave 2 of 10: 8 raiders left", zonder tijd, want dan telt de klok niet. Tekst Engels, na te lezen.

## 0.123.0 (was 0.121.0): formaties, Hold en de legerles in level 3
- Karels wens (25 en 27 november): meer greep op je soldaten (formaties, positie houden) en een les in level 3 over het boxmenu en het opstellen.
- Formaties (leger.js `formatiePlekken`, `zetFormatie`, `volgendeFormatie`): een nieuwe knop boven Box, All, None toont de formatie van het volgende bevel op de grond: Free (zoals altijd), Line, Shield, Block, Wide. In Line krijgt elke rang een eigen rij (voetvolk vooraan, dan schutters, dan belegering). Shield (Karels wens, 27 nov): de helft van het voetvolk voor de schutters, de andere helft erachter, belegering achteraan. In Block en Wide vullen ze een vierkant op rang. Staat er iets op een plek (boom, huis), dan zoekt die man een plek ernaast op dezelfde diepte, zodat de rijen heel blijven. "Vooraan" is de kant van de tik, gezien vanaf waar de groep vandaan komt. Wie geen plek of weg vindt, gaat zo dicht mogelijk bij de tik staan. Bevelen op de muur en aanvallen blijven zoals ze waren.
- Hold (leger.js `zetHoud`, strijd.js `karelWachtDenk`): gekozen soldaten houden hun plek en vechten alleen met wat binnen 2,5 tegels komt; een schutter schiet zo ver als hij reikt maar loopt er niet heen. Een nieuw bevel op de grond verplaatst de post. Een aanval op een vijand of nog een tik op Hold heft het op. Hold wordt bewaard. Niet in de proloog (die heeft zijn eigen Hold).
- Legerles (js/legerles.js, `legerLes: true` bij Ironmarsh in campagne.json): Bartholt brengt 4 ridders en 4 boogschutters (blijven bij je), dan: zwaard, Box, een kader om alle acht (te klein: "Not all eight"), Ranged (alleen de schutters uit de box), Group, de formatieknop tot Line, naar de gouden plek sturen en kijken, Hold, slotkaartje. Zolang de les loopt staat de oorlog stil en zijn hamer, buidel, logboek en oog dicht (ui.js `vrijBouw` zet de bouwbalk na de les weer open). Les gedaan wordt bewaard; na Start over begint hij weer.
- Gids (gids.js): soorten `kader`, `formatie`, `houd`; `kies` kent een eigen tekst en een terugval.
- Test: tests/legerles121.mjs (39, met een controle op Shield). Groen: selectie (10), selectie_kader51 (12), handelles116 (19), menureset103, balk38, hud35 (48), ballista80, proloog77 (35), proloog35 (82), golven109 (16), test_stap15 (22), test_stap17 (23). proloog43 faalde al voor deze versie (zoekt een knop Archer in de oude legerbalk).
- Na te lezen: alle nieuwe Engelse teksten. Schatting: de acht gratis soldaten (balans level 3). Hold is niet in een echt gevecht getest, niet op een iPhone gezien.

## 0.123.1: klok en golfstand in de voorraadbalk (level 8)
- Rechts in de voorraadbalk stond in level 8 altijd "Attack!", ook als er geen golf bezig was (rode soldaten in het dorp telden mee). Nu staat daar de klok naar de volgende golf met het aantal golven dat geweest is ("2:59 · Wave 0/10"). Zodra een golf bezig is staat er "Attack! 1/10", tot de laatste man dood is; dan telt de klok weer (main.js `naStrijd`).
- De aparte klok onder de adviseur is in level 8 weggehaald (stond er dubbel). Na een herladen telt een bezige golf als voorbij, want de golfmannen zijn dan niet meer bekend. Teksten Engels, na te lezen.
## 0.124.0: bouwles in level 1 (muur, poort, toren, slopen)
- Karels wens (27 november): in het eerste level een tutorial over kastelen bouwen met torens en een poort, en uitleg van de knop Demolish.
- Bouwles (js/bouwles.js, `bouwLes: true` bij Witherheath in campagne.json): begint na de handelles. Bartholt brengt precies de steen en planken die de les kost. Stappen: kaartje; muur van 5 stukken (eerste gouden plek, de ruit schuift naar de tweede, dan de hamer); kaartje en een poort in het midden van de muur; kaartje en een Tower achter het eind van de muur; de metselaars zetten een los stuk muur verkeerd, kaartje, Demolish, aantikken, rode hamer; slotkaartje (half terug, alleen wat je zelf bouwde). Plek: een rechte vrije rij 6 tot 14 tegels van je burcht.
- Alleen wat de les vraagt: de bouwbalk staat open voor dat ene bouwwerk (ui.beperkBouw), een tik telt alleen op de gouden plek, en de hamer zet de muur pas neer als hij van plek tot plek loopt (main.js `kiesBouw`, `tikBouw`, `bevestigBouw`). Oorlog en berichten staan stil zolang de les loopt. Les gedaan wordt bewaard; na Start over begint hij weer.
- Gids (gids.js): een bouwdoel kan een eigen zin geven (`eigen`), voor de tweede plek van de muur en de hamer bij slopen.
- Na de les: je hebt 1 steen meer dan ervoor (de helft van het gesloopte stuk), verder hetzelfde.
- Test: tests/bouwles124.mjs (28). Groen: handelles116 (20, slaat nu de bouwles over), legerles121 (39), bouwlos121 (7), test_stap17 (23). test_stap15 faalde al voor deze versie (reserve terug na bewaren, 21 van 22).
- Na te lezen: alle nieuwe Engelse teksten. Niet op een iPhone gezien. Bekend: een tik op de bovenkant van een muur telt in de bouwstand als de tegel erachter; daarom staat de gouden ruit van poort en sloop op de grond aan de voet van de muur.

## 0.124.1: level 8 sterker en met belegeringsmateriaal vanaf wave 4
- Karels wens: de rode kant had geen kans tegen zijn muren. Vanaf wave 4 komen er per wave 5 mannen extra bovenop (golven.js `sterkerVanaf`, `sterkerErbij`; data/campagne.json level 8 `doel`). Wave 1 tot 3 blijven 8, 15 en 22 man; wave 4 wordt 34, wave 5 46, wave 6 58, wave 7 70, wave 8 tot 10 het maximum van 90 (was 71).
- Belegeringsmateriaal bovenop de mannen (`doel.belegering`): ram vanaf wave 4 (1, later tot 4), ladder bearers vanaf wave 4 (2, later tot 8), katapult vanaf wave 6 (1, later tot 3). Ze varen mee in de langschepen. Een ram slaat eerst op muur, poort en toren en niet op de burcht zelf (bestaand gedrag, strijd.js `kiesBelegerDoel`).
- Meer zware troepen: hellebaardiers al vanaf wave 4 (aandeel 2, was 1 vanaf wave 5) en saboteurs vanaf wave 5 (was wave 6).
- Alle getallen zijn schattingen (na te lezen) en niet op een echte verdediging getest: dit moet Karel spelen en bijstellen. Een testwave zonder muren liet de ram stilstaan, omdat er niets te slopen was.

## 0.124.2: de golven landen op steeds meer plekken
- Hoe verder in de golven, hoe meer verschillende landingsplekken tegelijk (golven.js `stuurGolf`, `plekken`): golf 1 en 2 op een plek, golf 3 en 4 op twee, golf 5 en 6 op drie, golf 7 en 8 op vier, golf 9 en 10 op vijf. De schepen verdelen zich over die plekken; welke plekken het zijn wisselt per golf. Zo komt de aanval van verschillende kanten. Gemeten met een testspel: 1, 1, 2, 2, 3, 3, 4, 4, 5, 5 plekken.
- De melding noemt het aantal plekken. Verder is `doel.plekkenPer` (standaard 2 golven per extra plek) aan te passen in data/campagne.json. Belegeringsmateriaal wordt over de schepen verdeeld en kan dus op verschillende plekken aan land komen.

## 0.124.5: tutorial, de kieslessen werken weer met de twee lagen van het legerpaneel
- Naar Karel: bij "Select your archers" en "Select your knights" wees de gids naar All, en All deed niets. Oorzaak: sinds de twee lagen (groepen, dan soorten) staan Archer en Knight niet meer in de eerste rij, dus viel de gids terug op All. All kiest iedereen en dan telt de les nooit.
- Nu wijst de gids eerst de groep aan ("Tap Ranged to see your archers." en "Tap Melee to see your knights."), daarna de soort ("Now tap Archer." en "Now tap Knight."); staat de rij nog open op een andere groep, dan eerst Back (gids.js `kies` met `via`, proloog.js NACHT_TAKEN). Kiest Ranged al alleen boogschutters, dan is de les meteen klaar.
- All en Box zijn dicht tijdens deze twee kieslessen (proloog.js `mag('alle')`, `mag('kader')`, ui.js `beperkKnoppen`); in de legerles van level 1 blijven ze open.
- Teksten van Bartholt aangepast (Engels, na te lezen).
- Tests: proloog70 volgt bij de kieslessen de gids zoals een speler en controleert dat All dicht is; proloog43 kiest via Ranged en Melee; de level 1 controle in proloog70 slaat het eerste bericht over zolang level 1 met lessen begint. proloog70 45 goed, proloog43 35, proloog35 82, proloog77 35, legerles121 39, alle groen.

## 0.124.6: voorraadbalk zakt nooit meer naar een tweede rij
- Oorzaak: de bovenste rij (`#hud-boven`) mocht omslaan (`flex-wrap: wrap`). In level 8 met vis, brood, tarwe en de golfklok ("1:20 · Wave 8/10") werd de voorraad breder dan de ruimte naast de adviseur, en sprong hij met oog en tandwiel onder het portret.
- Nu: de rij slaat nooit om. Adviseur, voorraad, oog en tandwiel staan altijd bovenaan. Is de voorraad te breed, dan krimpt hij in twee stappen (ui.js `pasBalk`, klassen `.krap` en `.krapst`: minder ruimte tussen de getallen, daarna kleinere pictogrammen en letters, pijltje weg). Past het dan nog niet, dan valt het einde van de grondstoffen weg; de klok blijft altijd heel.
- De uitleg bij een aangetikte tegel (`#tegelinfo`) hangt nu los onder de voorraad in plaats van mee te doen in de rij.
- Test `tests/bovenbalk125.mjs` (36, op 859x396, 844x390, 740x360 en 667x375 met de langste klokteksten). Groen: balk38, hud35, menureset103, selectie, golven109, test_stap17, proloog35, legerles121, bouwles124. test_stap15 was al rood (reserve).
- NIET op een iPhone gezien.

## 0.125.0: de heldenzaal (Hall of Heroes) en de heldenles in level 9
- Karels wens (27 en 28 november): na White Dike een nieuwe barak met helden. De helden zijn de heren die je versloeg. Eén held tegelijk; sneuvelt hij, dan koop je opnieuw een held (ook dezelfde). Selecteer je de held, dan kun je zijn ability gebruiken. Prijzen tussen 750 en 2000 goud. Ontwerp: claude/helden-ontwerp.md in het project.
- Nieuw gebouw Hall of Heroes (data/bouwwerken.json `heldenzaal`, groep Army, 20 planken en 30 steen, `leidtOp: "held"`; OBJECT.HELDENZAAL 59, plaatje `leger.heldenzaal` = kazernevorm met donkerrood dak en gouden banier). Beloning van level 8, dus vanaf level 9.
- Vier helden (data/economie.json, `kazerne: "held"`, `held: true`): Rutger 2000 goud (Berserker: 10 s dubbele schade, halve schade incasseren, wacht 90 s), Mechteld Sevenwinds 1250 (schutter, bereik 8; eigen schutters binnen 5 tegels 20% verder; Wind Volley: pijlenregen van 40 op haar doelwit en alles binnen 3 tegels, wacht 60 s), Lambrecht Cooper 1000 (zwak; eigen beschadigde bouwwerken binnen 6 tegels herstellen 1,5% per seconde; Quick Repair: alles binnen 5 tegels 40% hersteld, wacht 90 s), Folkert Brandt 750 (zwak; boomgaard, tarweveld en hopveld werken 25% sneller; Snare: vijanden binnen 3 tegels 6 s vast, wacht 60 s).
- Een held kost geen boer en neemt geen legerplek in (leger.js `plekkenVan`, `boerenVan`); een tweede held wordt geweigerd (`waaromNiet`, ook bij laden). Gesneuvelden worden niet meer bewaard (`bewaarStand`).
- Figuren: de heren uit js/heren.js in jouw blauw (`def.accent` vervangt het rode accent; nieuwe SOORT MECHTELD 47, LAMBRECHT 48, BRANDT 49).
- Heldenzaal aantikken: bovenaan vier kaartjes met portret, poppetje en naam; tik je er een aan, dan zie je de ability, het vaste effect en de knop "Buy … · prijs" (ui.js `toonHelden`, main.js `heldKaart`). Kan het niet, dan staat eronder waarom.
- Abilityknop: selecteer je de held, dan verschijnt een gouden knop in de legerbalk met de naam van de ability en de aftelling (ui.js `toonHeld`, main.js `opHeld`). Logica in strijd.js (`heldDaad`, `heldStand`, `heldStap`, haken in `raak`, `bereikVan` en `krijgerStap`), oogst in economie.js (`zetOogst`).
- Heldenles in level 9 (js/heldenles.js, `heldenLes: true` bij Mourngate): Rutger staat gratis klaar; Bartholt legt uit, je tikt Rutger aan, gebruikt Berserker, bouwt de zaal op de gouden plek (Bartholt brengt planken en steen) en opent hem. Oorlog staat stil zolang de les loopt. Gedaan wordt bewaard; Start over begint hem opnieuw. Gids: nieuwe soort `eigen`.
- Tests: nieuw tests/helden125.mjs (26) en tests/heldenles125.mjs (18). Tests op level 9 slaan de heldenles over. Groen: golven109, berserker110, bouwlos121, haven106, bouwles124, legerles121, test_stap15, test_stap17, selectie, hud35, bovenbalk125, handelles116, proloog35. opslag20 faalde al voor deze versie (3 fout).
- Na te lezen: alle Engelse teksten (namen van abilities, uitleg, Bartholt). Alle getallen zijn schattingen. Niet op een iPhone gezien. Bekend: de wachttijd van een ability telt niet door na herladen; vissers vallen (nog) niet onder Brandt; Aleid, Everhard en Hademar volgen in ronde 2.
## 0.126.0: opstart met studiologo, mist en poort, en het intro
- Karels wens (28 november): eerst zijn studiologo (Carolus Black Games), dan een overslaanbaar intro met "tap to continue" onderaan; later erbij: de mist rond het logo moet waaien en er moet een poort dichtslaan voordat het filmpje begint.
- Bij het openen staat het logo (`beelden/studio/logo.webp`, Karels Gemini-beeld). De eerste keer staat "Tap to begin" eronder. Na de tik begint `beelden/intro/intro.mp4` (31 s, met geluid) op 1 s: 4 s waaiende mist rond het logo (zelf gemaakt: twee lagen ruis die schuiven, dun over de steen zodat de letters scherp blijven), wind eronder (`amb_wind_1`), op 3,2 s slaat de poort dicht (`gate_close_1`, met een kleine schok in beeld), naar zwart, dan het verhaal (26 s, stil). Skip rechtsboven. Daarna het beginscherm.
- Na de eerste keer alleen het logo (2,6 s, telt vanaf het moment dat het plaatje er staat; tik slaat over), dan het beginscherm (`localStorage burcht-banier.introGezien`).
- Nieuw `js/opstart.js` (gewoon script, in KERN, net als het logo). Slaat over bij een herstart midden in het spel (`geenTitel`) en in tests (`navigator.webdriver`). Weigert de browser geluid, dan speelt het filmpje stil.
- Ontbreekt het logo, dan staat de naam in letters; de foutmelding in beeld negeert dat ontbrekende logo. Vervagen met klasse `uit` (de klasse `weg` verbergt in stijl.css meteen).
- sw.js laat .mp4 met rust (de video wordt in stukken opgehaald; die kan de cache niet bewaren).
- Test `tests/opstart126.mjs` (13). Groen: bovenbalk125, test_stap17, proloog35, menu70, helden125, heldenles125. gedraaid77 en test_stap15 waren al rood.
- NIET op een iPhone gezien. Logotijd, wind- en poortvolume en de teksten "Tap to begin" en "Skip" na te lezen.

## 0.127.0: heldenles in een nieuwe volgorde; een held per spel, die na 3 minuten terugkomt
- Karels wens (28 november): in de les van level 9 eerst de heldenzaal bouwen en daarna de held kopen; je hebt hem niet vanaf het begin. Een gesneuvelde held komt na drie minuten terug. Je kunt maar één held per spel kopen.
- De gratis Rutger bij de start van level 9 en later is weg (main.js). In level 9 kost Rutger in de heldenzaal niets ("free"); in latere levels 2000 goud.
- Heldenles (js/heldenles.js), nieuwe volgorde: kaartje van Bartholt (verslagen heren dienen je, eerst een zaal; hij brengt planken en steen), zaal bouwen, zaal aantikken, Rutger kopen (andere helden geweigerd zolang de les loopt), kaartje, Rutger aantikken, Berserker, slotkaartje (een held per spel, na drie minuten terug). Sluit je het paneel zonder te kopen, dan vraagt de gids opnieuw de zaal te tikken.
- Een held per spel (js/leger.js): wie je kocht blijft je held; een andere kopen kan niet meer ("returns in m:ss. Only one hero per game"). Sneuvelt hij, dan komt hij na `CONFIG.held.terugNa` (180 s) met vol leven terug bij de heldenzaal, of bij de burcht als die er niet is. Meldingen bij sneuvelen en terugkomst. De aftelling wordt bewaard (`held` in de opslag). Start over wist de held.
- Spooktik: de tik die de zaal opende, kwam soms als klik op een heldkaartje terecht (in de test koos hij zo Lambrecht). Kaartjes en Buy negeren nu klikken in de eerste 0,45 s na openen (js/ui.js). Dat voorkomt ook een per ongeluk gekochte held.
- Tests: heldenles125 (22) en helden125 (32) aangepast en groen; golven109 verwacht in level 9 geen Rutger meer. Groen: berserker110, bouwlos121, haven106, bouwles124, legerles121, selectie, hud35, bovenbalk125, handelles116, proloog35, opstart126, test_stap15, test_stap17.
- Na te lezen: Engelse teksten van Bartholt en meldingen. Niet op een iPhone gezien. Het gidswolkje bij Buy valt deels over de uitleg van Rutger. Het zaalpaneel telt niet live af (alleen als je het opnieuw opent).

## 0.128.0: level 9 opnieuw opgebouwd: het Valkennest in een bevroren meer, met ijs dat breekt
- Karels wens (28 november): level 9 (The Mourngate) was saai. Nieuwe opzet: een rotsplateau midden in een bevroren meer, met het fort van Falconer op terrassen (zwart en zilver) en twee stenen bruggen. Karel keurde het beeld goed na screenshots.
- Kaart (js/kaart.js, stap 5a3; data/kaarten.json `rouwpoort.nest`): plateau 16, meer 26, bruggen voor en links, terrassen tot ring 4 (80) en ring 8 (44). Hoogte is alleen beeld: `kaart.lift` (pixels), `kaart.trap` (trap voor een terraspoort), `kaart.klif` (rotswand, niet begaanbaar in wegvinden.js). Ringgrens in kastelen.json naar 12.
- Nieuw kasteel `valkennest` (kastelen.json, materiaal kool) met een valkentoren naast de donjon en zilveren valkbeelden (kunst.js: tekenValkentoren, tekenValkbeeld; assets.json; kaart.js OBJECT 60 en 61).
- Tekenen (tekenaar.js): terrassen met rotswanden, sneeuw, ijspegels en treden; objecten en eenheden staan op de hoogte van hun terras.
- IJS (nieuw: js/ijs.js): het meer is begaanbaar (`kaart.ijs`). Soldaten lopen erover. Ram, katapult, belegeringstoren, trebuchet en ballista zakken erdoor: na 1,6 s kraken (groeiende scheuren) breekt het ijs, het tuig helt over en zakt in 6,5 s langzaam weg; wie op het gebroken stuk staat gaat mee. Het wak blijft open en is niet begaanbaar. Tijden zijn een schatting van Claude. Geluid tijdelijk met building_hit en wall_collapse.
- Rood kent zijn meer: in wegvinden.js kost een ijstegel voor rood 8 keer zoveel, dus zijn routes gaan over de bruggen (Karels keuze).
- Verborgen reserve van Falconer (campagne.json level 9): afstand 14, kant -1,5, op de oostflank van het plateau; op de nieuwe kaart viel hij anders aan de kaartrand.
- Tests: nieuw `tests/ijs128.mjs` (12). Groen: level9_75, kaart31, hoog70, belegering_poort50, helden125, heldenles125. kaartvorm34 en veldheer38 waren al rood (zonder dit werk dezelfde fouten).
- Nog niet gedaan (ronde 2): sneeuwstorm met zicht alleen voor de zieners, Bartholt legt de zieners uit, het verhaal van Gesina, de valken als ogen van Falconer, moeilijkheid. Wakken worden niet bewaard (na laden is het meer heel). Tikken houdt nog geen rekening met de terrashoogte; schaduwen vallen plat. De tekst van de reserve ("Out of the trees") past niet meer: er staan geen bomen. NIET op een iPhone gezien.

## 0.128.1: level 9 ronde 2: sneeuwstorm, zieners, valken
- Sneeuwstorm (nieuw: js/storm.js; campagne.json level 9 `storm`): eerste na 150 s, daarna elke 170 s, 45 s op volle kracht, 6 s op- en aflopen. Bartholt waarschuwt 12 s van tevoren. Tijden zijn een schatting van Claude.
- In de storm (strijd.js stormZicht, verborgenVoor): je ziet een man van rood alleen binnen 3 tegels van een eigen soldaat, of binnen 10 tegels van een ziener. Wat je niet ziet, kun je niet aantikken en niet beschieten (ook je burcht niet), behalve van vlakbij (1,6 tegel).
- Tekenen (tekenaar.js tekenStorm): een witte wand over het scherm met heldere plekken rond je soldaten en een groot gat rond je zieners, plus jagende sneeuw.
- Valken: Falconer ziet in de storm wel, dankzij zijn valkentoren. De valkentoren is nu van rood en aan te vallen (een trebuchet haalt hem vanaf de oever, bereik 28). Valt hij, dan is ook rood blind in de storm, en hij bouwt hem niet terug.
- Zieners: melding als er een sneuvelt ("Only one can still see through the storm" / "From now on every storm leaves you blind").
- Teksten (CONCEPT, door Karel na te lezen): intro en verhaal (Gesina stuurt haar laatste twee zieners; "a seer" rechtgezet naar twee), melding bij aankomst van de zieners, drie nieuwe berichten van Bartholt (zieners op 8 s, het ijs op 35 s, de reserve op 70 s, de valkentoren op 110 s), reservetekst "Out of the snow".
- Tests: nieuw `tests/storm128.mjs` (12). Groen: ijs128, level9_75, kaart31, hoog70, belegering_poort50, helden125, heldenles125, golven109, proloog35, test_stap15, test_stap17 (versie in de test bijgewerkt; die stond in 0.128.0 nog op 0.127.0).
- Nog open: moeilijkheid van level 9 (sterkte), wakken en storm worden niet bewaard, echt ijs- en stormgeluid.

## 0.129.0
- Level 9: links van je burcht een ijsmeer met open water, drijvende ijsschotsen en aangevroren oeverijs. Een geul loopt naar de kaartrand; daar bouw je een haven en varen je schepen. Rood krijgt hier geen haven (`alleenJij`).
- Level 9: geen kopererts op de kaart en geen kopermijn in het bouwmenu (`geenBouw`). Koper koop je via de haven (18 goud per 10).
- Level 9: de akkers die bij de start naast je burcht lagen zijn weg (`geenAkkers`).
- Nieuwe test: tests/ijsmeer129.mjs (13).

## 0.129.1
- Level 9: het ijsmeer loopt door tot de linkerrand van de kaart (`totRand: 10`, grillige oever). Minder schotsen op het grote meer. Het bosje voor de houthakker staat nu rechtsonder van je burcht.
## 0.130.0: intro bij elke start, zonder openingstekst
- Karels wens: het filmpje komt bij elke start (logo met "Tap to begin", tik, mist en poort, verhaal, Skip), niet meer alleen de eerste keer. `burcht-banier.introGezien` wordt niet meer gebruikt.
- De tekst "In the vale of Aldervale, / banners decide who rules." is uit het eerste shot van het intro (intro.mp4 opnieuw gemonteerd, 31 s, 4,9 MB).
- Test `tests/opstart130.mjs` (12, vervangt opstart126). Groen: bovenbalk125, proloog35, heldenles125, test_stap17.

## 0.130.1 (29 november 2026): portretten direct zichtbaar
- Service worker: plaatjes en geluid (jpg, png, webp, svg, mp3) eerst uit de cache, pas daarna van internet. Netwerk eerst liet portretten op mobiel netwerk seconden leeg. Code en data blijven netwerk eerst.
- ui.js: alle 22 portretten worden bij de start geladen en uitgepakt en in het geheugen bewaard (`window.__portretten`).
- Adviseursportret krijgt alleen een nieuwe src als het echt een ander portret is.
## 0.131.0: de rode heer praat in elk level, zoals Rutger in level 8
- Karels wens: in elk level de rode koning met tekstwolkjes in de verhaalbalk (portret en naam), zoals Rutger in White Dike.
- data/campagne.json: per level 6 tot 9 nieuwe zinnen van de heer (`wie: heer`), achteraan de lijst berichten zodat al getoonde berichten in een lopend spel kloppen. Momenten: na 45 s (begin), bij aanval 1/2/3/5 (Stillwater ook 7 en 10), als jouw burcht onder 50% komt, als zijn burcht onder 75%/50%/25% komt en als hij zelf gewond raakt. The Fen: drie golven en een zin als het vuurleger binnenloopt (615 s). Mournkeep: geen zinnen bij een gewonde Ottger (hij vecht niet zelf).
- Elke heer in zijn eigen karakter (Reinout schuldig, Mechteld trots, Hademar rekent, Brandt jaagt, Aleid commandeert, Lambrecht bouwt, Everhard stempelt, Falconer zwijgt en dient, Ottger rouwt). Alle Engelse teksten van Claude: na te lezen.
- Bijwerking: in een level dat nu al loopt kunnen de vaste berichten van Bartholt en Karel (berichtenAltijd) één keer opnieuw komen.
- Test `tests/heren131.mjs` (27). tests/verhaal31.mjs geeft dezelfde 5 fouten als zonder deze wijziging (briefing, al eerder kapot).
## 0.132.0
- Level 9: begint met 100 hout en 50 steen (`begin`).
- Level 9: kaart twee keer zo groot (80x80 naar 113x113, oppervlakte x2), de pas veel breder: ongeveer de helft minder rotsen; minder stenen langs de oever van het nest (`nest.oeverStenen`). Grens voor kaartgrootte nu 128.
- Level 9: zeven kampvuren (op het plateau en aan het eind van elke brug), bij elk vuur twee ridders, een bijlridder, een kruisboog en een vaandeldrager (`rood.vuurGarnizoen`, js/strijd.js). Ze warmen zich en kijken naar het vuur, en vechten als je dichtbij komt. Op het erf van het fort twintig man (`slotGarnizoen`) en meer wachters op de muren (20).
- Level 9: vier valken cirkelen boven de valkentoren (js/valken.js). Om de 22 tot 36 seconden duikt er een op een groep van jou; dan komt het garnizoen in de buurt erop af. Valt de toren, dan vliegen ze weg.
- Level 9: ijsvissers op het bevroren meer rond het nest (weg als er soldaten komen) en zeehonden op de schotsen bij je haven (js/ijs.js).
- Level 9: sporen in de sneeuw (js/sporen.js): voetstappen, hoefjes en wielsporen die in 45 seconden dichtsneeuwen, in de storm vier keer zo snel.
- Nieuwe test: tests/leven132.mjs (13). tests/ijs128.mjs rekent nu vanaf het nest in plaats van vaste tegels.

## 0.133.0: zien en horen als een held zijn ability gebruikt; helden zwakker
- Karels wens (29 november): bij een ability iets horen en zien; de helden waren te sterk. Rutger als eindbaas van level 8 blijft even sterk als eerst.
- Voor elke held: een gouden ring die uitdijt en de naam van de ability boven zijn hoofd ("Berserker!"). De knop licht op bij gebruik; is de ability weer klaar, dan klinkt een korte ting en pulseert de knop.
- Rutger, Berserker: hoorn en kreet, een rode gloed zolang het duurt, een korte schok van het beeld. Mechteld, Wind Volley: een korte windstoot (geluid.js kan nu een stuk van een lang geluid spelen, `opt.duur`), windkrullen naar het doel, negen pijlen in een boog en een lichte cirkel waar ze inslaan. Lambrecht, Quick Repair: hamerslagen, de heal-klank en gouden vonken boven elk hersteld bouwwerk. Brandt, Snare: een touw om de voeten van elke gevangene zolang hij vastzit; geluid voorlopig ladder_place en hay_fork (een knallend touw bestaat nog niet).
- Balans (data/economie.json, schattingen): Rutger 3000 → 1500 leven, schade 45 → 34, raakt 3 in plaats van 4 extra, Berserker 8 s (was 10) en wacht 120 s (was 90). Mechteld 700 → 400 leven, schade 26 → 20, schutters 15% verder (was 20%), Wind Volley 30 schade (was 40) en wacht 75 s (was 60). Lambrecht herstel 0,8%/s (was 1,5%), Quick Repair 30% (was 40%) en wacht 120 s (was 90). Brandt oogst 15% sneller (was 25%), Snare 5 s (was 6) en wacht 75 s (was 60). Prijzen en terugkomst na 3 minuten ongewijzigd.
- Eindbaas: nieuw veld `baas` bij rutger (3000 leven, schade 45, 4 extra); strijd.maakHeld past dat toe als hij als vijand verschijnt.
- Tests: helden125 (36, met balans en effecten), heldenles125 (22), golven109 (17, eindbaas 3000). Groen: berserker110, bouwlos121, haven106, bouwles124, legerles121, selectie, hud35, bovenbalk125, handelles116, proloog35, zeeleven112, test_stap15, test_stap17.
- Na te lezen: niet op een iPhone gezien (schok, ring en tekst op het kleine scherm, volume van de wind). Alle balansgetallen zijn schattingen; nog niet echt tegen een level gespeeld.

## 0.133.1
- Start over in level 9 zet het weer terug: een lopende storm is meteen weg en de eerste storm komt weer na 150 seconden (storm.wis). Ook terug: de valken boven de toren (eerste verkenning weer na 25 s), de sporen weg, de wakken in het ijs weer dicht en de ijsvissers weer op hun plek.
- Level 9: het open water van het meer bij je haven is nu diep koud blauw met golfjes, zodat je het meteen onderscheidt van het ijs (js/ijs.js tekenWater).
- Level 9: in het open water zwemmen zeehonden met een kielzog en duiken soms even onder. Ongeveer een op de drie keer zwemt er een naar de ijsrand van de oever, gaat daar 12 tot 37 seconden liggen en glijdt dan terug het water in (js/ijs.js zwemmers). Start over zet ze terug.
- Nieuwe test: tests/weer133.mjs (6); tests/ijsmeer129.mjs uitgebreid naar 16 controles.

## 0.134.0: alle kazernes met kaartjes (poppetje, vaardigheid, stats, Train)
- Karels wens (29 november): alle barakken zoals de heldenzaal: het poppetje, wat hij kan, de stats, en kopen met een knop. Ook voor siege, mystiek (en de stal).
- In elke kazerne staat bovenaan een rij kaartjes met het poppetje (blauw, uit tekenaar.js `figuurVan`), de naam en de goudprijs ("+" als er meer kost). Veel soldaten: de rij schuift opzij. Tik een kaartje: eronder staan de naam, wat hij kan (de `tip`), Life, Damage (en tegen muren), Range, Speed, de volle kosten met boeren en legerplaatsen, en de knop "Train … · prijs". Kan het niet, dan staat erbij waarom. Train blijft staan, dus vaker tikken = meer soldaten.
- Nieuwe Engelse uitleg (na te lezen) voor Knight, Archer, Battering Ram, Ladder Bearer, Catapult, Siege Engineer en Siege Tower; die hadden er nog geen.
- ui.js: `toonKaarten` voor helden en soldaten samen; bij een gelijke rij worden alleen teksten bijgewerkt, zodat geen tik verloren gaat. De spooktik-bescherming geldt nu voor alle kazernes. Het legerpaneel schuift als het te hoog wordt.
- Les (gids.js, soort opleiden): de gids wijst nu Train aan, of een kaartje dat je kunt betalen.
- Tests aangepast: proloog35, mystiek27, campagne30, siege52 (kaartjes en Train). Groen: proloog35, mystiek27, legerles121, ronde37, helden125, heldenles125, hud35, selectie, bovenbalk125, bouwles124, handelles116, golven109, test_stap15, test_stap17. campagne30 (8 fout) en siege52 (4 fout, golven level 4) faalden vóór deze versie al precies zo.
- Na te lezen: de Engelse teksten; niet op een iPhone gezien (paneelhoogte in liggende stand, schuiven van de rij).

## 0.136.0: nieuw intro met verteller
- Karels wens: een mysterieus intro over de vale (niet het verhaal van Karel), met mooie en donkere oorlogsbeelden, en een stem die het vertelt. Het einde mag niet afkappen en het logo Aldervale moet een achtergrond hebben.
- `beelden/intro/intro.mp4` vervangen (34,2 s, 1280x592, 4,6 MB): logo met mist en poort (5 s), daarna de verteller ("There is a vale where the mist never lifts...", stem Aldervale Narrator van ElevenLabs) op beelden van dal, dorp, rode rivier, belegerde muur, zwarte banier, lege troon en dal, en tot slot het logo Aldervale boven het dal in de schemering met waaiende mist (7,5 s). Wind, verre strijd en een kerkklok eronder; het geluid sterft in ±4 s weg. Stem droog en dichtbij (geen galm, iets meer helderheid, compressie); de achtergrond zakt weg als de verteller spreekt.
- Het filmpje is per shot al op telefoonformaat uitgesneden; `#opstart-video` staat daarom op object-position 50% 50%.
- Test opstart130 (12) en test_stap17 groen.
- Na te lezen: Engelse vertellertekst (door Claude), volume stem en geluid, niet op een iPhone gezien. Stem gemaakt met een gratis ElevenLabs-account: commercieel gebruik nagaan.

## 0.136.1
- Level 9: voetafdrukken, hoefijzers en wielsporen komen alleen nog in de sneeuw en op dichtgevroren water. Op de grijze aarde van paden en erven, op zand en op akkers blijven ze weg (js/sporen.js inSneeuw).
- tests/leven132.mjs: nieuwe controle dat er geen enkele afdruk op aarde ligt (14).

## 0.137.0
- Level 9: je bouwgebied is twee keer zo ver: tot 28 tegels van het midden van je burcht (was 14). Zo kun je je kasteel en dorp twee keer zo groot maken, passend bij de grotere kaart. Andere levels blijven op 14.
- Een level kan nu een eigen bouwStraal hebben in data/campagne.json (js/main.js).
- Level 9: het steen ligt verder van je burcht, naar boven op het scherm (19 tegels schuin omhoog, was 9). Een steengroeve kan erbij, want het valt binnen het nieuwe bouwgebied.
- Level 9: Bartholt waarschuwt niet meer dat het ijs geen belegeringswerktuigen draagt; die zin is ook uit de introductie gehaald. Je ontdekt het nu zelf.
- Nieuwe test: tests/bouwgebied137.mjs (9).

## 0.138.1
- Level 9: je krijgt aan het begin geen twee zieners meer van Gesina. Ook Bartholts bericht over de zieners is weg, net als de zin erover in de introductie en het verhaal.
- Bartholts tip over de reserve zegt nu: verken zijn flank voordat je het fort bestormt (was: stuur een ziener vooruit). Ontdek je de reserve, dan staat er: Your men spot soldiers hidden on the flank.
- Ook de stormwaarschuwingen noemen geen zieners meer (Keep your men close together; You see only what stands near your men), en de meldingen over een gesneuvelde ziener zijn weg.
- Gevolg: in een sneeuwstorm zie je rood alleen nog vlak bij je eigen mannen. De reserve ontdek je door er dichtbij te komen. Na winst krijg je de ziener nog steeds als beloning.
- Level 9: de kopermijn staat weer in het bouwmenu, maar je kunt hem nergens neerzetten. Probeer je het, dan zegt het spel: there is no copper ore anywhere in these lands. Buy copper from the ships at your harbour. Dit geldt op elke kaart zonder koper (js/bouwen.js, bouwwerken.json geenOpKaart). Bij de eerste poging zegt Bartholt ook: There is no copper ore in these lands, Sire. Build a harbour on the lake and buy copper from the ships. Eén keer per spel; na Start over weer.
- Level 9: de zwemmende zeehonden zijn weg, en daarmee ook de zeehonden die op de kant gingen liggen. De zeehonden op de ijsschotsen blijven.
- Helden krijgen langzaam hun leven terug: 2,5% van hun maximum per seconde als ze 5 seconden geen klap hebben gehad, 0,6% per seconde midden in een gevecht (CONFIG.held). Een held met de helft van zijn leven is na ongeveer 20 seconden rust weer heel. Geldt voor jouw held, in elk level.
- Berserker (24 goud, 3 koper) een stuk sterker: leven 42 naar 90, slag 13 naar 20, sprong 34 naar 55. Tip aangepast.
- Saboteur: blaast een muur, toren, poort of sluis in één klap weg (ontploffing = het hele eigen leven van wat hij raakt; was de helft van een muur). Tip aangepast. Let op: rood gebruikt saboteurs in level 8, 9 en 10, berserkers in level 8.
- Fout hersteld (alle levels): soldaten op een toren zetten. Een tik midden op de romp van een toren telde niet; de soldaat liep dan naar de grond ernaast. Nu werkt de hele toren, van voet tot kantelen (js/main.js muurOnder loopt alle hoogtes af).
- Nieuwe tests: tests/koper137.mjs (4), tests/heldherstel137.mjs (4), tests/torentik137.mjs (4); ijsmeer129 nu 18; saboteur124 nu ook met toren (5).
- Tests storm128 en level9_75 aangepast: ze zetten zelf zieners neer om de zienersregels te blijven controleren.

## 0.139.0: in elk level wacht de volgende aanval tot de laatste man van de vorige dood is
- Karels regel (25 november) gold alleen in level 8 (golven.js, 0.120.2). In de andere levels liep de klok door vanaf het moment dat een aanval vertrok. Nu centraal in strijd.js: `golfMannen` (de mannen van de laatste aanval, `stuurLeger` met telAls), `golfOver()`, en in de stand `golfBezig`.
- Rode heer (rood.js): `sinds` telt alleen als de vorige aanval verslagen is; de aanval zelf gaat ook pas dan. Aanvalsrooster (Greyford, rood.js `roosterStap`): de klok staat stil tijdens een aanval. Klok zonder heer (strijd.js): idem.
- Level 4 (The Fen, doel.js): de golven komen niet meer op vaste momenten. Na de laatste man van een golf duurt het `tussen` seconden tot de volgende. Tussen gezet op 60 (was 120) en `aantal` op 3, zodat de drie golven (12, 20, 25) nog binnen de 10 minuten passen. Schatting: Karel moet spelen. De klok linksboven toont tijdens een golf "Raiders, N left".
- Level 6 (Giant's Spine, loodsen.js): `s.volgende = -1` zolang er mannen van de golf leven; daarna de gewone wachttijd.
- Vangnet zoals in level 8: zijn er 60 s lang nog maar 1 tot 3 mannen van de aanval over (vast of onbereikbaar), dan vluchten ze ("The last attackers lose heart and flee."). Uitvallen tellen niet als aanval. Na herladen midden in een aanval tellen alle aanvallers mee.
- Test nieuw: tests/golfregel139.mjs (13). Aangepast: hut70, golven77 (doden de golf eerst). Al rood vóór deze wijziging: golven109 (Rutger), groei41, heren35 (level 8), hut36, veldheer38.

## 0.140.0
- Haven: nieuwe knop Repeat in het havenbord (naast Close). Staat hij aan, dan vaart het schip na terugkomst en lossen meteen opnieuw uit met dezelfde order (zelfde kant, goed en partij). Aanzetten kan terwijl het schip op zee is (geldt voor die order) of aan de kade (geldt voor de volgende Buy of Sell). Nog eens tikken zet hem uit.
- Kan de herhaling niet (te weinig goud, goederen of ruimte), dan wacht het schip aan de kade met een melding ('Repeat waits at the quay: ...') en vaart vanzelf zodra het weer kan. Repeat wordt bewaard bij opslaan.
- Fout opgelost: de havenklok toonde 1:00 bij 1:59 resterend.
- Nieuwe Engelse teksten (na te lezen): 'Repeat', 'Repeat: on', 'Repeats: buy 10 wood.', 'Repeat on. ...', 'Repeat off. ...', 'Repeat waits at the quay: ...', 'Repeat: your ship sails again to ...'. tests/herhaal140.mjs (14 goed). Niet op de iPhone gezien.

## 0.141.0
- Fout opgelost (level 9): de gele ring waar je soldaten heen stuurt was onzichtbaar tijdens een sneeuwstorm. De storm (witte laag, alleen open rond je eigen mannen) werd over de ring heen getekend. Nu komt de ring in een storm nog eens bovenop (tekenaar.js `doelRing`, `doelRingNu`).
- De ring heeft nu overal een donkere rand onder het geel en is iets feller geel, zodat hij ook op sneeuw en licht zand te zien is. Ook de ring op de muur.
- Gecontroleerd met screenshots in level 2, 8 en 9 (met en zonder storm). Niet op de iPhone gezien.
## 0.141.1
- Fout hersteld (level 9): het rode kasteel staat op een terras en wordt daardoor hoger getekend. Een tik op een rode muur zocht op de grond onder het terras en miste vaak (in de test 162 van de 240 tikken). Nu houdt de tik rekening met de hoogte van het terras: alle 240 raak.
- Ook een gewone tik op het terras (lopen naar een plek, bijvoorbeeld binnen het rode kasteel) geeft nu de tegel waar je op tikt, en je eigen muren op een terras zijn goed aan te tikken (js/main.js grondOnder, muurOnder, roodOnder).
- Nieuwe test: tests/roodtik140.mjs (3). spel.tikDoel voor tests.

## 0.142.0: de rode heer roept in een tekstwolkje boven zijn hoofd
- Karels wens: wolkjes die van het poppetje afkomen, zoals bij Rutger in White Dike, niet in de verhaalbalk bovenaan.
- Nieuw: js/heerroep.js. Een wolkje (crème, donkerrode rand, puntje naar de heer, tot drie regels) boven de rode heer, 6 seconden; wolkjes wachten op elkaar. Elke 40 tot 70 seconden een losse kreet uit `kreten` in campagne.json (5 per heer), als er even niets gezegd is.
- De 75 heerzinnen uit 0.131.0 hebben nu `"bubbel": true` en komen als wolkje (verhaal.js). Staat de heer niet op de kaart of is hij dood, dan komt de zin toch in de balk. De oude verhaalzinnen van de heer (zoals een overgave) blijven in de balk.
- Niet in de proloog en niet in White Dike (Rutger heeft daar zijn eigen wolkje).
- Tests: tests/heerroep142.mjs (28, met schermafdrukken per level), tests/heren131.mjs (27).

## 0.142.1
- Fout opgelost: soms zwarte vlakken met witte lijnen door het beeld (iPhone). Oorzaak: te veel canvasgeheugen. Safari op de iPhone kapt rond 224 MB af; het spel zat bij de start van een level al op ongeveer 224 MB (gemeten in Chrome, 859 x 396, pixelratio 3), en bij schuiven en uitzoomen kwam er geheugen bij.
- Poppetjes en machines (soldaten.js, machines.js, werkers) worden pas getekend als een soort voor het eerst in beeld komt (assets.js `uitgesteld`, tekenaar.js `soldaten` met getters). Start van level 3 nu ongeveer 94 MB.
- Tijdelijke doeken bij het tekenen van poppetjes (heren.js, soldaten.js, machines.js), weggegooide grondstukken (landschap.js) en het oude stormdoek geven hun geheugen meteen terug (breedte en hoogte op 0).
- Grondstukken: er worden nooit minder bewaard dan er in beeld zijn plus 12 (ver uitgezoomd werden ze anders elk beeld gemaakt en weggegooid).
- Mogelijk effect: een kort haperinkje als een nieuwe soort voor het eerst verschijnt. Niet op de iPhone gezien.
- Nieuwe test: tests/geheugen138.mjs (telt canvasgeheugen bij de start en na lang schuiven ver uitgezoomd).
- Siege Engineer: valt nu onder Siege in plaats van Melee (leger.js groepVan: wie bouwt is belegering). Hij vecht nooit: schade en schade aan bouwwerken 0 (economie.json), telt als vreedzaam (geen doelwit kiezen, niet terugslaan, aanvalsbevel op soldaat of bouwwerk telt niet voor hem), en een doel dat toch op hem gezet wordt, wordt elk beeld gewist (strijd.js). Geldt ook voor rode engineers. Tip: 'Never fights.' (na te lezen). Nieuwe test: tests/ingenieur138.mjs.

## 0.143.0: nieuwe beelden in de intro
- De shots 2 (dal in de mist), 3 (zilveren rivier), 6 (vaandel valt) en 8 (mist trekt op) zijn vervangen door nieuwe Gemini-clips in de donkere stijl. Het dal achter het titellogo is nu het beeld van shot 8.
- Stem, geluid en timing zijn gelijk gebleven. Alleen beelden/intro/intro.mp4 is veranderd (34,2 s, 4,8 MB).
- Bekend: de overgang van shot 8 (warm) naar de donkere titel is een zichtbare sprong.

## 0.144.0: muziek (concept)
- Vier nummers in muziek/, gemaakt door Claude als concept (eigen composities in de geest van Jeremy Soule, gesynthetiseerd; het script staat in muziek/concept/maak.py). Karel maakt later zijn eigen muziek: een bestand met dezelfde naam erin zetten is genoeg.
  - soundtrack.mp3 (1:56): beginscherm, levelkaart, verhaalbeeld, na winst of verlies.
  - rust.mp3 (3:00): tijdens het spelen, heel kalm (door Karel goedgekeurd).
  - strijd.mp3 (1:20): zodra er gevochten wordt, bombastisch (versie 3, wacht op Karels oordeel).
  - viking.mp3 (1:10): White Dike (level 8) in plaats van rust, een vrolijke jig voor Rutger de gek (versie 2, wacht op Karels oordeel).
- js/geluid.js: elk nummer is een <audio> in een lus via Web Audio (geen AudioBuffer: te veel geheugen op de iPhone). Strijd begint bij 3 vechtgeluiden binnen 4 s (ook buiten beeld), terug naar rust na 12 s zonder gevecht; rust gaat verder waar hij was. In- en uitfaden. Geen muziek tijdens het intro en in de achtergrond. Getallen in data/geluiden.json (muziek), geschat: na te lezen. Per level een ander nummer via muziek.levels.
- Menu: eigen knop "Music: on/off" en schuif, los van de effecten.
- sw.js: muziek gaat langs de service worker (een <audio> vraagt stukjes op, net als de video), dus geen muziek offline.
- Bekend: bij de herhaling van een mp3 kan een heel kort gaatje zitten. Niet op de iPhone gehoord.
- Nieuwe test: tests/muziek144.mjs (21).

## 0.144.1
- Viking (White Dike) versie 4 door Karel goedgekeurd: zachter, ronder, meer galm, even zacht als de rustmuziek (geen tamboerijn meer, zachte vedel, filter op het hoog).
- Strijd: Karel kiest variant 4 uit ElevenLabs Music (flow NiisjAHs0RAcMmfZZSCc, generatie 7vmeOarD7DjN3M2pLuex). Nog in te zetten als muziek/strijd.mp3 zodra het bestand er is.

## 0.144.2
- Strijdmuziek vervangen door variant 4 uit ElevenLabs Music (door Karel gekozen). Lus gemaakt: einde op 84,9 s, 2 s overvloeien in het begin, 82,9 s lang, volume gelijkgetrokken. Licentie: gratis ElevenLabs-abonnement, commercieel gebruik waarschijnlijk niet toegestaan; na te gaan voor een uitgave.

## 0.144.3
- Soundtrack vervangen door een nummer uit ElevenLabs Music (50 s, alleen instrumenten, 750 credits). Lus: stilte aan het begin weg, de laatste 3 s uitklinken over het begin gelegd, 46,6 s lang, volume gelijkgetrokken. Licentie: gratis abonnement, na te gaan voor een uitgave. Mijn eigen soundtrack blijft na te maken met muziek/concept/maak.py.

## 0.144.4
- Introfilm: de soundtrack speelt zacht mee onder de film (half volume, muziek.introVolume 0,5; geschat, na te lezen), zodat de verteller verstaanbaar blijft. Logo en "Tap to begin" blijven stil. Na de film (of Skip) loopt hetzelfde nummer door op het beginscherm, op vol volume.
- Nieuwe test: tests/intromuziek144.mjs (7). muziek144 (21) en opstart130 (12) groen.

## 0.145.0: nieuwe introfilm
- Nieuwe intro (49 s met studiologo): dal in de mist, zilveren en rode rivier, muur, leger met fakkels, duel van twee ridders, vallend vaandel met soldaten erachter, juichende koning, troon, vaandel omhoog en de titel Aldervale op de nieuwe slotbeelden.
- Stem is dezelfde opname, maar tussen de zinnen geknipt en over de nieuwe lengte verdeeld. Wind, strijdgeluid en klok staan op de nieuwe tijden. Film is 8,6 MB.
- Te controleren door Karel: of elke zin bij het juiste beeld valt, en of 9 s zonder stem (leger en duel) niet te lang is. De muziek van 0.144.4 speelt zacht onder de film mee.

## 0.145.1
- Introfilm (nieuwe film van 0.145.0): tijdens het donkere deel speelt de strijdmuziek, van de rode rivier (knip op 13 s) via muur, leger, duel, vallend vaandel en juichende koning tot de troon (knip op 35,25 s). Daarna draait de soundtrack terug in voor het opgeheven vaandel en de titel, en loopt door op het beginscherm. Half volume onder de verteller. Tijden in data/geluiden.json muziek.introStrijd (12,5 en 35: muziek draait iets voor de knip in). Vervangt de tijden van 0.144.5 (oude film).
- tests/intromuziek144.mjs: 10 checks (film in echte tijd).

## 0.145.2
- Duel van de twee ridders uit de introfilm gehaald op verzoek van Karel. De film is weer 43 s (5 s studiologo, 38 s film); de stem staat weer op de eerdere tijden. Alleen beelden/intro/intro.mp4 is veranderd (6,5 MB).
- Muziektijden meegenomen: introStrijd tot van 35 naar 29 s (troon begint nu op 29,25 s in de film), van blijft 12,5 s.

## 0.145.3
- Wachtschermen: de soundtrack loopt door van het hoofdmenu naar het verhaalbeeld en de briefing, ook na het herladen bij het kiezen van een level (plek in sessionStorage aldervale.soundtrackPlek). Pas bij Begin komt de rustmuziek (of viking in level 8).
- Na het herladen start het geluid meteen opnieuw als het al aan stond (sessionStorage aldervale.geluidAan). Op de iPhone kan dat pas bij de eerste tik (Safari laat geen geluid zonder tik toe); dan gaat de soundtrack daar verder.
- Level 8 (White Dike): bij een gevecht de strijdmuziek, daarna terug naar viking. Dat werkte al; nu getest.
- Nieuwe test: tests/wachtmuziek145.mjs (11).

## 0.146.1
- Introfilm: bij "kings rise" nu een dronebeeld over een grote havenstad (Gemini, goud licht, schepen, kasteel) in plaats van de koning, en het shot met het leger met fakkels (vlak voor het vallende vaandel) eruit op verzoek van Karel. De film is 40 s (5 s studiologo plus 35 s). De stem is tussen de zinnen verschoven zodat elke zin bij hetzelfde beeld blijft. Alleen beelden/intro/intro.mp4 is veranderd (6,2 MB). Muziek: geen wissel meer in de film (0.145.5), dus geen tijden aan te passen.
- Nog open: het vallende vaandel vindt Karel niet goed; een vlaggenveld-clip had een gouden leeuw op de vaandels (lijkt op de Alliance uit Warcraft) en is niet gebruikt.

## 0.146.2
- Introfilm: bij "every banner fell once" nu een mistig veld met gevallen vaandels in de modder (Gemini) in plaats van de vallende vlag. De film blijft 40 s. Alleen beelden/intro/intro.mp4 is veranderd.
- Let op (risico, door Karel aanvaard): de vaandels in dit beeld hebben een gouden leeuw op blauw, wat op het logo van de Alliance uit World of Warcraft lijkt. Karel vindt de gelijkenis niet te groot. Voor een echte uitgave opnieuw te laten maken met een witte toren op de vaandels.

## 0.147.0: knoppen in spelstijl
- Levelkaart: Back is een houten medaillon met gouden pijl, "Choose a level" staat midden boven op het blauwe lint, de uitleg onderaan op een houten plank.
- Alle gewone knoppen (menu, briefing, tutorial, bouwbalk, legerbalk) zijn hout met gouden rand en een klassieke letter. Vaste regel van Karel: geen vlakke systeemknoppen.

## 0.147.1
- Introfilm: op het lint van het titellogo staat nu "BANNERS OF THE VALE" (alleen in de film; het logo in het spel is ongewijzigd). De titelkaart is korter (4,8 s), het stadsshot bij "kings rise" is 2,5 s in plaats van 3,5 s zodat de pauze tot "kings are buried" korter is, het opgehesen vaandel duurt 4 s, de klok klinkt niet meer over het woord "Aldervale" en de wind zakt weg onder de stem. De film is 37,5 s (5 s studiologo plus 32,5 s). Alleen beelden/intro/intro.mp4 is veranderd.
- De verschillende vaandels in de film zijn bewust: elke speler maakt straks zijn eigen vaandel ("every banner fell, every banner rises").

## 0.147.2
- Muziek onder de introfilm op de iPhone (Karel hoorde die niet): twee vermoedelijke oorzaken aangepakt. (1) De audio wordt nu als "playback" aangemerkt (navigator.audioSession, iOS 16.4 en nieuwer), zodat de muziek niet zwijgt door de stilteschakelaar terwijl de stem uit de film wel klinkt. Gevolg: het spel speelt voortaan ook geluid als de stilteschakelaar aan staat; uitzetten kan via Sound en Music in het menu. (2) Staat de audio op "interrupted" of "suspended" (iOS doet dat soms als de film met geluid start), dan probeert het spel elke 0,4 s opnieuw te hervatten. Niet op een echte iPhone getest; de testset in de browser blijft slagen.

## 0.147.3
- Zwarte omlijsting rond het adviseurportret en het tandwiel weg: knoppen met een eigen plaatje (portret, tandwiel, oog, medaillons, logboekfilters, sluitknop van Your people) erfden sinds 0.147.0 de schaduw van de houten knop. Controle: tests/beeld_randen.mjs.

## 0.149.0: nieuw beginscherm, campagnekeuze en Modes (4 december 2026)
- Beginscherm: Campaign, Battle, Modes. Free play en Continue zijn weg. Logo zonder de banier met eikenblad (bestaand plaatje bijgesneden, ondertitel opnieuw op het lint gezet).
- Campaign opent drie kaarten: The Search for Wessel (speelbaar, telt de gewonnen levels), Age of the Lion en Rivers of Silver (op slot, "Coming soon", voorlopige beelden in beelden/campagnes/*.svg tot er Gemini-schilderijen zijn). Wessel opent de levelkaart; terug op de levelkaart gaat naar de campagnes. Verder spelen: tik op het level waar je bent.
- Modes: Standard met Easy, Normal en Hard (het oude vrij spel met de profielen rustig, normaal, zwaar; "No attacks" is niet meer te kiezen). Endless op slot, komt in de volgende stap.
- Battle zit op slot tot level 3 gewonnen is (BATTLE_NA in main.js); het eindscherm van level 3 meldt het de eerste keer. Daarna zegt de knop dat Battle nog gebouwd wordt.
- Het oude menu met vrij spel en missies (#menu) wordt niet meer geopend.
- Test: tests/menu149.mjs (17 goed). Aangepast: test_stap17, menu19, haven106, visserij120, legerles121 (geen Continue/Free play meer). Al rood voor deze versie: menu19 "spel loopt weer", haven106 en legerles121 "kaartje".
- Na te lezen (Engelse teksten door Claude): ondertitels van de kaarten, meldingen bij Battle, Endless en de campagnes op slot.

## 0.151.0: laadschermen, hele kaart, geluid (4 december 2026)
- Opgelost: op het beginscherm klonk de donder van level 10 door. De kaart wordt achter het menu doorgetekend en elke bliksemflits speelde donder. Donder en kerkklok zwijgen nu op het beginscherm, de levelkaart, het verhaalbeeld en de briefing; wat nog klinkt sterft zacht weg.
- Echte laadschermen: kies je een level, dan herlaadt het spel meteen en wordt het level achter het verhaalbeeld opgebouwd. "Continue to level" komt na minstens 10 s en niet voor alles klaar is; daarna begint het level direct. Gevolg op de iPhone: na het herladen is de muziek pas te horen na een tik ("Tap anywhere for music").
- Uitzoomen: op elke kaart kun je uitzoomen tot de hele kaart in beeld is (camera.js zoomMin). Onder zoom 0,4 tekent de grond met de lichte stukken (canvasgeheugen iPhone). Het weer blijft zichtbaar.
- Geluid ver uitgezoomd: wind en regen ("weer": true in data/geluiden.json) blijven klinken; de spelmuziek (rust) van 0,55 naar 0,8.

## 0.152.0: Gemini-beelden voor de menukaarten en een nieuwe levelkaart (4 december 2026)
- Kaartbeelden van Karel (Gemini): Age of the Lion en Rivers of Silver (beelden/campagnes/*.webp), Standard en Endless (beelden/modes/*.webp). The Search for Wessel houdt het verhaalbeeld van level 1 (Karels keuze). Voorlopige SVG's weg.
- Nieuwe levelkaart (beelden/levelkaart.webp, 2560 x 1085, opgeschaald uit 1024 x 434): namen staan in het schilderij, dus het spel zet geen namen meer (levelkaart.json `namen: false`). Punten iets kleiner (`straal: 50`) en naast de plekken gezet (campagne.json `punt`). Geen gouden weg en geen brug meer: de weg op dit schilderij vertakt; voortgang zie je aan de vinkjes. Geen vaste uitlegplank meer onderin (dekte The Fen af).
- Tests: menu149 17 goed, kaart31 aangepast 15 goed, menu19 22 goed (1 bekende).

## 0.152.0 (vervolg): mooiere knoppen voor de moeilijkheid (4 december 2026)
- Easy, Normal en Hard bij Standard: houten plaatjes met gouden rand en klinknagels, met 1, 2 of 3 zwaardjes; het lopende spel blauw met gouden gloed.
- Tekst: "the enemy" in plaats van "a red lord" (kaart Standard, doel in Standard) en "enemy waves" bij Endless (Karels wens).
## 0.153.0 (4 december 2026): goud, diamanten en de Store (gebouwd als 0.150.0 op branch winkel-0.150)
- Nieuw: js/schatkist.js (goud en diamanten buiten de levels, localStorage `burcht-banier.schatkist`) en js/winkel.js (Store-scherm, tellers op het beginscherm, buit in het eindvenster).
- Beloning per gewonnen campagnelevel: proloog 100 goud en 2 diamanten; level N (1 t/m 9) 150 + 50N goud en 3 diamanten; level 10 1000 goud en 15 + 25 diamanten. Opnieuw winnen: een kwart van het goud, geen diamanten. Een gewonnen stand herladen betaalt niet opnieuw (`buitUit` in de bewaarde stand).
- Store: tabs Heroes (zes winkelhelden te koop voor diamanten, met bevestigtik), King, Banners, Army, Castle (Coming soon) en Treasury (pakketten voor echt geld, werkt nog niet).
- Winkelhelden zijn nog niet speelbaar in de Hall of Heroes. Beelden: `beeld: true` zetten zodra beelden/winkel/<naam>_kaart.webp er staat.
- Na te lezen: alle Engelse teksten, namen, prijzen en bedragen.
- Test: tests/winkel150.mjs (29 goed).
- Beelden van Karel (Gemini): portretten beelden/portretten/{odila,dirk,morwen,amara,lysbet,hugo}.jpg (256 px; bij Dirk en Amara de papieren rand weggesneden) en winkelkaarten beelden/winkel/<naam>_kaart.webp (384 x 514). Beeldvak op de winkelkaart 138 px hoog.

## 0.154.0: Modes > Standard met slagvelden (4 december 2026)
- Standard opent een keuzescherm: 8 slagvelden plus Random (links, met een minikaart in ruitvorm en blauwe en rode startplek) en rechts Easy/Normal/Hard, Start battle en Continue als er een potje bewaard is.
- Slagvelden in data/slagvelden.json (nieuw, zonder code uit te breiden): kaartrecept uit kaarten.json, eigen zaad, landschap uit landschappen.json. The Midlands, Pale Meadows, The Two Lakes, The Borderland, The Windswept Pass, The Coal Marsh, The Rocky Ridge, The Frozen Fields. Namen door Claude, na te lezen.
- Modus { soort: 'vrij', profiel, slagveld }. Standard heeft één bewaard spel (burcht-banier.standard, plus burcht-banier.standardModus); Start battle begint schoon, Continue hervat. Het oude vrij spel zonder slagveld blijft laden (oude opslag).
- Terug in het keuzescherm gaat naar Modes. Modes toont "Game in progress" bij een bewaard potje.
- Tests: tests/standard154.mjs (18 goed: kiezen, starten, bewaren, hervatten, elk slagveld laadt 60 s zonder fouten), menu149 aangepast (17 goed), test_stap17 22 goed, test_stap15 21 goed met de bekende wisselvallige "bewaren: reserve terug".

## 0.155.0: campagnekaarten als slagveld in Standard (4 december 2026)
- De kaarten van level 1 tot en met 10 staan nu ook in Standard (data/slagvelden.json, veld `level`). Ze gaan open zodra je dat level in de campagne hebt gewonnen; tot dan een slotje en de melding welk level je moet winnen. Random kiest alleen uit open slagvelden. Samen 18 slagvelden.
- De rode burcht is daar de gewone van Standard, niet die van het level. White Dike (geen eilanden), Mourngate en Mournkeep (geen nest op het meer) krijgen een `aanpassing`, anders kan niemand de overkant bereiken.
- Het raster scrolt; boven en onder loopt het zacht weg.
- Test standard154: 50 goed (ook: elke kaart laadt en heeft een weg tussen de burchten).

## 0.156.0: slagvelden één voor één openspelen, latere velden zwaarder (4 december 2026)
- Eigen slagvelden van Standard staan in een reeks (data/slagvelden.json `reeks`): alleen The Midlands is open; win een veld en het volgende gaat open. Op het eindscherm: "New battlefield unlocked: ...". Gewonnen velden krijgen een groen zegel (opslag burcht-banier.veldenGewonnen).
- Volgorde: Midlands, Pale Meadows, Two Lakes, Borderland, Coal Marsh, Windswept Pass, Rocky Ridge, Frozen Fields, The Ashen Wastes (nieuw), The Black Tempest (nieuw). Samen met de 10 campagnekaarten: 20 slagvelden.
- Latere velden hebben een sterker rood (veld `rood`, zelfde regels als in de campagne): Windswept 110 %, Ridge 115/110, Frozen 120/115, Ashen 135/125 en eerste aanval na 150 s, Tempest 155/140 en eerste aanval na 120 s.
- Nieuw landschap `vuur` (Ashen wastes): as, gloeiend water, oranje waas. Black Tempest gebruikt het stormlandschap van level 10 (regen en bliksem).
- Campagnekaarten houden hun weer in Standard (sneeuw, regen, mist, as komen uit het landschap van het level).
- Victory-tekst in Standard: "the enemy king" in plaats van "the red king".
- Test standard154: 57 goed.

## 0.158.0 (4 december 2026): winkelhelden Odila, Dirk en Morwen speelbaar
- Drie helden uit de Store staan in de Hall of Heroes, alleen als je ze in de Store hebt gekocht (`winkel` in economie.json, filter in main.js). Voor goud op te roepen, zoals de andere helden.
- Odila (1000 goud): eigen soldaten binnen 5 tegels genezen 0,8% per seconde (aura `helingSoldaten`); Sanctuary (120 s): iedereen van jou binnen 5 tegels 30% leven erbij.
- Dirk (1500 goud), te paard: snelste held, charge (eerste klap na 5 tegels dubbel), kan niet klimmen; ruiters binnen 5 tegels 15% sneller (`ruiterSnelheid`); Thunder Charge (75 s): stormt tot 7 tegels naar zijn doel (de sprong van de berserker, laag) en wie binnen 2 tegels staat gaat 2 s omver.
- Morwen (1750 goud): schiet maanlicht (bereik 7); vijanden binnen 4 tegels lopen 15% trager (`vijandTraag`, e.loopKeer in eenheden.js); Moonveil (120 s): 5 s lang kunnen schutters niemand van jou binnen 5 tegels raken.
- Figuren in js/heren.js (odila, morwen) en js/soldaten.js (tekenRuiterHeld: appelgrauw paard, koperrood haar, lans).
- Knop "Buy" laat Sister, Sir en Master weg. In de Store staat bij een gekochte held "Ready in your Hall of Heroes".
- Alle waarden zijn startwaarden van Claude, na te lezen.
- Test: tests/winkelhelden156.mjs (17).

## 0.159.0 (deel 1): Standard tegen een bot die zelf opbouwt (4 december 2026)
- In Standard is rood geen kant-en-klaar kasteel meer, maar een bot die net als jij begint: burcht en dorp, jouw beginvoorraad, geen muren en geen werken (kaartrecept `roodBouwt`, js/kaart.js).
- Bouwplan van de bot (js/rood.js, `bouwt`): houthakker, boomgaard, steengroeve, woning, kazerne, daarna stuk voor stuk een muurring met poort, vier hoektorens, muren en wachttorens, en meer werken en een tweede kazerne. Hij bouwt alleen wat hij kan betalen; hout of steen tekort koopt hij met goud (2 goud per stuk). Pas met een kazerne koopt hij soldaten; zijn aanvallen komen uit de kazerne.
- Lijfwacht (Karels keuze): ridders rond zijn koning, zodat hij zonder muren niet meteen valt.
- Moeilijkheid = voordeel voor de bot (data/slagvelden.json `bot`): Easy inkomen 0,75x, bouwstap elke 34 s, lijfwacht 3; Normal 1x, 24 s, 4; Hard 2x, 14 s, 6. Schattingen, af te stellen na echt spelen.
- Wat de bot bouwde wordt bewaard en teruggezet. Openingsmelding in Standard aangepast.
- Test: tests/bot157.mjs (9 goed: kaal begin, lijfwacht per moeilijkheid, werken en kazerne na 3 min, ring rond na 12 min op Normal, bewaren, Hard sneller dan Easy). standard154 57, menu149 17, test_stap17 22, test_stap15 21 (bekende wisselvallige).
- Open: aanvalsgrootte groeit nog niet mee met het rijkere Hard (doel komt uit het profiel); niet echt tegen de bot gespeeld.

## 0.159.0 (deel 2): Standard: kies je tegenstander (4 december 2026)
- In het keuzescherm van Standard staat boven de slagvelden een rij portretten: The Red Lord (altijd open) en de zeven helden uit de heldenzaal (Folkert Brandt, Mechteld Sevenwinds, Lambrecht Cooper, Rutger the Mad, Aleid of Whirlward, The Executioner, The Raven Mage). Een held gaat open als je het level wint waarin hij in de heldenzaal komt (8 of 10). Rechts staat de stijl van de gekozen tegenstander. Elke tegenstander op elke moeilijkheid.
- data/tegenstanders.json (nieuw): per tegenstander plan (bouwvolgorde: evenwicht, snel, muren, bouwer), bouwtempo, leger (soldatensoorten naar zijn campagnelevel), tempo, sterkte, eerste aanval, belegering. Sterkte en tempo vermenigvuldigen met die van het slagveld; de moeilijkheid komt erbovenop.
- De rode koning krijgt het uiterlijk, het leven en (Mechteld) de boog van die heer uit de campagne. The Executioner en The Raven Mage staan zelf als baas naast de burcht (de koning is dan de gewone rode heer).
- rood.js: vier bouwplannen (PLANNEN). Modus en bewaard Standard-spel onthouden de tegenstander; eindscherm "Victory over ...!".
- Tests: tests/tegen158.mjs (31 goed: kiezen, slot per held, elke tegenstander laadt, eigen leger, held bij de burcht, koopt soldaten van zijn soort), standard154 57, bot157 9, menu149 17.
- Stijlen en getallen door Claude, naar de campagne; af te stellen na echt spelen.
- (0.159.0, vervolg) Eigen architectuur per tegenstander (tegenstanders.json `bouwstijl`): Brandt jagerstenten en kampvuren, Lambrecht kranen, werkbanken, houtstapels, hamervlag en olietorens (moordgatentorens) op de hoeken, Rutger langhuis, kroegen, hopveld en runensteen, Aleid stallen, vlaggen en smederij, The Executioner smederij, graven en ijzeren poortgebouw, The Raven Mage magiertoren, raaftoren en graven, Mechteld tenten, vlaggen en kampvuur, The Red Lord vlaggen en smederij. Ze komen na de eerste kazerne om de drie bouwstappen.
- Elke tegenstander bouwt een heldenzaal en kiest een held (`kiestHeld`): The Red Lord Aleid, Brandt Mechteld, Mechteld Brandt, Lambrecht Aleid, Rutger The Executioner, Aleid Lambrecht, The Executioner The Raven Mage, The Raven Mage The Executioner. De held gaat mee met een aanval zodra de zaal staat ("... rides with this attack!"), daarna 4 minuten rust; sloop je de zaal, dan komt hij niet meer.
- tegen158: 47 goed (ook: bouwt in eigen stijl, held uit de heldenzaal gaat mee).
- (0.159.0, vervolg) The Red Lord is weg (Karel: die bestaat niet). Je speelt altijd tegen een held. Mechteld is altijd open; de anderen gaan open met het level waarin je tegen ze vocht: Brandt na The Fen (4), Aleid na Stillwater (5), Lambrecht na Giant's Spine (6), Rutger na White Dike (8), The Executioner en The Raven Mage na Mournkeep (10). Een oud bewaard potje tegen 'rood' valt terug op de eerste held. tegen158 43 goed.
- (0.159.0, vervolg) Modes zit nu, net als Battle, op slot tot level 3 gewonnen is (Karel); slotje op de knop en een melding. Eindscherm level 3: "Modes and Battle are now open in the main menu." Mechteld gaat open met level 2 (Modes komt toch pas na level 3). Tests aangepast: menu149 18, standard154 57, tegen158 43, bot157 9.
- (0.159.0, vervolg) Laadscherm voor Standard (en straks Endless): 10 seconden een willekeurig verhaalbeeld uit de campagne met de zandloper, in het lint tegen wie en waar je speelt, zijn stijl en de moeilijkheid. Geen knop: het gaat vanzelf weg (en niet voordat het spel geladen is); het spel staat zolang stil. ui.toonVerhaalbeeld kreeg `vanzelf`. standard154 59 goed.
- 0.159.1: laadscherm van Standard hoort bij de held (tegenstanders.json `beeld`: het verhaalbeeld van zijn level; The Executioner en The Raven Mage krijgen een eigen Gemini-beeld in beelden/tegenstanders/, tot die tijd level 10). Geen blauw lint en geen tekst meer op dit laadscherm (Karel). ui.toonVerhaalbeeld: `reserve`, `zonderLint`.
## 0.160.0 (4 december 2026): winkelhelden Amara, Lysbet en Hugo speelbaar
- Amara (2500 goud): haar leeuw (`leeuw`, kazerne metgezel, geen legerplek) loopt mee en valt haar doel aan; sneuvelt hij, dan na 60 s een nieuwe; sneuvelt zij, dan gaat hij mee. Roar (90 s): vijanden binnen 4 tegels van Amara of 2 van de leeuw 3 s vast.
- Lysbet (2000 goud): Disguise (wacht 120 s na afloop): 60 s lang ziet ze eruit als een rode ridder (tekenaar: e.vermomd) en ziet de tegenstander haar niet (verborgenVoor). Vermomd valt ze alleen aan wat jij opdraagt; binnen bereik van haar doel valt de vermomming, ze staat 3 s stil (e.stilTot) en haar eerste klap doet driedubbel (Backstab). Een gebiedsaanval ontmaskert haar ook.
- Hugo (2000 goud): zware klappen op muren en poorten (schadeBouw 30). Tunnel (180 s): naast een muur van de tegenstander (niet de hoofdburcht, hoogstens 3 tegels dik, vrije grond erachter) graaft hij 15 s; daarna kan zijn team 60 s onder de muur door (wegvinder.zetTunnel). Wie bij het sluiten nog in de tunnel zit, komt aan de overkant uit.
- SOORT: LYSBET 57, HUGO 58, AMARA 59, LEEUW 60.
- Tests: tests/winkelhelden159.mjs (20); winkelhelden156 herlaadt opnieuw als het beginscherm er toch staat.


## 0.160.2: eikenblad overal weg (4 december 2026)
- Op verzoek van Karel: het eikenblad op de blauwe banier is niet meer van deze game. Weggehaald uit: het logo aan het einde van de introfilm (nu het huidige logo zonder banier, met "Banners of the Vale" op het lint; film 37,5 s), de app-icoontjes (nu de gouden A uit het logo op donkerblauw), en de wapperende vlaggen op het beginscherm (banier, top, wimpel a, b en c).
- Uitzondering, bewust: Karel en Wessel houden het eikenblad. Het is nu hun persoonlijke banierembleem; de zes portretten (karel, karel_boos, karel_rouw, wessel, wessel_bang, wessel_blij) zijn ongewijzigd. De verhaalbeelden van level 0 en level 1 (beelden/verhaal/level00.webp en level01.webp) zijn ook niet aangepast; daar staat het blad op banieren, tabberds en schilden van Karels volk. Of dat mag blijven, besluit Karel nog.

## 0.163.0 (5 december 2026): Crowns en beloning in Standard
- Het goud van de Store heet nu Crowns, met een eigen kroonicoon (beelden/hud/res/kroon.svg) in plaats van de munt van het level-goud. In de code blijft het `goud` (schatkist.js). Teksten in Store, Treasury, Wonders, Endless en het eindscherm aangepast.
- Standard gewonnen (schatkist.beloonStandard): Easy 100, Normal 200, Hard 300 Crowns; de eerste winst op een slagveld met die moeilijkheid geeft ook 1, 2 of 3 diamanten (`standard` in de schatkist). Niet opnieuw na herladen (`buitUit`). Buit in het eindvenster.
- Startwaarden van Claude, na te lezen.
- Test: tests/winkel162.mjs (9); endless161 verwacht nu "Crowns".

## 0.164.0 (5 december 2026): uitrustingen voor je koning (Store, tab King)
- Vijf uitrustingen, elk met een eigen silhouet (helm, schouders, grote cape met embleem, gekleurde kling met gloed, deeltjes): Royal Blue (standaard); Black Iron 2000 (gehoornde helm met gloeiend vizier, stekelschouders, schedel op de cape, zwarte kling met rode rand, sintels); Gilded Guard 3000 (gevleugelde gouden helm, witte cape met gouden zon, vonken); Winter Fur 4000 Crowns (wolvenkop als kap, bont, ijsblauwe kling, sneeuw); Stormcrown 150 diamanten (zwevende kroon, gloeiende ogen, stormcape met bliksem). De tabbaard krijgt de kleur van de uitrusting met een baan in de teamkleur. Kopen met twee tikken; daarna Wear/Worn. Voorbeeld van de figuur op elke kaart (heren.maakHeer).
- schatkist: `gekozen` per soort (gekozen('koning'), kies('koning', naam)); bezit als `koning:<naam>`.
- main.js geeft de gekozen uitrusting mee aan eenheid.koning_blauw (`uitrusting`); heren.js koning() tekent KONING_UITRUSTING. Alleen de figuur in het spel verandert, portretten en verhaalbeelden niet. Geldt vanaf het volgende potje.
- Test: tests/koning164.mjs (9).

## 0.166.0 (5 december 2026): vijf legendarische uitrustingen voor de koning
- Dragonscale 250 (drakenschedelhelm, schubben, cape als drakenvleugel, vlammende kling), Wraith King 250 (kap zonder gezicht met groene ogen, half doorzichtig, gerafelde cape, opstijgende flarden), Sun Emperor 250 (zonneschijf met stralen achter het hoofd, wit en goud), Molten King 300 (zwart gesteente met gloeiende barsten, rook en sintels), Starforged 350 diamanten (sterrenhemel-cape, sterrenbeelden op het harnas, kroon van zwevende sterren).
- heren.js: nieuwe helmen (kap, draak, lava, zon, sterrenkroon), capes (vleugel, rafels, sterren, lava), versiering (schubben, barsten, sterrenbeeld), deeltjes (vuur, schim, stralen, rook, sterren), doorzichtig. Voorbeeld op de winkelkaart iets kleiner zodat kronen en horens erop passen.

## 0.176.0 (9 december 2026): rivier langs je burcht in level 10
- kaarten.json rouwburcht `rivier`: een rivier van 3 tegels breed van de zuidrand, om je burcht heen (oost en noord) naar de westrand, ongeveer 13 tegels van je burcht, dus binnen je bouwstraal (havens op de oever). In het noordwesten buigt hij iets verder weg, om de steenvindplaats heel te laten.
- Drie houten bruggen (3 tegels breed, planken met leuning, palen eronder): in het zuidoosten, ten oosten van je burcht (voor je poort) en in het noorden. Soldaten lopen erover; bouwen op een brug kan niet (kaart.brug, bouwen.js). Bij de bruggen geen bomen of rotsen.
- kaart.js stap 5a4 (r.rivier), tekenaar.js tekent de houten brug in tekenTerras. Rood krijgt geen rivier; zijn leger moet over een brug.
- Ligging, breedte en bruggen zijn schattingen van Claude, na te lezen; de balans is niet gespeeld.
- Test: tests/rivier176.mjs (8).

## 0.177.0 (9 december 2026): grotere rivier met takken, tot in de gracht van Otger
- kaarten.json rouwburcht `rivier.takken`: een hoofdstroom van 5 tegels breed van de zuidrand langs je burcht naar het noordoosten, die uitmondt in de gracht rond Otgers burcht; drie zijtakken van 3 breed: west (naar de westrand), noord (naar de noordrand) en oost (naar de oostrand).
- Acht houten bruggen: vijf over de hoofdstroom (twee bij je burcht, twee onderweg, een vlak voor de gracht) en een over elke zijtak.
- kaart.js 5a4: meerdere takken; eerst al het water, dan de bruggen. De oude vorm (een rivier zonder takken) werkt nog.
- Ligging, breedtes en bruggen zijn schattingen van Claude, na te lezen; de balans is niet gespeeld.
- Test: tests/rivier177.mjs (8), vervangt rivier176.

## 0.178.0 (9 december 2026): Hugo graaft onder de grond, soldaten gaan door het gat
- Hugo loopt na de twee tikken eerst naar het begin, gaat het gat in en graaft onder de grond naar het eind: 2 seconden per vakje (`ability.graaf` in economie.json). Een gouden pijl met een balkje boven hem laat zien waar hij zit en hoe ver hij is; achter hem een stippellijn van aarde, voor hem dunne gouden stippen. Onder de grond is hij niet te zien en niet te raken. Komt hij boven bij het eind, dan staat er "Through!" en is de tunnel 1:30 open. Een ander bevel tijdens het lopen naar het begin: dan graaft hij niet en is de ability meteen weer klaar.
- Het tunnelgat is zo groot als een tegel: omgewoelde aarde, een hoop aarde en een houten stut. Over een open tunnel loopt een stippellijn van aarde van gat tot gat.
- wegvinden.js: een tunnel is een derde laag (knoop 2N + vak). Je gaat alleen bij een gat naar beneden en komt alleen bij een gat boven; onder de grond loop je langs de tunnellijn. De vakken boven de tunnel blijven zoals ze waren: niemand loopt meer over of door een muur. eenheden.js zet `onderGrond` aan zolang de volgende knoop onder de grond ligt; een nieuw bevel onder de grond gaat via de tunnel naar het dichtstbijzijnde gat. Wie onder de grond is, vecht niet.
- Gaat de tunnel dicht, dan komt wie erin zit boven bij het dichtstbijzijnde gat.
- Na te lezen: de Engelse teksten ("Hugo goes down and digs, 2 seconds per tile. Follow the golden arrow.", "Through!", "Hugo cannot reach that spot", uitleg en tip van Hugo). Online (Battle) is de tunnel nog steeds niet gesynchroniseerd.
- sw.js: de merge-tekens (<<<<<<< en >>>>>>>) rond VERSIE stonden sinds 0.176.0 in de code; de service worker liep daardoor vast. Opgeruimd.
- Tests: tests/tunnel178.mjs (18, vervangt tunnel175), winkelhelden159 (Hugo-deel aangepast, 23).

## 0.199.0 (11 december 2026): kasteel als app-icoon
- Het icoon op het telefoonscherm is geen gouden A meer maar een gouden kasteel op een blauwe banier aan een houten stok, op nachtblauw (variant "banier", keuze Karel uit 7 ontwerpen). Op wens van Karel.
- Nieuw: tools/iconen.mjs tekent de iconen zelf (geen losse tekening nodig) en schrijft icon-180 (iPhone), icon-192, icon-512 en een aparte icon-maskable-512 (Android, kasteel kleiner zodat ronde uitsneden niets afsnijden). Andere varianten: `schild`, `avond`, `poort`, `toren`, `banier`, `zwaarden` (bijv. `node tools/iconen.mjs poort`); een eigen plaat (bijv. uit Gemini, vierkant): `node tools/iconen.mjs pad/naar.png`.
- Geen eikenblad op de vlag: dat blijft voor de banier van de hoofdpersonen.
- iPhone houdt het oude icoon vast: wie de game al op het beginscherm heeft, moet het icoon verwijderen en opnieuw toevoegen.
- Test: tests/icoon199.mjs.

## 0.208.0 (11 december 2026): Store-tab Walls, acht nieuwe muren, torens en poorten
- Nieuwe Store-tab **Walls** (na Fortifications): acht bouwwerken, eenmalig te koop met goud of diamanten, daarna in de bouwbalk onder Castle (elk level, elke modus). Zelfde kaartmaat en draaikaart als Fortifications.
- Muren: Palisade (90 leven, 2 hout, 1000 goud), Spiked Wall (260, prikt melee-aanvallers 6 terug, 2000 goud), Reinforced Wall (420, 15% minder schade, 2500 goud). Torens: Timber Tower (180, 1000 goud), Lookout Tower (340, schutters erop +2 bereik, 3000 goud), Bastion Tower (700, 25% minder schade, 30 diamanten). Poorten: Reinforced Gate (500, 2500 goud), Fortified Gatehouse (850, 30% minder schade, 35 diamanten). Prijzen, levens en kosten zijn een voorstel van Claude, na te lezen.
- Techniek: een nieuwe laag `kaart.stijl` (0 = gewoon, 1-3 = soort uit de Store) naast `kaart.object`. Het object blijft MUUR, WACHTTOREN of POORT, dus wegvinden, klimmen op de muur, instorten en de AI van rood werken ongewijzigd. data/bouwwerken.json: veld `stijl`, `beeld`, `demping`, `weerslag`, `bereik`. bouwen.js (werkBij, opslag, slopen) en strijd.js (maxLeven, raakBouw, torenBonus) kennen de stijl; plaatjes via `STIJL_ASSET` (kaart.js) en `uitvoering` in data/assets.json (kunst.js). Bouwen werkt online via het gewone bouwbevel (`werk` + vakken).
- Niet gedaan: brandbaarheid van Palisade en Timber Tower, torenbezetting per stijl (alle drie 3 soldaten, zoals de gewone Tower).
- Test: tests/muren208.mjs (22).
