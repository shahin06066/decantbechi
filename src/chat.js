/* ------------------------------------------------------------------ */
/*  Decantbechi — chat assistant                                        */
/*  A scripted on-page assistant: instant answers from the catalogue   */
/*  and our policies, with a one-tap handoff to a person on WhatsApp.  */
/* ------------------------------------------------------------------ */
import { products, SIZES, formatBDT, minPrice, SHIPPING, FREE_SHIPPING_THRESHOLD } from './data.js';

const WHATSAPP = '8801342245040';
const BASE = import.meta.env.BASE_URL;
const SESSION_KEY = 'db.chat';
const OPENED_KEY = 'db.chat.opened';
const STORE = { phone: '+880 1342-245040', email: 'decantbechi@gmail.com', address: 'Mirpur DOHS, Dhaka 1216' };
const SIZE_LABELS = { 5: 'Discovery', 10: 'Weekend', 15: 'Signature', 30: 'Devoted' };

const ICON = {
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5A3.5 3.5 0 0 1 7.5 3h9A3.5 3.5 0 0 1 20 6.5v7a3.5 3.5 0 0 1-3.5 3.5H10l-4.5 3.6c-.6.5-1.5 0-1.5-.8z"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5a9.4 9.4 0 0 0-8.2 14.1L2.5 21.5l5.1-1.3A9.4 9.4 0 1 0 12 2.5zm0 17.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3a7.7 7.7 0 1 1 6.9 3.8zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1l-.7.8c-.1.2-.3.2-.5.1a6.3 6.3 0 0 1-3.1-2.7c-.2-.4 0-.5.1-.7l.5-.6c.1-.2.1-.3 0-.5l-.7-1.8c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.8 4.4 3.9 1.5.6 2.1.7 2.9.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.1-.2-.1-.4-.2z"/></svg>',
};

/* ---------- text helpers ---------- */
const norm = (s) => s.toLowerCase().replace(/[°'’]/g, '').replace(/[^a-z0-9ঀ-৿]+/g, ' ').trim();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (text, keys) => new RegExp(`(^| )(${keys.map(reEsc).join('|')})( |$)`).test(text);
const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const productLink = (id) => `${BASE}product.html?p=${id}`;
const pageName = () => (location.pathname.split('/').pop() || 'home').replace('.html', '') || 'home';
const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const handoffText = (question) => `Salam! I have a question about Decantbechi.${question ? ` My question: "${question}"` : ''} (${pageName()} page)`;

/* ---------- catalogue lookup ---------- */
const ALIASES = {
  'afnan-9pm': ['9pm', '9 pm'],
  'lattafa-khamrah': ['khamrah'],
  'armaf-club-de-nuit-intense-man': ['club de nuit', 'club de nuit intense', 'cdn', 'cdnim'],
  'armaf-club-de-nuit-woman': ['club de nuit woman', 'cdnw'],
  'lattafa-asad': ['asad'],
  'lattafa-yara': ['yara'],
  'lattafa-yara-moi': ['yara', 'yara moi'],
  'rasasi-hawas': ['hawas'],
  'rasasi-shuhrah': ['shuhrah'],
  'nautica-voyage': ['voyage'],
  'davidoff-cool-water': ['cool water'],
  'calvin-klein-be': ['ck be', 'ckbe'],
  'louis-vuitton-imagination': ['imagination'],
  'carolina-herrera-212-men': ['212', '212 nyc', '212 men'],
  'dior-sauvage': ['sauvage'],
  'dior-sauvage-edp': ['sauvage edp', 'sauvage eau de parfum'],
  'tom-ford-lost-cherry': ['lost cherry'],
  'parfums-de-marly-layton': ['layton'],
  'creed-aventus': ['aventus'],
  'chanel-no-5': ['no 5', 'no5', 'number 5', 'chanel 5'],
  'diptyque-tam-dao': ['tam dao'],
  'ysl-myslf-labsolu': ['myslf', 'my self'],
  'carolina-herrera-very-good-girl': ['good girl'],
  'versace-eros-edp': ['eros'],
  'gucci-flora-gorgeous-gardenia': ['flora'],
  'jean-paul-gaultier-le-male-elixir': ['le male'],
  'armani-stronger-with-you-intensely': ['stronger with you', 'swy'],
  'hugo-boss-bottled-absolute': ['boss', 'boss bottled'],
  'azzaro-the-most-wanted': ['most wanted', 'azzaro'],
  'junaid-perfumes-sanaya': ['sanaya'],
};

function findProducts(text) {
  let best = 0;
  const hits = [];
  for (const p of products) {
    const brand = norm(p.brand);
    const names = [...new Set([p.id.replace(/-/g, ' '), norm(p.name), ...(ALIASES[p.id] || [])])].filter((a) => a.length >= 3);
    let score = 0;
    if (names.some((a) => text.includes(a))) score = 2;
    else if (brand.length > 2 && text.includes(brand)) score = 1;
    if (score) { hits.push({ p, score }); best = Math.max(best, score); }
  }
  return hits.filter((h) => h.score === best).sort((a, b) => (b.p.reviews || 0) - (a.p.reviews || 0)).slice(0, 3).map((h) => h.p);
}

const MOODS = [
  { phrase: 'something sweet', keys: ['sweet', 'meetha', 'mitha', 'gourmand', 'vanilla', 'caramel', 'toffee'], fields: ['sweet', 'vanilla', 'gourmand', 'caramel', 'toffee'] },
  { phrase: 'something fresh', keys: ['fresh', 'aquatic', 'citrus', 'clean', 'beach', 'sea', 'ocean'], fields: ['fresh', 'aquatic', 'citrus', 'marine', 'clean', 'water'] },
  { phrase: 'something warm and spicy', keys: ['warm', 'cozy', 'spicy', 'cinnamon', 'amber'], fields: ['warm', 'spicy', 'cinnamon', 'amber'] },
  { phrase: 'something bold', keys: ['bold', 'strong', 'loud', 'beast', 'powerful', 'projection'], fields: ['bold', 'strong', 'projection', 'magnetic'] },
  { phrase: 'the office', keys: ['office', 'work', 'formal', 'professional', 'daily', 'subtle'], fields: ['office', 'daily', 'work'] },
  { phrase: 'the evening', keys: ['evening', 'night', 'date', 'romantic', 'dinner', 'party', 'wedding'], fields: ['evening', 'evenings', 'date', 'romantic', 'dinner', 'party', 'wedding'] },
  { phrase: 'summer', keys: ['summer', 'hot', 'heat'], fields: ['summer'] },
  { phrase: 'winter', keys: ['winter', 'cold'], fields: ['winter', 'fall', 'autumn'] },
  { phrase: 'a gift', keys: ['gift', 'present', 'upohar', 'birthday', 'anniversary'], fields: ['gift'] },
];
const MEN = ['men', 'man', 'male', 'him', 'chele', 'boys', 'guy', 'husband', 'boyfriend', 'dad', 'father'];
const WOMEN = ['women', 'woman', 'female', 'her', 'ladies', 'girl', 'mey', 'wife', 'girlfriend', 'mom', 'mother'];

function recommend(text) {
  const moods = MOODS.filter((m) => has(text, m.keys));
  const gender = has(text, MEN) ? 'men' : has(text, WOMEN) ? 'women' : null;
  const capMatch = text.match(/(?:under|below|within|less than|max|up to)\s*(?:tk |taka )?([\d,]+)/) || text.match(/([\d,]+)\s*(?:tk |taka )?(?:er moddhe|er nichi|theke kom|or less)/);
  const cap = capMatch ? Number(capMatch[1].replace(/,/g, '')) : null;
  const blob = (p) => norm([p.category, p.accords, p.vibes.join(' '), p.when, p.who, p.seasons, p.family].join(' '));
  const fitsGender = (p) => !gender || p.gender === 'Unisex' || p.gender.toLowerCase() === gender;
  const fitsCap = (p) => !cap || minPrice(p) <= cap;
  /* a mood counts most in the category, then the accords, the occasions and lastly the seasons */
  const moodScore = (p) => moods.reduce((s, m) => {
    const cat = norm(p.category) + ' ' + norm(p.family);
    const acc = norm(p.accords) + ' ' + norm(p.vibes.join(' '));
    const rest = norm(p.who) + ' ' + norm(p.seasons);
    return s + (has(cat, m.fields) ? 15 : has(acc, m.fields) ? 8 : has(norm(p.when), m.fields) ? 6 : has(rest, m.fields) ? 2 : 0);
  }, 0);
  const score = (p) => moodScore(p) + (p.featured ? 3 : 0) + Math.min(3, (p.reviews || 0) / 150) + (gender && p.gender.toLowerCase() === gender ? 4 : 0);

  let list = products.filter((p) => fitsGender(p) && fitsCap(p)).sort((a, b) => score(b) - score(a));
  let relaxed = false;
  if (!list.length && cap) { list = products.filter(fitsGender).sort((a, b) => score(b) - score(a)); relaxed = true; }
  if (!list.length) list = [...products].sort((a, b) => score(b) - score(a));

  let intro;
  const who = gender ? (gender === 'men' ? ', for him' : ', for her') : '';
  const budget = cap ? ` under ${formatBDT(cap)}` : '';
  if (moods.length) intro = `For ${moods[0].phrase}${who}${budget}, these are the ones we reach for:`;
  else if (gender) intro = `For ${gender === 'men' ? 'him' : 'her'}, these are the most-loved:${cap ? ` (all under ${formatBDT(cap)})` : ''}`;
  else if (cap) intro = `Under ${formatBDT(cap)}, these are the ones to start with:`;
  else intro = 'Start with the ones our customers keep coming back to — or tell me the occasion, a mood (sweet, fresh, warm) or who it is for, and I will narrow it down.';
  if (relaxed) intro = `Nothing sits under ${formatBDT(cap)} for that, so here is the closest match — every fragrance starts at 5 ml, so trying one is never a big spend:`;

  const picks = list.slice(0, 3);
  const chips = ['Something fresh', 'Something sweet', 'For the office', 'For a date night', 'For men', 'For women', 'Under ৳ 1,000'].filter((c) => !moods.some((m) => c.toLowerCase().includes(m.phrase.replace('something ', '')))).slice(0, 3);
  return { html: `<p>${intro}</p>${cardsFor(picks)}`, chips: [...chips, 'Talk to a human'] };
}

/* ---------- answers ---------- */
const cardsFor = (list) => `<div class="chat__cards">${list.map((p) => `<a class="chat__card" href="${productLink(p.id)}"><img src="${p.image}" alt="" loading="lazy" decoding="async" /><span class="chat__card-body"><strong>${esc(p.brand)} ${esc(p.name)}</strong><span>${esc(p.gender)} · ${esc(p.category)}</span><em>from ${formatBDT(minPrice(p))} · ${SIZES.length} sizes</em></span><span class="chat__card-arrow">→</span></a>`).join('')}</div>`;
const waButton = (label, text) => `<a class="chat__wa" href="${waLink(text)}" target="_blank" rel="noopener">${ICON.wa}${label}</a>`;
const fromPrice = (s) => formatBDT(Math.min(...products.map((p) => p.prices[s])));

function productAnswer(list, text) {
  if (list.length > 1) return { html: `<p>A few in the collection go by that name — here they are, with every size:</p>${cardsFor(list)}`, chips: ['Sizes & prices', 'Recommend something else', 'Talk to a human'] };
  const p = list[0];
  const sizes = SIZES.map((s) => `<li><span>${s} ml</span><strong>${formatBDT(p.prices[s])}</strong></li>`).join('');
  const html = `<p><strong>${esc(p.brand)} ${esc(p.name)}</strong> — ${esc(p.tagline)}</p><p>${esc(p.when)}.</p><ul>${sizes}</ul>${cardsFor([p])}`;
  return { html, chips: ['How long does 5 ml last?', 'Delivery & payment', 'Recommend something else'] };
}

const GREETING_CHIPS = ['Sizes & prices', 'Delivery & payment', 'Recommend a scent', 'Talk to a human'];

const ANSWERS = {
  greeting: () => ({ html: '<p>Salam! I am the Decantbechi assistant. Ask me about sizes, prices or delivery — or tell me the occasion and I will suggest a scent.</p>', chips: GREETING_CHIPS }),
  thanks: () => ({ html: "<p>You're welcome. Anything else — a size, a delivery question, or a scent for tonight?</p>", chips: ['Recommend a scent', 'Sizes & prices'] }),
  human: (text, last) => ({ html: '<p>Of course — a person will pick up on WhatsApp. I will pass along what you asked.</p>' + waButton('Continue on WhatsApp', handoffText(last && last !== text ? last : '')), chips: [] }),
  track: () => ({ html: '<p>Send us your order number on WhatsApp and we will check it with the courier. A tracking number also arrives by SMS the moment an order leaves.</p>' + waButton('Track my order on WhatsApp', 'Salam! I would like to track my order. Order number: '), chips: ['Delivery times', 'Talk to a human'] }),
  payment: () => ({ html: `<p>Pay the way you prefer:</p><ul><li><span>Cash on delivery</span><strong>At the door</strong></li><li><span>bKash</span><strong>Instructions by SMS</strong></li><li><span>Nagad</span><strong>Instructions by SMS</strong></li></ul><p>An SMS confirms every order; bKash and Nagad payment instructions arrive once the order is verified.</p>`, chips: ['Delivery times', 'Sizes & prices'] }),
  delivery: () => ({ html: `<p>Orders placed before 3 pm are decanted and dispatched the same day.</p><ul><li><span>Dhaka</span><strong>1–2 days · ${formatBDT(SHIPPING.dhaka)}</strong></li><li><span>Outside Dhaka</span><strong>2–4 days · ${formatBDT(SHIPPING.outside)}</strong></li><li><span>All 64 districts</span><strong>Tracking by SMS</strong></li></ul><p>Delivery is free on orders over ${formatBDT(FREE_SHIPPING_THRESHOLD)}.</p>`, chips: ['Payment options', 'Track my order', 'Sizes & prices'] }),
  recommend: (text) => recommend(text),
  sizes: () => ({ html: `<p>Every fragrance comes in four glass atomizers, with one exact price per size. The 5 ml is the way to try a scent: about 60 sprays, a month of evenings.</p><ul>${SIZES.map((s) => `<li><span>${s} ml · ${SIZE_LABELS[s]}</span><strong>from ${fromPrice(s)}</strong></li>`).join('')}</ul>`, chips: ['Recommend a scent', 'How long does 5 ml last?', 'Delivery & payment'] }),
  authentic: () => ({ html: `<p>Every bottle is bought from an authorised distributor, and its batch code is photographed and kept on file — your label carries it. Each new batch is smelled against the one before it before it reaches the bench. If a fragrance we sell is ever proven inauthentic, we refund the full order and you keep the decant.</p><p><a href="${BASE}about.html#guarantee">Read our promises →</a></p>`, chips: ['What is a decant?', 'How long does 5 ml last?'] }),
  returns: () => ({ html: '<p>Unopened atomizers can be returned within 7 days. Opened decants cannot be returned — for hygiene — which is why we suggest beginning with 5 ml. If anything arrives leaking or broken, photograph it within 48 hours and a free replacement leaves the next day.</p>', chips: ['Talk to a human', 'Sizes & prices'] }),
  longevity: () => ({ html: `<p>A 5 ml atomizer holds roughly 60 sprays — at two sprays a wearing, a month of evenings. 10 ml is a fortnight of daily wear, 15 ml a month, 30 ml two months.</p><p>How long the scent itself lasts depends on the fragrance. Tell me which one and I will tell you.</p>`, chips: ['Recommend a scent', 'Sizes & prices'] }),
  howto: () => ({ html: `<p>Choose a fragrance, pick a size — 5 ml is a good start — add it to your bag and check out with your address. We decant the day you order and a courier delivers in 1–4 days. Pay in cash at the door, or with bKash or Nagad.</p><p><a href="${BASE}shop.html">Browse the collection →</a></p>`, chips: ['Sizes & prices', 'Delivery & payment'] }),
  decant: () => ({ html: '<p>A decant is the original fragrance, transferred by hand from the original bottle into a smaller glass atomizer. Nothing added, nothing diluted — the exact juice and batch, in the size your life needs. 5 ml to try, up to 30 ml once you are sure.</p><p><a href="' + BASE + 'about.html#process">How a decant is made →</a></p>', chips: ['Is it authentic?', 'Sizes & prices'] }),
  store: () => ({ html: `<p>We are in ${STORE.address}. WhatsApp ${STORE.phone} is fastest; email ${STORE.email} is answered within one working day.</p>` + waButton('Chat on WhatsApp', handoffText('')), chips: ['Delivery & payment', 'Sizes & prices'] }),
  fallback: (text) => ({ html: '<p>I am not sure I caught that. I can help with sizes and prices, delivery, payment and returns — or recommend a scent if you tell me the occasion. For anything else, a person is one tap away.</p>', chips: ['Sizes & prices', 'Delivery & payment', 'Recommend a scent', 'Talk to a human'] }),
};

const INTENTS = [
  ['human', ['human', 'agent', 'person', 'someone', 'real person', 'talk to', 'whatsapp', 'call', 'phone', 'operator', 'manush', 'manager', 'মানুষ', 'কল']],
  ['track', ['track', 'tracking', 'order status', 'where is my order', 'order kothay', 'my order', 'status']],
  ['payment', ['payment', 'pay', 'bkash', 'bikash', 'nagad', 'cash', 'cod', 'বিকাশ', 'নগদ', 'পেমেন্ট']],
  ['delivery', ['delivery', 'deliver', 'shipping', 'ship', 'courier', 'koto din', 'how many days', 'days', 'ডেলিভারি']],
  /* a mood, an occasion or a "for him / for her" is a recommendation even without the word */
  ['recommend', (t) => has(t, ['recommend', 'suggest', 'best', 'top', 'popular', 'kichu', 'dew', 'looking for', 'which one', 'what should', 'kon', 'কোন']) || MOODS.some((m) => has(t, m.keys)) || has(t, MEN) || has(t, WOMEN)],
  ['longevity', ['last', 'lasts', 'lasting', 'longevity', 'sprays', 'performance', 'projection', 'sillage']],
  ['sizes', ['size', 'sizes', 'ml', 'price', 'prices', 'cost', 'koto taka', 'dam', 'koto', 'how much', 'rate', 'টাকা', 'দাম']],
  ['authentic', ['authentic', 'real', 'original', 'fake', 'genuine', 'batch', 'refill', 'dilute', 'আসল', 'ফেক']],
  ['returns', ['return', 'refund', 'exchange', 'replace', 'damaged', 'broken', 'leak', 'leaking']],
  ['howto', ['how to order', 'how do i order', 'how to buy', 'order kori', 'order korte', 'place an order', 'order', 'buy', 'কিনতে', 'অর্ডার']],
  ['decant', ['what is a decant', 'decant meaning', 'decant k', 'meaning', 'what does decant', 'ডিক্যান্ট']],
  ['store', ['address', 'location', 'where are you', 'shop', 'store', 'visit', 'office', 'email', 'phone number', 'contact', 'hours', 'open', 'closed', 'ঠিকানা']],
];

function respond(raw, last) {
  const text = norm(raw);
  const found = findProducts(text);
  if (found.length) return productAnswer(found, text);
  if (text.split(' ').length <= 3 && has(text, ['hi', 'hello', 'salam', 'salaam', 'assalam', 'assalamu', 'hey', 'yo', 'good morning', 'good afternoon', 'good evening', 'সালাম', 'আসসালামু', 'হ্যালো'])) return ANSWERS.greeting();
  if (has(text, ['thanks', 'thank', 'dhonnobad', 'dhanyabad', 'ধন্যবাদ'])) return ANSWERS.thanks();
  for (const [id, test] of INTENTS) if (typeof test === 'function' ? test(text) : has(text, test)) return ANSWERS[id](text, last);
  return ANSWERS.fallback(text);
}

/* ---------- widget ---------- */
export function mountChat() {
  if (document.querySelector('.chat')) return;

  const root = document.createElement('div');
  root.className = 'chat';
  root.innerHTML = `
    <button class="chat__nudge" type="button" tabindex="-1" aria-hidden="true"><strong>Need a hand?</strong><span>Ask me about sizes, delivery — or a scent for tonight.</span></button>
    <button class="chat__launcher" type="button" aria-label="Open chat" aria-expanded="false" aria-controls="chat-panel">
      <span class="chat__badge">1</span><span class="chat__dot"></span>
      <span class="i-chat">${ICON.chat}</span><span class="i-close">${ICON.close}</span>
    </button>
    <section class="chat__panel" id="chat-panel" role="dialog" aria-label="Chat with Decantbechi" aria-live="polite">
      <header class="chat__head">
        <span class="chat__avatar" aria-hidden="true">DB</span>
        <div class="chat__title"><strong>Decantbechi Assistant</strong><span><i>Online · replies instantly</i></span></div>
        <a href="${waLink(handoffText(''))}" target="_blank" rel="noopener" aria-label="Chat with a person on WhatsApp" title="Chat with a person on WhatsApp">${ICON.wa}</a>
        <button type="button" class="chat__close" aria-label="Close chat">${ICON.close}</button>
      </header>
      <div class="chat__msgs"></div>
      <form class="chat__form" autocomplete="off"><input class="chat__field" name="message" type="text" placeholder="Write a message…" aria-label="Write a message" maxlength="400"><button class="chat__send" type="submit" aria-label="Send">${ICON.send}</button></form>
      <p class="chat__foot">Instant answers from our catalogue · A person on WhatsApp</p>
    </section>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const launcher = $('.chat__launcher');
  const nudge = $('.chat__nudge');
  const badge = $('.chat__badge');
  const panel = $('.chat__panel');
  const msgs = $('.chat__msgs');
  const form = $('.chat__form');
  const field = $('.chat__field');
  const isMobile = () => matchMedia('(max-width: 560px)').matches;

  /* transcript, kept for the length of the visit so it survives page changes */
  let transcript = [];
  try { transcript = JSON.parse(sessionStorage.getItem(SESSION_KEY) || '[]'); } catch { transcript = []; }
  let lastUser = [...transcript].reverse().find((m) => m.who === 'user')?.text || '';
  const save = () => { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(transcript)); } catch { /* private mode */ } };

  const scrollDown = () => { msgs.scrollTop = msgs.scrollHeight; };
  const time = now();

  function render(m) {
    if (m.who === 'bot') {
      msgs.insertAdjacentHTML('beforeend', `<div class="chat__msg chat__msg--bot">${m.html}<span class="chat__time">${m.time}</span></div>`);
      renderChips(m.chips);
    } else {
      msgs.insertAdjacentHTML('beforeend', `<div class="chat__msg chat__msg--user">${esc(m.text)}<span class="chat__time">${m.time}</span></div>`);
    }
  }
  function renderChips(chips) {
    root.querySelectorAll('.chat__chips').forEach((c) => c.remove());
    if (!chips || !chips.length) return;
    const el = document.createElement('div');
    el.className = 'chat__chips';
    el.innerHTML = chips.map((c) => `<button type="button" class="chat__chip">${esc(c)}</button>`).join('');
    el.addEventListener('click', (e) => { const b = e.target.closest('.chat__chip'); if (b) send(b.textContent); });
    msgs.appendChild(el);
  }

  async function botSay(answer) {
    const typing = document.createElement('div');
    typing.className = 'chat__msg chat__msg--bot chat__typing';
    typing.setAttribute('aria-label', 'Typing');
    typing.innerHTML = '<i></i><i></i><i></i>';
    msgs.appendChild(typing);
    scrollDown();
    await new Promise((r) => setTimeout(r, 500 + Math.min(500, answer.html.length / 6)));
    typing.remove();
    const m = { who: 'bot', html: answer.html, chips: answer.chips || [], time: now() };
    transcript.push(m);
    save();
    render(m);
    scrollDown();
  }

  function send(text) {
    const clean = text.trim();
    if (!clean) return;
    const m = { who: 'user', text: clean, time: now() };
    transcript.push(m);
    save();
    render(m);
    root.querySelectorAll('.chat__chips').forEach((c) => c.remove());
    scrollDown();
    const answer = respond(clean, lastUser);
    lastUser = clean;
    botSay(answer);
  }

  function showNudge() {
    nudge.classList.add('is-on');
    nudge.removeAttribute('aria-hidden');
    nudge.tabIndex = 0;
    badge.classList.add('is-on');
  }
  function hideNudge() {
    nudge.classList.remove('is-on');
    nudge.setAttribute('aria-hidden', 'true');
    nudge.tabIndex = -1;
    badge.classList.remove('is-on');
  }

  function open() {
    root.classList.add('is-open');
    launcher.setAttribute('aria-expanded', 'true');
    hideNudge();
    try { localStorage.setItem(OPENED_KEY, '1'); } catch { /* private mode */ }
    if (isMobile()) document.documentElement.classList.add('chat-lock');
    if (!transcript.length) botSay(ANSWERS.greeting());
    setTimeout(() => { scrollDown(); field.focus({ preventScroll: true }); }, 380);
  }
  function close() {
    root.classList.remove('is-open');
    launcher.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('chat-lock');
  }

  launcher.addEventListener('click', () => (root.classList.contains('is-open') ? close() : open()));
  $('.chat__close').addEventListener('click', () => { close(); launcher.focus({ preventScroll: true }); });
  nudge.addEventListener('click', open);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('is-open')) close(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); send(field.value); field.value = ''; });

  transcript.forEach(render);
  if (transcript.length) requestAnimationFrame(scrollDown);

  /* one gentle invitation per visit, only if the chat has never been opened */
  let openedBefore = false;
  try { openedBefore = !!localStorage.getItem(OPENED_KEY); } catch { /* private mode */ }
  if (!transcript.length && !openedBefore && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setTimeout(() => {
      if (root.classList.contains('is-open')) return;
      showNudge();
      setTimeout(() => { if (!root.classList.contains('is-open')) hideNudge(); }, 9000);
    }, 4500);
  }

  /* keep clear of the product page's mobile add-to-cart bar */
  const sticky = document.querySelector('[data-sticky]');
  if (sticky) {
    const sync = () => root.classList.toggle('is-lifted', sticky.classList.contains('is-on'));
    new MutationObserver(sync).observe(sticky, { attributes: true, attributeFilter: ['class'] });
    sync();
  }
}
