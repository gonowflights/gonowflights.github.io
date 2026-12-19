// City code -> [name, ISO country]. Hand-written; unknown codes are reported by build-feed.mjs.
const list = `
AAR Aarhus DK|ABV Abuja NG|ACC Accra GH|ACE Lanzarote ES|ADD Addis Ababa ET|AER Sochi RU|AGA Agadir MA|AGP Malaga ES
AKL Auckland NZ|ALA Almaty KZ|ALC Alicante ES|ALG Algiers DZ|AMS Amsterdam NL|ANK Ankara TR|ATH Athens GR|ATQ Amritsar IN
AUH Abu Dhabi AE|AYT Antalya TR|BAK Baku AZ|BCN Barcelona ES|BEG Belgrade RS|BER Berlin DE|BFS Belfast GB|BHX Birmingham GB|BRS Bristol GB|BHK Bukhara UZ
BIO Bilbao ES|BJL Banjul GM|BJS Beijing CN|BKK Bangkok TH|BLL Billund DK|BLQ Bologna IT|BNE Brisbane AU|BOD Bordeaux FR
BOM Mumbai IN|BRI Bari IT|BRU Brussels BE|BSZ Bishkek KG|BTS Bratislava SK|BUD Budapest HU|BUH Bucharest RO|BUS Batumi GE
BZG Bydgoszcz PL|CAG Cagliari IT|CAI Cairo EG|CEK Chelyabinsk RU|CFU Corfu GR|CGN Cologne DE|CIT Shymkent KZ|CMB Colombo LK
CMN Casablanca MA|COK Kochi IN|CPH Copenhagen DK|CPT Cape Town ZA|CRA Craiova RO|CTA Catania IT|CUN Cancun MX|DAC Dhaka BD
DBV Dubrovnik HR|DEB Debrecen HU|DEL Delhi IN|DLM Dalaman TR|DOM Dominica DM|DPS Bali ID|DUB Dublin IE|DUS Dusseldorf DE
DXB Dubai AE|DYU Dushanbe TJ|EAP Basel CH|EBB Entebbe UG|EBL Erbil IQ|EDI Edinburgh GB|EFL Kefalonia GR|EIN Eindhoven NL
ESU Essaouira MA|EVN Yerevan AM|FAE Faroe Islands FO|FAO Faro PT|FLR Florence IT|FMM Memmingen DE|FMO Munster DE|FNC Madeira PT
FRA Frankfurt DE|FUE Fuerteventura ES|GDN Gdansk PL|GIB Gibraltar GI|GLA Glasgow GB|GOA Genoa IT|GOT Gothenburg SE|GRO Girona ES
GVA Geneva CH|HAM Hamburg DE|HEL Helsinki FI|HKG Hong Kong HK|HKT Phuket TH|HRG Hurghada EG|IBZ Ibiza ES|INN Innsbruck AT
INV Inverness GB|ISB Islamabad PK|IST Istanbul TR|ISU Sulaymaniyah IQ|IZM Izmir TR|JED Jeddah SA|JER Jersey JE|JKT Jakarta ID
JNB Johannesburg ZA|JTR Santorini GR|KBL Kabul AF|KHI Karachi PK|KRK Krakow PL|KRR Krasnodar RU|KSC Kosice SK|KTM Kathmandu NP
KTT Kittila FI|KTW Katowice PL|KUN Kaunas LT|KUT Kutaisi GE|KZN Kazan RU|LAX Los Angeles US|LCA Larnaca CY|LCJ Lodz PL
LED St Petersburg RU|LHE Lahore PK|LIS Lisbon PT|LJU Ljubljana SI|LON London GB|LOS Lagos NG|LPA Gran Canaria ES|LPL Liverpool GB
LUX Luxembourg LU|LYS Lyon FR|MAA Chennai IN|MAD Madrid ES|MAN Manchester GB|MBA Mombasa KE|MCX Makhachkala RU|MED Medina SA
MIA Miami US|MIL Milan IT|MLA Malta MT|MNL Manila PH|MOW Moscow RU|MPL Montpellier FR|MRS Marseille FR|MRV Mineralnye Vody RU
MSQ Minsk BY|MUC Munich DE|NAP Naples IT|NBE Enfidha TN|NBO Nairobi KE|NCE Nice FR|NCL Newcastle GB|NHA Nha Trang VN
NQZ Astana KZ|NUE Nuremberg DE|NYC New York US|OLB Olbia IT|OPO Porto PT|ORK Cork IE|ORL Orlando US|OSL Oslo NO
OSS Osh KG|OVB Novosibirsk RU|OVD Asturias ES|PAR Paris FR|PDV Plovdiv BG|PEE Perm RU|PFO Paphos CY|PLQ Palanga LT
PMF Parma IT|PMI Majorca ES|PMO Palermo IT|POZ Poznan PL|PRG Prague CZ|PSA Pisa IT|RAK Marrakech MA|RBA Rabat MA
REK Reykjavik IS|REU Reus ES|RHO Rhodes GR|RIX Riga LV|RMO Chisinau MD|RMU Murcia ES|ROM Rome IT|RVN Rovaniemi FI
RZE Rzeszow PL|SCQ Santiago de Compostela ES|SCV Suceava RO|SDR Santander ES|SFO San Francisco US|SHJ Sharjah AE|SIN Singapore SG|SJJ Sarajevo BA
SKD Samarkand UZ|SKG Thessaloniki GR|SKP Skopje MK|SKT Sialkot PK|SNN Shannon IE|SOF Sofia BG|SPC La Palma ES|SPU Split HR
SSH Sharm El Sheikh EG|STO Stockholm SE|STR Stuttgart DE|SUF Lamezia Terme IT|SVG Stavanger NO|SVQ Seville ES|SVX Yekaterinburg RU|SYD Sydney AU
SYY Stornoway GB|SZG Salzburg AT|TAS Tashkent UZ|TBS Tbilisi GE|TCI Tenerife ES|TGD Podgorica ME|TIA Tirana AL|TLL Tallinn EE
TLN Toulon FR|TLS Toulouse FR|TNG Tangier MA|TOS Tromso NO|TRN Turin IT|TYO Tokyo JP|UFA Ufa RU|VAR Varna BG
VCE Venice IT|VIE Vienna AT|VLC Valencia ES|VNO Vilnius LT|VRN Verona IT|WAW Warsaw PL|WRO Wroclaw PL|YTO Toronto CA
ZAG Zagreb HR|ZRH Zurich CH|ZTH Zante GR`;

export const PLACES = Object.fromEntries(
  list.split(/[|\n]/).filter(Boolean).map((row) => {
    const p = row.trim().split(' ');
    return [p[0], [p.slice(1, -1).join(' '), p.at(-1)]];
  })
);

export const AIRLINES = {
  FR: 'Ryanair', RK: 'Ryanair', U2: 'easyJet', EC: 'easyJet', DS: 'easyJet', W4: 'Wizz Air', W6: 'Wizz Air', W9: 'Wizz Air',
  BA: 'British Airways', AA: 'American Airlines', AF: 'Air France', KL: 'KLM', LH: 'Lufthansa', LX: 'Swiss', QR: 'Qatar Airways',
  TK: 'Turkish Airlines', PC: 'Pegasus', EI: 'Aer Lingus', LS: 'Jet2', DY: 'Norwegian', D8: 'Norwegian', VY: 'Vueling', SK: 'SAS',
  AY: 'Finnair', TP: 'TAP', LO: 'LOT', ET: 'Ethiopian', KQ: 'Kenya Airways', CA: 'Air China', MU: 'China Eastern',
  CZ: 'China Southern', HU: 'Hainan Airlines', FI: 'Icelandair', G9: 'Air Arabia', GF: 'Gulf Air', AT: 'Royal Air Maroc', BY: 'TUI', XQ: 'SunExpress', VF: 'AJet', RR: 'Ryanair',
};

// Left out of the feed: the UK government advises against travel there.
export const SKIP_COUNTRIES = new Set(['RU', 'BY', 'AF']);

const REGIONS = {
  Americas: 'US CA MX DM',
  Asia: 'TH CN HK JP ID SG IN PK BD LK NP PH VN KZ UZ KG TJ AZ GE AM',
  'Middle East': 'AE SA IQ',
  Africa: 'NG GH ET GM EG ZA KE UG MA DZ TN',
  Oceania: 'AU NZ',
};
export const region = (cc) =>
  Object.keys(REGIONS).find((r) => REGIONS[r].split(' ').includes(cc)) ?? 'Europe';
