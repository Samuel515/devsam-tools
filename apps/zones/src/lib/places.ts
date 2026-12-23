// Cities and countries by time zone, because the zone names themselves miss most of the places people look for.
import { isZone, zoneCity } from "@devsam/ui/lib/zones";

export type Place = { name: string; country: string; zone: string };

/** zone | country | cities, best known first | other words to find it by */
const LIST = `
Africa/Lagos|Nigeria|Lagos,Abuja,Port Harcourt,Kano,Ibadan,Benin City,Enugu,Kaduna|wat west africa
Africa/Accra|Ghana|Accra,Kumasi
Africa/Abidjan|Ivory Coast|Abidjan,Yamoussoukro|cote d'ivoire
Africa/Dakar|Senegal|Dakar
Africa/Freetown|Sierra Leone|Freetown
Africa/Monrovia|Liberia|Monrovia
Africa/Banjul|Gambia|Banjul
Africa/Bamako|Mali|Bamako
Africa/Niamey|Niger|Niamey
Africa/Lome|Togo|Lomé|lome
Africa/Porto-Novo|Benin|Cotonou,Porto-Novo
Africa/Douala|Cameroon|Douala,Yaoundé|yaounde
Africa/Kinshasa|DR Congo|Kinshasa
Africa/Luanda|Angola|Luanda
Africa/Nairobi|Kenya|Nairobi,Mombasa|eat east africa
Africa/Kampala|Uganda|Kampala
Africa/Dar_es_Salaam|Tanzania|Dar es Salaam,Arusha
Africa/Kigali|Rwanda|Kigali
Africa/Addis_Ababa|Ethiopia|Addis Ababa
Africa/Khartoum|Sudan|Khartoum
Africa/Johannesburg|South Africa|Johannesburg,Cape Town,Durban,Pretoria|sast
Africa/Harare|Zimbabwe|Harare
Africa/Lusaka|Zambia|Lusaka
Africa/Maputo|Mozambique|Maputo
Africa/Gaborone|Botswana|Gaborone
Africa/Windhoek|Namibia|Windhoek
Africa/Cairo|Egypt|Cairo,Alexandria
Africa/Casablanca|Morocco|Casablanca,Rabat,Marrakesh
Africa/Algiers|Algeria|Algiers
Africa/Tunis|Tunisia|Tunis
Africa/Tripoli|Libya|Tripoli
Indian/Mauritius|Mauritius|Port Louis
Europe/London|United Kingdom|London,Manchester,Birmingham,Edinburgh,Glasgow,Cardiff,Belfast|uk england scotland wales britain bst
Europe/Dublin|Ireland|Dublin
Europe/Lisbon|Portugal|Lisbon,Porto
Europe/Paris|France|Paris,Lyon,Marseille|cet central european
Europe/Berlin|Germany|Berlin,Munich,Frankfurt,Hamburg,Cologne
Europe/Madrid|Spain|Madrid,Barcelona,Valencia
Europe/Rome|Italy|Rome,Milan,Naples
Europe/Amsterdam|Netherlands|Amsterdam,Rotterdam,The Hague|holland
Europe/Brussels|Belgium|Brussels,Antwerp
Europe/Luxembourg|Luxembourg|Luxembourg
Europe/Zurich|Switzerland|Zurich,Geneva
Europe/Vienna|Austria|Vienna
Europe/Prague|Czechia|Prague|czech republic
Europe/Warsaw|Poland|Warsaw,Krakow
Europe/Budapest|Hungary|Budapest
Europe/Copenhagen|Denmark|Copenhagen
Europe/Stockholm|Sweden|Stockholm,Gothenburg
Europe/Oslo|Norway|Oslo
Europe/Helsinki|Finland|Helsinki|eet
Europe/Athens|Greece|Athens
Europe/Bucharest|Romania|Bucharest
Europe/Sofia|Bulgaria|Sofia
Europe/Belgrade|Serbia|Belgrade
Europe/Zagreb|Croatia|Zagreb
Europe/Kiev|Ukraine|Kyiv,Lviv|kiev
Europe/Vilnius|Lithuania|Vilnius
Europe/Riga|Latvia|Riga
Europe/Tallinn|Estonia|Tallinn
Europe/Istanbul|Turkey|Istanbul,Ankara|turkiye
Europe/Moscow|Russia|Moscow,Saint Petersburg|msk
Atlantic/Reykjavik|Iceland|Reykjavik
Asia/Dubai|United Arab Emirates|Dubai,Abu Dhabi|uae
Asia/Riyadh|Saudi Arabia|Riyadh,Jeddah,Mecca
Asia/Qatar|Qatar|Doha
Asia/Kuwait|Kuwait|Kuwait City
Asia/Bahrain|Bahrain|Manama
Asia/Muscat|Oman|Muscat
Asia/Jerusalem|Israel|Jerusalem,Tel Aviv
Asia/Beirut|Lebanon|Beirut
Asia/Amman|Jordan|Amman
Asia/Baghdad|Iraq|Baghdad
Asia/Tehran|Iran|Tehran
Asia/Kabul|Afghanistan|Kabul
Asia/Karachi|Pakistan|Karachi,Lahore,Islamabad|pkt
Asia/Calcutta|India|Mumbai,Delhi,Bengaluru,Hyderabad,Chennai,Kolkata,Pune|ist bangalore calcutta bombay new delhi
Asia/Colombo|Sri Lanka|Colombo
Asia/Katmandu|Nepal|Kathmandu
Asia/Dhaka|Bangladesh|Dhaka
Asia/Rangoon|Myanmar|Yangon|burma rangoon
Asia/Tashkent|Uzbekistan|Tashkent
Asia/Almaty|Kazakhstan|Almaty
Asia/Bangkok|Thailand|Bangkok
Asia/Saigon|Vietnam|Ho Chi Minh City,Hanoi|saigon
Asia/Jakarta|Indonesia|Jakarta
Asia/Makassar|Indonesia|Bali|denpasar
Asia/Kuala_Lumpur|Malaysia|Kuala Lumpur
Asia/Singapore|Singapore|Singapore|sgt
Asia/Manila|Philippines|Manila,Cebu
Asia/Hong_Kong|Hong Kong|Hong Kong
Asia/Shanghai|China|Beijing,Shanghai,Shenzhen,Guangzhou
Asia/Taipei|Taiwan|Taipei
Asia/Seoul|South Korea|Seoul,Busan|kst
Asia/Tokyo|Japan|Tokyo,Osaka,Kyoto|jst
Australia/Sydney|Australia|Sydney,Canberra|aest aedt
Australia/Melbourne|Australia|Melbourne
Australia/Brisbane|Australia|Brisbane
Australia/Adelaide|Australia|Adelaide
Australia/Darwin|Australia|Darwin
Australia/Perth|Australia|Perth|awst
Australia/Hobart|Australia|Hobart
Pacific/Auckland|New Zealand|Auckland,Wellington,Christchurch|nzst
Pacific/Fiji|Fiji|Suva
America/New_York|United States|New York,Washington DC,Boston,Miami,Atlanta,Philadelphia,Orlando|usa est edt eastern
America/Detroit|United States|Detroit|usa
America/Chicago|United States|Chicago,Houston,Dallas,Austin,Minneapolis,New Orleans|usa cst cdt central texas
America/Denver|United States|Denver,Salt Lake City|usa mst mdt mountain
America/Phoenix|United States|Phoenix|usa arizona
America/Los_Angeles|United States|Los Angeles,San Francisco,Seattle,San Diego,Las Vegas,Portland|usa pst pdt pacific california silicon valley
America/Anchorage|United States|Anchorage|usa alaska
Pacific/Honolulu|United States|Honolulu|usa hawaii
America/Toronto|Canada|Toronto,Ottawa,Montreal
America/Winnipeg|Canada|Winnipeg
America/Edmonton|Canada|Calgary,Edmonton
America/Vancouver|Canada|Vancouver
America/Halifax|Canada|Halifax
America/St_Johns|Canada|St. John's|newfoundland
America/Mexico_City|Mexico|Mexico City,Guadalajara
America/Cancun|Mexico|Cancún|cancun
America/Tijuana|Mexico|Tijuana
America/Jamaica|Jamaica|Kingston
America/Port_of_Spain|Trinidad and Tobago|Port of Spain
America/Barbados|Barbados|Bridgetown
America/Havana|Cuba|Havana
America/Puerto_Rico|Puerto Rico|San Juan
America/Santo_Domingo|Dominican Republic|Santo Domingo
America/Panama|Panama|Panama City
America/Costa_Rica|Costa Rica|San José|san jose
America/Bogota|Colombia|Bogotá,Medellín|bogota medellin
America/Lima|Peru|Lima
America/Caracas|Venezuela|Caracas
America/Guayaquil|Ecuador|Quito,Guayaquil
America/La_Paz|Bolivia|La Paz
America/Santiago|Chile|Santiago
America/Buenos_Aires|Argentina|Buenos Aires
America/Montevideo|Uruguay|Montevideo
America/Asuncion|Paraguay|Asunción|asuncion
America/Sao_Paulo|Brazil|São Paulo,Rio de Janeiro,Brasília|sao paulo brasilia
America/Manaus|Brazil|Manaus
UTC|no summer time|UTC|gmt universal greenwich
`;

type Entry = Place & { find: string; /** Other words for it, such as "uk". */ also: string[] };
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

let all: Entry[] | undefined;
function entries(): Entry[] {
  if (all) return all;
  all = [];
  const used = new Set<string>();
  for (const line of LIST.trim().split("\n")) {
    const [zone, country, cities, more = ""] = line.split("|") as [string, string, string, string?];
    // Very old browsers may not know a zone.
    if (!isZone(zone)) continue;
    used.add(zone);
    for (const name of cities.split(",")) all.push({ name, country, zone, also: plain(more).split(" "), find: ` ${plain(name)} ${plain(country)} ${plain(more)} ${plain(zoneCity(zone))}` });
  }
  const names = new Set(all.map((p) => plain(p.name)));
  // Every other zone the browser knows, by its own name.
  for (const zone of Intl.supportedValuesOf?.("timeZone") ?? []) {
    const name = zoneCity(zone);
    if (used.has(zone) || names.has(plain(name)) || !zone.includes("/") || zone.startsWith("Etc/")) continue;
    all.push({ name, country: zone.split("/")[0]!, zone, also: [], find: ` ${plain(name)} ${plain(zone)}` });
  }
  return all;
}

/** Places whose words start with what was typed. Names come before countries. */
export function search(text: string, most = 8): Place[] {
  const words = plain(text).split(" ").filter(Boolean);
  if (!words.length) return [];
  const q = words.join(" ");
  const score = (p: Entry) => (plain(p.name) === q || p.also.includes(q) ? 0 : plain(p.name).startsWith(q) ? 1 : plain(p.country).startsWith(q) ? 2 : 3);
  return entries()
    .filter((p) => words.every((w) => p.find.includes(` ${w}`)))
    .map((p, i) => ({ p, s: score(p), i }))
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .slice(0, most)
    .map(({ p }) => ({ name: p.name, country: p.country, zone: p.zone }));
}

/** The place for a device's zone. */
export function placeOf(zone: string): Place {
  const same = (z: string) => z === zone || new Intl.DateTimeFormat("en", { timeZone: z }).resolvedOptions().timeZone === new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions().timeZone;
  const p = entries().find((e) => e.zone === zone) ?? entries().find((e) => same(e.zone));
  return p ? { name: p.name, country: p.country, zone } : { name: zoneCity(zone), country: zone.split("/")[0]!, zone };
}
