# Bela

Hrvatska kartaška igra bela za mobitel i računalo: https://tocki96.github.io/bela/

Igra se u četvero, u troje, u dvoje i otvorena, protiv računala ili s prijateljima. Radi i bez interneta. Natpisi mogu biti na hrvatskom ili engleskom.

## Instalacija
- **Android:** otvori stranicu, stisni **Instaliraj** i skini `Bela.apk`. Aplikacija poslije sama pita za novu verziju.
- **iPhone:** otvori stranicu u Safariju, pa Dijeli → **Dodaj na početni zaslon**. Ažurira se sama.
- **iPhone, prava aplikacija:** `Bela.ipa` nije potpisana, pa se stavlja s računala programom kao što je Sideloadly.

## Što je gdje
| Datoteka | Što radi |
|---|---|
| `engine.js` | pravila i računalni igrači za igru u četvero |
| `solo.js` | isto za igru u troje, u dvoje i otvorenu |
| `game.js`, `index.html` | stol, prozori i tijek igre |
| `uci.js` | lekcije i savjeti za početnike |
| `tekst.js` | pravila i česta pitanja na hrvatskom i engleskom; kratki natpisi su u kodu kao `L("hrvatski", "engleski")` |
| `net.js` | igra s prijateljima: mjesta za stolom, poruke, zajedničko miješanje i zaključana kopija partije |
| `inet.js` | veza preko interneta: šifrirane poruke preko javnih MQTT posrednika, bez vlastitog poslužitelja |
| `cards.js`, `cards/` | slike karata, porijeklo i licence su u `cards/IZVOR.txt` |
| `sw.js` | rad bez interneta |
| `android/` | aplikacija za Android i Bluetooth, slaže se s `android/izradi.sh` |
| `ios/` | aplikacija za iPhone: `ios/bez-maca.sh` u postojeću `Bela.ipa` stavi novu igru, a kad se promijeni sam iPhone dio, slaže je `.github/workflows/iphone.yml` na GitHubovom Macu |
| `botovi/` | botovi koji igraju sami i traže sumnjive poteze |
| `test.js`, `test-solo.js`, `test-mec.js`, `test-mreza.js` | provjera pravila, računalnih igrača i mjesta za stolom na više mobitela |

## Nova verzija
1. Povećaj broj verzije na svim mjestima koja nabroji `node test.js` i `versionCode` u `android/AndroidManifest.xml`.
2. Složi APK (`android/izradi.sh`) i `Bela.ipa` (`ios/bez-maca.sh`). Ključ za potpis nije u repozitoriju. Bez istog ključa nova verzija ne može preko stare.
3. Pošalji na granu `claude/...`: GitHub isproba Android u emulatoru (kad se promijeni `android/`); kad se promijeni iPhone dio u `ios/`, na Macu složi novu `Bela.ipa` i isproba je u simulatoru.
4. Spoji u `main`, odakle se objavljuje stranica.
5. Osvježi staru adresu: `./stara-adresa.sh ../za-ducan/bela`, pa spremi i repozitorij `za-ducan`.

Aplikacija iz novog APK-a uzme samo igru. Ako igra treba i novi dio pisan u Javi, povećaj `LEVEL` u `MainActivity.java` i `n` u `verzija.json`, pa će tražiti instalaciju cijelog APK-a.

## Botovi
`botovi/` pušta računalne igrače da igraju sami, a sudac svaki njihov potez usporedi s ostalima na mnogo zamišljenih podjela i provjeri drži li se dogovora (vučenje aduta, mus, niz do asa, bacanje na presječen štih). Igru ne mijenja.

1. Na GitHubu: **Actions → Bela, botovi → Run workflow**. Bira se trajanje i vrsta igre.
2. Kad završi, izvještaj je na stranici tog pokretanja, a isti tekst je i u zapisu posla „izvještaj” (`gh api repos/tocki96/bela/actions/jobs/<id>/logs`).
3. Svaki prijavljeni potez je prijedlog, a ne greška: vlasnik odluči što se mijenja.

Na računalu: `node botovi/igraj.js 5` (minuta), pa `node botovi/izvjestaj.js`. Samog suca provjerava `node botovi/proba.js`.

## Stara adresa
Do verzije 2.8 igra je bila na `tocki96.github.io/za-ducan/bela/`, u repozitoriju [za-ducan](https://github.com/tocki96/za-ducan), gdje je i povijest izmjena do tada. Ondje ostaje kopija jer aplikacije do 2.8 samo s te adrese smiju uzeti novu verziju.
