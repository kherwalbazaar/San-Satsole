const WORD_OVERRIDES = {
  nayak: 'ନାୟକ',
  mahanta: 'ମହନ୍ତ',
  samal: 'ସାମଲ',
  behera: 'ବେହେରା',
  das: 'ଦାସ',
  jena: 'ଜେନା',
  patra: 'ପାତ୍ର',
  pradhan: 'ପ୍ରଧାନ',
  murmu: 'ମୁର୍ମୁ',
  soren: 'ସୋରେନ',
  tudu: 'ଟୁଡୁ',
  hansda: 'ହାନ୍ସଦା',
  kisku: 'କିସ୍କୁ',
  marndi: 'ମାରାଣ୍ଡି',
  hembram: 'ହେମ୍ବ୍ରମ',
  baske: 'ବାସ୍କେ',
  majhi: 'ମାଝୀ',
  sahoo: 'ସାହୁ',
  sahu: 'ସାହୁ',
  barik: 'ବାରିକ',
  rout: 'ରାଉତ',
  giri: 'ଗିରି',
  mallick: 'ମଲ୍ଲିକ',
  singh: 'ସିଂହ',
  mohan: 'ମୋହନ',
  sushila: 'ସୁଶୀଳା',
  rahul: 'ରାହୁଲ',
  priya: 'ପ୍ରିୟା',
  amar: 'ଅମର',
  santosh: 'ସନ୍ତୋଷ',
  rina: 'ରିନା',
  amit: 'ଅମିତ',
  sita: 'ସୀତା',
  prafulla: 'ପ୍ରଫୁଲ୍ଲ',
  laxmi: 'ଲକ୍ଷ୍ମୀ',
  bikash: 'ବିକାଶ',
  aloka: 'ଅଲୋକା',
  tara: 'ତାରା',
  gopal: 'ଗୋପାଳ',
  anita: 'ଅନିତା',
  sunita: 'ସୁନୀତା',
  mina: 'ମୀନା',
  purnima: 'ପୂର୍ଣ୍ଣିମା',
  suman: 'ସୁମନ',
  rupa: 'ରୂପା',
  tinku: 'ଟିଙ୍କୁ',
  raju: 'ରାଜୁ',
  maya: 'ମାୟା',
  saraswati: 'ସରସ୍ୱତୀ',
  dwarika: 'ଦ୍ୱାରିକା',
  sumit: 'ସୁମିତ',
  smita: 'ସ୍ମିତା',
  kishore: 'କିଶୋର',
  sukanti: 'ସୁକାନ୍ତି',
  jaga: 'ଜଗା',
  ranu: 'ରାଣୁ',
  babuli: 'ବାବୁଲି',
  rekha: 'ରେଖା',
  manoj: 'ମନୋଜ',
  kajal: 'କାଜଲ',
  sitaram: 'ସୀତାରାମ',
  ramesh: 'ରମେଶ',
  prakash: 'ପ୍ରକାଶ',
  kumar: 'କୁମାର',
  kumari: 'କୁମାରୀ',
  devi: 'ଦେବୀ',
  rani: 'ରାଣୀ',
  balakram: 'ବାଳକରାମ',
}

const INDEPENDENT_VOWELS = [
  ['aa', 'ଆ'],
  ['ee', 'ଈ'],
  ['ii', 'ଈ'],
  ['oo', 'ଉ'],
  ['uu', 'ଊ'],
  ['ai', 'ଐ'],
  ['au', 'ଔ'],
  ['ou', 'ଔ'],
  ['a', 'ଅ'],
  ['i', 'ଇ'],
  ['u', 'ଉ'],
  ['e', 'ଏ'],
  ['o', 'ଓ'],
]

const MATRAS = [
  ['aa', 'ା'],
  ['ee', 'ୀ'],
  ['ii', 'ୀ'],
  ['oo', 'ୁ'],
  ['uu', 'ୂ'],
  ['ai', 'ୈ'],
  ['au', 'ୌ'],
  ['ou', 'ୌ'],
  ['a', ''],
  ['i', 'ି'],
  ['u', 'ୁ'],
  ['e', 'େ'],
  ['o', 'ୋ'],
]

const CONSONANTS = [
  ['ksh', 'କ୍ଷ'],
  ['chh', 'ଛ'],
  ['kh', 'ଖ'],
  ['gh', 'ଘ'],
  ['ng', 'ଙ୍ଗ'],
  ['ch', 'ଚ'],
  ['jh', 'ଝ'],
  ['th', 'ଥ'],
  ['dh', 'ଧ'],
  ['ph', 'ଫ'],
  ['bh', 'ଭ'],
  ['sh', 'ଶ'],
  ['k', 'କ'],
  ['g', 'ଗ'],
  ['c', 'କ'],
  ['j', 'ଜ'],
  ['t', 'ତ'],
  ['d', 'ଦ'],
  ['n', 'ନ'],
  ['p', 'ପ'],
  ['f', 'ଫ'],
  ['b', 'ବ'],
  ['m', 'ମ'],
  ['y', 'ୟ'],
  ['r', 'ର'],
  ['l', 'ଲ'],
  ['v', 'ଭ'],
  ['w', 'ୱ'],
  ['s', 'ସ'],
  ['h', 'ହ'],
  ['z', 'ଜ'],
]

function transliterateWord(word) {
  const clean = word.trim()
  if (!clean) return ''
  // Already contains Odia script
  if (/[\u0B00-\u0B7F]/.test(clean)) return clean

  const lower = clean.toLowerCase()
  if (WORD_OVERRIDES[lower]) return WORD_OVERRIDES[lower]

  let out = ''
  let i = 0
  while (i < lower.length) {
    const ch = lower[i]
    if (!/[a-z]/.test(ch)) {
      out += clean[i]
      i++
      continue
    }

    const consMatch = CONSONANTS.find(([pat]) => lower.startsWith(pat, i))
    if (consMatch) {
      out += consMatch[1]
      i += consMatch[0].length
      const matraMatch = MATRAS.find(([pat]) => lower.startsWith(pat, i))
      if (matraMatch) {
        if (matraMatch[0] === 'a' && i + 1 === lower.length) {
          out += 'ା'
        } else {
          out += matraMatch[1]
        }
        i += matraMatch[0].length
      }
      continue
    }

    const vowelMatch = INDEPENDENT_VOWELS.find(([pat]) => lower.startsWith(pat, i))
    if (vowelMatch) {
      out += vowelMatch[1]
      i += vowelMatch[0].length
      continue
    }

    i++
  }
  return out || clean
}

export function toOdiaName(name) {
  const text = String(name || '').trim()
  if (!text || text === '—') return ''
  return text
    .split(/\s+/)
    .map(transliterateWord)
    .filter(Boolean)
    .join(' ')
}
