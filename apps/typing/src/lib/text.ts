// Words and sentences to type, written for this tool.
export const WORDS = `the of and to in is you that it he was for on are with as his they be at one have this from or had by not but some what there we can out other were all your when up use word how said an each she which do their time if will way about many then them would write like so these her long make thing see him two has look more day could go come did my sound no most number who over know water than call first people may down side been now find any new work part take get place made live where after back little only round man year came show every good me give our under name very through just form much great think say help low line before turn cause same mean differ move right boy old too does tell sentence set three want air well also play small end put home read hand large spell add even land here must big high such follow act why ask men change went light kind off need house picture try us again animal point mother world near build self earth father head stand own page should country found answer school grow study still learn plant cover food sun four thought let keep eye never last door between city tree cross since hard start might story saw far sea draw left late run while press close night real life few stop open seem together next white children begin got walk example ease paper often always music those both mark book letter until mile river car feet care second group carry took rain eat room friend began idea fish mountain north once base hear horse cut sure watch colour face wood main enough plain girl usual young ready above ever red list though feel talk bird soon body dog family direct leave song measure state product black short class wind question happen complete ship area half rock order fire south problem piece told knew pass farm top whole king size heard best hour better true during hundred remember step early hold west ground interest reach fast five sing listen six table travel less morning ten simple several toward war lay against pattern slow centre love person money serve appear road map science rule govern pull cold notice voice fall power town fine certain fly unit lead cry dark machine note wait plan figure star box noun field rest correct able pound done beauty drive stood contain front teach week final gave green quick develop sleep warm free minute strong special mind behind clear tail produce fact street inch lot nothing course stay wheel full force blue object decide surface deep moon island foot yet busy test record boat common gold possible plane age dry wonder laugh thousand ago ran check game shape yes hot miss brought heat snow bed bring sit perhaps fill east weight language among`.split(" ");

export const SENTENCES = [
  "The market opens before sunrise, and by seven the best tomatoes are already gone. If you arrive late, you pay more for less.",
  "She kept a small notebook in her bag and wrote down one good thing every evening. After a year, she had hundreds of reasons to smile.",
  "Rain drummed on the roof all night. In the morning the street was a river, and children sailed paper boats past the bakery.",
  "A good tool does one job well. It doesn't ask for your attention, and you only notice it on the day it's missing.",
  "My grandfather repaired radios for forty years. He said that most of them weren't broken; they only needed someone to clean the dust out.",
  "The bus was full, so we walked. It took an hour, but we talked the whole way and nobody looked at a phone.",
  "Learning to type is like learning to swim. At first you think about every move, and then one day you simply stop thinking about it.",
  "He planted three mango trees behind the house. Two of them died in the dry season, and the third now gives more fruit than we can eat.",
  "Before you send a long message, read it aloud. Your ears will catch the mistakes that your eyes have learned to skip.",
  "The library closes at nine, but the quiet corner near the window fills up by six. Bring a jumper, because the fan never stops.",
  "Nobody remembers who scored in that match. We remember the power cut, the candles, and the neighbour who shouted the score over the wall.",
  "If a recipe says ten minutes, plan for twenty. If a friend says they're on the way, start cooking.",
  "The first train leaves at 5:40 and the second at 6:15. Miss both, and you'll be standing in the aisle until the last stop.",
  "Write the date on every page of your notes. It costs two seconds now and saves you an hour before the exam.",
  "Our teacher never raised her voice. When the class was noisy she spoke more softly, and one by one we stopped to listen.",
  "Old maps are full of honest mistakes. Some rivers run uphill, and whole islands turn out to be a cloud on the horizon.",
  "She fixed the bicycle with a spoon, some string and a lot of patience. It carried her to school for another two years.",
  "Small shops know your name, your bread and your bad days. That is worth more than a discount.",
  "Take the stairs when you can and the lift when you must. Either way, hold the door for the person behind you.",
  "The sea was flat and silver that morning. We rowed for an hour before anyone said a word, and then we all laughed at once.",
];

/** A fair pick below `n`. */
function pick(n: number): number {
  const box = new Uint32Array(1);
  const limit = 2 ** 32 - (2 ** 32 % n);
  do crypto.getRandomValues(box);
  while (box[0]! >= limit);
  return box[0]! % n;
}

export type Source = "words" | "sentences";
/** At least `least` more words. Nothing comes up twice in a row. */
export function more(source: Source, least: number, after: string[] = []): string[] {
  const out: string[] = [];
  if (source === "words") {
    while (out.length < least) {
      const w = WORDS[pick(WORDS.length)]!;
      if (w !== (out.at(-1) ?? after.at(-1))) out.push(w);
    }
    return out;
  }
  const left: string[] = [];
  while (out.length < least) {
    if (!left.length) left.push(...SENTENCES);
    out.push(...left.splice(pick(left.length), 1)[0]!.split(" "));
  }
  return out;
}
