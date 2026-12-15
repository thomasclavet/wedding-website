// The photo of the two of you. Save it at this path when you have it; until the file exists,
// the Polaroid stays undeveloped: a frame around a flat dark-gray square.
const TOGETHER_PHOTO = 'assets/together.jpg';

// Every piece of text on the page. Replace each [placeholder].
// Keep the quotes around each text; if a text contains a straight apostrophe, use double quotes: "J'ai hâte".
const CONFIG = {
  lang: 'fr',
  pageTitle: 'Clara & Thomas',
  description: 'Notre mariage, novembre 2027',
  names: ['Clara', 'Thomas'],
  ampersand: '&',
  photos: [
    { alt: 'Photo Polaroid de Clara', caption: '' },
    { alt: 'Photo Polaroid de Thomas', caption: '' },
  ],
  together: {
    alt: 'Photo Polaroid de Clara et Thomas ensemble',
    caption: '',                                     // written under the photo; empty = the photo alone
  },
  scrollCue: 'défilez',
  detailsHeading: 'Les informations',
  // Each line is a text, or { text: '...', href: 'https://...' } for a link.
  // { day: '...' } is a subtitle above that day's entries.
  // An entry with only a button (no lines) closes the card: the button alone, centred, in balloon letters.
  details: [
    { label: 'Date', lines: ['5 & 6 Novembre 2027'] },
    { day: 'Vendredi 5 novembre' },
    { label: 'Mairie', lines: ['Mairie du 20e', 'Place Gambetta, 75020 Paris'] },
    { label: 'Ensuite', lines: ['La Cordonnerie Café Bar', '2 rue du Cambodge, 75020 Paris'] },
    { day: 'Samedi 6 novembre' },
    { label: 'Accueil', lines: ['Dès 14h', 'Le Moulin de Brétigny, 78830 Bonnelles'] },
    { label: 'Cérémonie', lines: ['17h30', 'Le Barn'] },
    { label: 'Hébergement', lines: ['Le Barn, Le Moulin de Brétigny, 78830 Bonnelles'] },
    { label: 'Réponse', button: { text: 'Répondre', href: 'repondre.html' } },
  ],
  closing: {
    line: 'Nous avons hâte de célébrer ce jour avec vous.',
    initials: 'C & T',
  },
  // The reply card. Answers go to your Google Sheet (see "Reply card" in README.md).
  rsvp: {
    endpoint: 'https://script.google.com/macros/s/AKfycbyTl7djoKKzghycweCmzfJf2FWBUZURZT5AoH3K4wrT4BCob9_J8BNwd98iGCrqKh113w/exec',                                    // your Apps Script web app URL (see README); until it is set, replies are NOT saved anywhere
    heading: 'Répondre',
    fields: {
      name: 'Nom',
      attending: 'Serez-vous des nôtres ?',
      yes: 'Avec joie',
      no: 'À regret',
      guests: 'Nombre de personnes',
      kids: 'Avec un/des mioche(s)',
      diet: 'Régime, allergies',
      song: 'Une chanson',
      note: 'Un mot pour nous',
    },
    // The grey hints inside each field, gone as soon as the guest types.
    hints: {
      name: 'Prénom et nom',
      diet: 'Rien de particulier ?',
      song: 'Titre, artiste',
      note: 'Si le cœur vous en dit',
    },
    send: 'Envoyer',
    thanksPhoto: 'assets/merci.jpg',                // the photo on the merci Polaroid
    thanksCaption: '',                               // written under the merci photo; empty = the photo alone
    thanksAlt: 'Photo Polaroid de Clara et Thomas',
    thanks: 'Merci, nous avons bien reçu votre réponse.',
    error: "L'envoi n'a pas abouti. Vérifiez votre connexion et réessayez.",
    back: "Retour à l'invitation",
  },
  // The seating plan, on its own page (plan-de-table.html), linked from the details.
  // Set show to false to hide it until the plan is ready.
  seating: {
    show: false,                                     // built but hidden: set to true to publish the plan
    heading: 'Le plan de table',
    note: 'Une seule grande table, pour tout le monde.',
    find: 'Trouver ma place',
    found: 'Votre place : entre {left} et {right}, en face de {front}.',
    foundAtEnd: 'Votre place : à côté de {left}, en face de {front}.',
    notFound: 'Nous ne trouvons pas ce nom. Essayez votre prénom.',
    soon: 'Le plan de table arrive bientôt.',
    // Placeholder names. Each list is one side of the table, read from the same end. Your own names (CONFIG.names) are written by hand.
    sides: [
      ['Camille R.', 'Hugo M.', 'Léa B.', 'Antoine D.', 'Inès P.', 'Julien F.', 'Sarah L.', 'Mathieu G.', 'Chloé V.', 'Clara',
        'Thomas', 'Nicolas T.', 'Emma C.', 'Lucas H.', 'Manon J.', 'Paul S.', 'Alice N.', 'Maxime K.', 'Juliette E.', 'Louis A.'],
      ['Clémence R.', 'Arthur M.', 'Zoé B.', 'Victor D.', 'Margaux P.', 'Théo F.', 'Lucie L.', 'Romain G.', 'Pauline V.', 'Élise D.',
        'Hélène M.', 'Bastien T.', 'Jeanne C.', 'Simon H.', 'Laura J.', 'Adrien S.', 'Mathilde N.', 'Benoît K.', 'Charlotte E.', 'Quentin A.'],
    ],
  },
};

/* -------------------------------------------------------------------------- */

(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // Phones in portrait (and small, squarish windows) get the stacked layout; everything wider, phones in
  // landscape included, gets the side-by-side one. Keep in sync with the media queries in styles.css.
  const MOBILE = '(max-aspect-ratio: 4/5), (max-width: 767px) and (max-aspect-ratio: 5/4)';

  // Story timing, in timeline seconds (the whole timeline is spread over the pinned scroll).
  const LANDED = 6.85;         // the couple Polaroid has settled in front
  const STEP = 0.8;            // between two detail rows
  const LIBRARY_WAIT = 2000;   // ms to wait for the animation library before showing the page without motion

  let storyProgress = 0;
  let storyStops = () => [];                                       // the important moments, in story time (set by buildStory)

  // The faces the page uses (fonts.ready alone doesn't wait for fonts that haven't started loading).
  const fontsReady = fontStylesheetLoaded().then(() => document.fonts && Promise.all(
    ['400 1em "Geist Mono"'].map(face => document.fonts.load(face))));

  try {
    render();
  } catch (error) {
    console.error('Could not read CONFIG at the top of main.js:', error);
  }
  const story = Boolean($('.stage'));                            // the invitation; the other pages have no story
  if (story) loadTogetherPhotoWhenIdle();
  if ($('.reply__card')) initReply();
  if ($('.masthead__mice')) centreMiceOnAmpersand();
  if ($('.table')) initSeatingSearch();

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const modeReady = !story ? Promise.resolve()
    : (reduceMotion ? Promise.resolve(false) : animationLibrary(LIBRARY_WAIT)).then(ready => (ready ? initMotion() : initStatic()));
  const showPage = () => document.documentElement.classList.add('ready');
  const atLeast = ms => new Promise(resolve => setTimeout(resolve, Math.max(0, ms - performance.now())));
  Promise.all([modeReady, Promise.race([fontsReady, atLeast(1500)])]).then(showPage, showPage);

  function render() {
    const fromConfig = path => path.split('.').reduce((value, key) => (value == null ? value : value[key]), CONFIG);
    document.documentElement.lang = CONFIG.lang || 'en';
    const titled = document.body.dataset.title && fromConfig(document.body.dataset.title);
    document.title = titled ? `${titled} · ${CONFIG.pageTitle}` : CONFIG.pageTitle;
    $('meta[name="description"]').content = CONFIG.description || '';
    $$('[data-text]').forEach(node => { node.textContent = fromConfig(node.dataset.text) ?? ''; });
    $$('[data-alt]').forEach(node => { node.alt = fromConfig(node.dataset.alt) ?? ''; });
    $$('[data-placeholder]').forEach(node => { node.placeholder = fromConfig(node.dataset.placeholder) ?? ''; });
    $$('[data-label]').forEach(node => node.setAttribute('aria-label', fromConfig(node.dataset.label) ?? ''));
    $$('[data-balloon]').forEach(balloon);

    const list = $('.details__list');
    if (list) renderDetails(list);
    if ($('.table')) renderSeating();
  }

  function renderDetails(list) {
    const NBSP = String.fromCharCode(160);
    const keepPostcode = text => text.replace(/\b(\d{5}) (?=\p{L})/gu, `$1${NBSP}`);   // '78830 Bonnelles' never breaks
    let day = 0;                                                    // on a computer each day gets its own column
    const column = () => (day ? ` day-col-${((day - 1) % 2) + 1}` : '');
    for (const detail of (CONFIG.details || []).filter(Boolean)) {
      if (detail.day) {
        day += 1;
        list.append(make('div', `details__day${column()}`, detail.day));   // a subtitle above that day's entries
        continue;
      }
      const value = make('dd', 'detail__value');
      for (const line of [].concat(detail.lines ?? []).filter(line => line != null && line !== '')) {   // one text works too
        if (typeof line === 'object') {
          const link = make('a', 'detail__link', keepPostcode(String(line.text ?? line.href)));
          link.href = line.href;
          value.append(link);
        } else {
          value.append(make('span', '', keepPostcode(String(line))));
        }
      }
      const action = detail.button && !value.childElementCount;     // only a button: it closes the card on its own
      if (detail.button) {
        const button = make('a', action ? 'button button--balloon' : 'button', detail.button.text);
        button.href = detail.button.href || 'repondre.html';         // the reply page
        if (action) balloon(button);
        value.append(button);
      }
      const item = make('div', action ? 'detail detail--action' : `detail${column()}`);
      item.append(make('dt', 'detail__label', detail.label ?? ''), value);
      list.append(item);
    }

    const seating = CONFIG.seating;
    if (seating && seating.show) {                                  // a last row leads to the seating plan
      const value = make('dd', 'detail__value'), link = make('a', 'detail__link', seating.find);
      link.href = 'plan-de-table.html';
      value.append(link);
      const item = make('div', 'detail');
      item.append(make('dt', 'detail__label', seating.heading ?? ''), value);
      list.append(item);
    }
  }

  // One row per pair of seats facing each other across the table.
  function renderSeating() {
    const seating = CONFIG.seating;
    if (!seating || !seating.show) {
      $('.plan').hidden = true;
      $('.seating__find').hidden = true;
      $('.seating__note').textContent = seating?.soon ?? '';
      return;
    }
    const [a = [], b = []] = seating.sides || [];
    const couple = (CONFIG.names || []).map(String);
    const seat = (name, side) => {
      if (!name) return make('span', 'seat-empty');
      const place = make('span', `place place--${side}`, name);
      if (couple.includes(name)) { place.classList.add('place--couple'); balloon(place); }
      return place;
    };
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const row = make('li', 'seat-row');
      row.append(seat(a[i], 'a'), seat(b[i], 'b'));
      $('.table').append(row);
    }
  }

  // Spells a text with the balloon letter images (A-Z and &); the text itself stays in the page, hidden.
  function balloon(node) {
    const text = node.textContent;
    const word = make('span', 'balloon');
    word.setAttribute('aria-hidden', 'true');
    for (const char of text) {
      const letter = char.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
      if (/^[A-Z&]$/.test(letter)) {
        const img = make('img', 'balloon__letter');
        img.style.setProperty('--i', word.childElementCount);       // its place in the word (the sending wave)
        img.src = `assets/balloon/${letter === '&' ? 'amp' : letter}.webp`;
        img.alt = '';
        word.append(img);
      } else if (!char.trim()) {
        word.append(make('span', 'balloon__space'));
      }
    }
    node.replaceChildren(word, make('span', 'balloon__text', text));
  }

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function fontStylesheetLoaded() {
    const link = $('#fonts');
    return new Promise(resolve => {
      if (!link || link.media === 'all') return resolve();
      link.addEventListener('load', resolve, { once: true });
      link.addEventListener('error', resolve, { once: true });
    });
  }

  // GSAP loads asynchronously from the CDN; the text never waits for it.
  function animationLibrary(timeout) {
    const loaded = () => Boolean(window.gsap && window.ScrollTrigger);
    if (loaded()) return Promise.resolve(true);
    return new Promise(resolve => {
      $$('script[src*="/gsap/"]').forEach(script => {
        script.addEventListener('load', () => loaded() && resolve(true));
        script.addEventListener('error', () => resolve(false));
      });
      setTimeout(() => resolve(loaded()), timeout);
    });
  }

  // The couple photo, loaded right away so it is already there when the Polaroid comes into view.
  function loadTogetherPhotoWhenIdle() {
    const img = $('.polaroid--us img');
    img.addEventListener('error', () => { img.hidden = true; }, { once: true });   // no file yet: the dark square stays
    img.src = TOGETHER_PHOTO;                                      // straight away: the photo is visible from the first frame it is
  }

  // Reduced motion (or no animation library): stacked sections that simply fade in.
  function initStatic() {
    document.documentElement.classList.add('static');
    const items = $$('.names, .stage .polaroid, .detail, .closing__line, .closing__initials');
    const show = item => item.classList.add('is-visible');
    items.forEach(item => item.classList.add('reveal'));
    if (!('IntersectionObserver' in window)) return items.forEach(show);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) { show(entry.target); observer.unobserve(entry.target); }
      }
    }, { rootMargin: '0px 0px -6% 0px' });
    items.forEach(item => observer.observe(item));
  }

  function initMotion() {
    document.documentElement.classList.add('motion');
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    let resumeAt = null;
    // 'all' always matches, so a story is built at every width (zoomed windows can be 767.5px wide).
    gsap.matchMedia().add({ mobile: MOBILE, any: 'all' }, context => {
      const cleanup = buildStory(context.conditions.mobile);
      buildClosing();
      if (resumeAt !== null) {                                   // rebuilt for a new layout: go back to the same moment
        resumeStory(resumeAt);
        resumeAt = null;
      }
      return () => {
        resumeAt = storyProgress;
        cleanup();
      };
    });
    fontsReady.then(() => ScrollTrigger.refresh());

    // « défilez »: a tap glides to the next important moment, and after the last one to the closing.
    $('.scroll-cue').addEventListener('click', () => {
      const tl = gsap.getById('story'), st = ScrollTrigger.getById('story');
      if (!tl || !st) return;
      const now = st.progress * tl.duration();                     // where the scroll is, not where the scrub has caught up to
      const next = storyStops().find(t => t > now + 0.05);
      glide(next === undefined ? document.documentElement.scrollHeight - innerHeight
        : Math.round(st.start + (st.end - st.start) * (next / tl.duration())));
    });

    // Keep the reader's place when the layout is refreshed (window resize) or printed.
    ScrollTrigger.addEventListener('refresh', () => {
      const st = ScrollTrigger.getById('story');
      if (st && storyProgress > 0 && storyProgress < 1 && Math.abs(st.progress - storyProgress) > 0.002) {
        window.scrollTo(0, Math.round(st.start + storyProgress * (st.end - st.start)));
      }
    });
    let beforePrint = null;                                        // printing lays the page out again
    addEventListener('beforeprint', () => { beforePrint = storyProgress; });
    addEventListener('afterprint', () => {
      if (beforePrint !== null) resumeStory(beforePrint);
      beforePrint = null;
    });

    // Keyboard users: focusing a link in a row that isn't shown yet scrolls the story to that row.
    const details = $('.details');
    details.addEventListener('scroll', () => { details.scrollTop = 0; });   // the list only moves by transform
    details.addEventListener('focusin', event => {
      if (!event.target.matches(':focus-visible')) return;                   // mouse or touch: stay where you are
      const item = event.target.closest('.detail');
      if (!item) return;
      const r = item.getBoundingClientRect(), box = details.getBoundingClientRect();
      if (parseFloat(getComputedStyle(item).opacity) > 0.9 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1) return;
      const tl = gsap.getById('story'), st = ScrollTrigger.getById('story');
      const time = tl.labels[`detail-${$$('.detail').indexOf(item)}`] + STEP;
      requestAnimationFrame(() => window.scrollTo(0, Math.round(st.start + (st.end - st.start) * (time / tl.duration()))));
    });
  }

  // The mice stand right behind the « & » between your names, centred on it both ways (the two names are not the
  // same length, so the middle of the title is not the « & »). Measured once the balloon letters are in, and on every resize.
  function centreMiceOnAmpersand() {
    const masthead = $('.masthead'), amp = $('.home__amp'), mice = $('.masthead__mice');
    const place = () => {
      const a = ($('img', amp) || amp).getBoundingClientRect(), m = masthead.getBoundingClientRect();   // the balloon « & » itself
      mice.style.setProperty('--on-amp-x', `${a.left + a.width / 2 - (m.left + m.width / 2)}px`);   // from the middle of the header
      mice.style.setProperty('--on-amp-y', `${a.top + a.height / 2 - m.top}px`);                     // from the top of the header
    };
    place();
    $$('img', amp.parentElement).forEach(img => img.addEventListener('load', place));
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(amp.parentElement);
    addEventListener('resize', place);
  }

  // A gentle scroll to y; any swipe, wheel or key stops it. Instant for visitors who turn animations off.
  let glideStop = null;
  function glide(y) {
    if (glideStop) glideStop.abort();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return window.scrollTo(0, y);
    const from = scrollY, distance = y - from, ms = Math.min(3500, 2000 + Math.abs(distance) * 0.2), start = performance.now();   // unhurried
    const stop = glideStop = new AbortController();
    ['wheel', 'touchstart', 'keydown'].forEach(type => addEventListener(type, () => stop.abort(), { once: true, passive: true, signal: stop.signal }));
    requestAnimationFrame(function step(now) {
      if (stop.signal.aborted) return;
      const k = Math.min(1, (now - start) / ms), eased = (1 - Math.cos(Math.PI * k)) / 2;   // soft start and stop
      window.scrollTo(0, Math.round(from + distance * eased));
      if (k < 1) requestAnimationFrame(step); else stop.abort();
    });
  }

  function resumeStory(progress) {
    const restore = () => {
      ScrollTrigger.removeEventListener('refresh', restore);
      const st = ScrollTrigger.getById('story');
      storyProgress = progress;
      if (st) window.scrollTo(0, Math.round(st.start + progress * (st.end - st.start)));
    };
    ScrollTrigger.addEventListener('refresh', restore);
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  function buildStory(mobile) {
    const stage = $('.stage'), stack = $('.polaroids'), names = $('.names'), nameLine = $('.names__line'), cue = $('.scroll-cue');
    const [her, him, us] = $$('.polaroid');
    const caption = $('.polaroid__caption', us);
    const details = $('.details'), list = $('.details__list'), items = $$('.detail');

    const W = () => her.offsetWidth;
    const H = () => her.offsetHeight;
    const vw = () => stage.offsetWidth;
    const vh = () => stage.offsetHeight;
    const infoScale = () => parseFloat(getComputedStyle(stage).getPropertyValue('--info-scale'));
    // The prints rest in the middle of the free space between the names and the scroll cue.
    const base = () => (names.offsetTop + names.offsetHeight + 0.93 * vh()) / 2 - vh() / 2;
    const gap = () => Math.min(0.18 * vw(), 1.1 * W());
    const gatherScale = mobile ? 1.15 : 1;                     // on phones the gathered stack grows a little

    // Opening: dropped on the table. Gathered: one loose stack.
    const at = mobile ? {
      herOpen: { x: () => -0.22 * W(), y: () => base() - 0.47 * H(), rotation: -4 },
      himOpen: { x: () => 0.21 * W(), y: () => base() + 0.5 * H(), rotation: 3 },
      herStack: { x: () => -0.23 * W(), y: () => base(), rotation: -1.4 },
      himStack: { x: () => 0.23 * W(), y: () => base() + 0.015 * W(), rotation: 1.1 },
    } : {
      herOpen: { x: () => -(W() + gap()) / 2, y: () => base() + 0.015 * vh(), rotation: -4 },
      himOpen: { x: () => (W() + gap()) / 2, y: () => base() - 0.01 * vh(), rotation: 3 },
      herStack: { x: () => -0.3 * W(), y: () => base(), rotation: -1.4 },
      himStack: { x: () => 0.3 * W(), y: () => base() + 0.012 * W(), rotation: 1.1 },
    };
    const usLand = { x: () => 0.01 * W(), y: () => base() + 0.03 * W(), rotation: -0.8 };
    // Information: the stack moves aside (desktop) or shrinks to the top of the screen (mobile).
    const stackInfo = mobile
      ? { x: 0, y: () => 0.06 * vh() - vh() / 2 + infoScale() * (H() / 2 - base() - 0.03 * W()), scale: infoScale }
      : { x: () => -0.21 * vw(), y: () => -base(), scale: infoScale };
    const namesInfo = mobile
      ? { opacity: 0, y: -24 }
      : { x: () => -0.21 * vw(), scale: () => Math.min(0.86, (0.42 * vw()) / nameLine.offsetWidth) };   // fits the left column

    gsap.set([her, him, us], { xPercent: -50, yPercent: -50 });
    gsap.set(details, { yPercent: mobile ? 0 : -50 });          // desktop: the card is centred on the screen's middle

    const tl = gsap.timeline({
      id: 'story',
      defaults: { ease: 'sine.inOut' },
      scrollTrigger: {
        id: 'story',
        trigger: stage,
        start: 'top top',
        end: () => '+=' + Math.round(vh() * (mobile ? 5.5 + 0.3 * items.length : 4.5 + 0.25 * items.length)),
        pin: true,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: self => { if (!ScrollTrigger.isRefreshing) storyProgress = self.progress; },
      },
    });

    tl.fromTo(her, at.herOpen, { ...at.herStack, duration: 2.2 }, 0.15)
      .fromTo(him, at.himOpen, { ...at.himStack, duration: 2.2 }, 0.15);
    if (mobile) tl.to(stack, { scale: gatherScale, duration: 2.2 }, 0.15);
    tl.addLabel('gathered', 2.35);

    if (mobile) {
      // Portrait phones have no room at the sides: the couple Polaroid drops onto the stack from above.
      gsap.set(us, { zIndex: 3 });
      tl.fromTo(us, { x: () => 0.05 * W(), y: () => -vh() / 2 - base() - 0.62 * H(), rotation: 6, scale: 1.06 },   // above the screen at any stack scale
        { ...usLand, scale: 1, duration: 3.4 }, 2.45)
        .addLabel('lifted', 2.45);
    } else {
      // It slides out from beneath the stack until it is clear of it, is picked up, and laid on top.
      const clear = () => 1.4 * W();                               // right edge of the stack + its own half-width + margin
      tl.fromTo(us, { opacity: 0 }, { opacity: 1, duration: 0.05, ease: 'none' }, 2.3)
        .fromTo(us, { x: () => 0.01 * W(), y: () => base() + 0.006 * W(), rotation: -0.4, scale: 0.97 },
          { x: clear, y: () => base() - 0.1 * H(), rotation: 4, duration: 2.2 }, 2.45)
        .set(us, { zIndex: 3 }, 4.65)
        .addLabel('lifted', 4.65)
        .to(us, { ...usLand, duration: 2.2 }, 4.65)
        .to(us, { scale: 1.035, duration: 1.1, ease: 'sine.out' }, 4.65)
        .to(us, { scale: 1, duration: 1.1, ease: 'sine.in' }, 5.75);
    }

    // The photo is there from the start (no developing): once it lands, its caption (if any) is written.
    tl.addLabel('landed', LANDED)
      .fromTo(caption, { clipPath: 'inset(0% 100% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power1.inOut' }, LANDED + 0.2)
      .addLabel('developed', LANDED + 1.2)
      .to(stack, { ...stackInfo, duration: 1.8 }, 'developed+=0.4')
      .to(names, { ...namesInfo, duration: 1.8 }, 'developed+=0.4')
      // The invitation card is laid on the table beside the prints (opacity only, so its links stay focusable).
      .fromTo(details, { opacity: 0, y: () => 0.06 * vh(), rotation: 1.5 },
        { opacity: 1, y: 0, rotation: 0, duration: 1.8 }, 'developed+=0.4')
      .addLabel('info', 'developed+=2.2');

    // The details, one row at a time. When the next row doesn't fit, the rows on screen fade out together
    // and the list moves on to a new page while nothing is visible (a row taller than the box gets a page
    // of its own and shows from its top).
    let pageOf = [], pageTop = [];
    const dayBefore = item => (item.previousElementSibling?.classList.contains('details__day') ? item.previousElementSibling : null);
    const paginate = () => {
      const cs = getComputedStyle(details);
      const max = parseFloat(cs.maxHeight);                       // desktop: the card grows up to its max-height
      const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const room = (Number.isFinite(max) ? max : details.clientHeight) - padY;
      const rows = [];                                            // items that share a grid row move together (in any order: two day columns)
      for (const item of items) {
        const key = item.offsetTop, bottom = key + item.offsetHeight, row = rows.find(r => r.key === key);
        const day = dayBefore(item);                              // a day subtitle starts its row's page with it
        const top = day ? day.offsetTop : key;
        if (row) { row.bottom = Math.max(row.bottom, bottom); row.top = Math.min(row.top, top); }
        else rows.push({ key, top, bottom });
      }
      rows.sort((a, b) => a.top - b.top);
      const firstTop = rows.length ? rows[0].top : 0;
      pageTop = [0];
      let page = 0, start = firstTop;
      const rowPage = rows.map(row => {
        if (row.bottom - start > room && row.top > start) { page += 1; start = row.top; pageTop[page] = start - firstTop; }
        return page;
      });
      pageOf = items.map(item => rowPage[rows.findIndex(row => row.key === item.offsetTop)]);
    };
    paginate();
    ScrollTrigger.addEventListener('refreshInit', paginate);
    const firstRow = tl.labels.info + 0.2;
    items.forEach((item, i) => {
      const t = firstRow + i * STEP;
      tl.addLabel(`detail-${i}`, t);
      if (i > 0) {
        const before = items.slice(0, i);
        tl.to(before, { opacity: k => (pageOf[k] < pageOf[i] ? 0 : 1), duration: 0.3 }, t)
          .set(list, { y: () => -pageTop[pageOf[i]] }, t + 0.3);
      }
      const day = dayBefore(item);                                // a day subtitle comes in with its first entry
      tl.fromTo(day ? [day, item] : item, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, t + 0.32);
    });
    tl.addLabel('details-done', firstRow + items.length * STEP).to({}, { duration: 0.8 });

    // Where the arrow stops: the couple photo developed, each page of details fully shown, then every detail.
    storyStops = () => {
      const stops = [tl.labels.developed];
      pageOf.forEach((page, i) => { if (pageOf[i + 1] !== page) stops.push(tl.labels[`detail-${i}`] + 0.78); });
      stops.push(tl.labels['details-done']);
      return stops.filter((t, i, all) => i === 0 || t - all[i - 1] > 0.1);
    };

    // A row's links are clickable only while the row is shown (forward or backward through the story).
    const clickable = items.map(() => null);
    tl.eventCallback('onUpdate', () => items.forEach((item, i) => {
      const shown = gsap.getProperty(item, 'opacity') > 0.5;
      if (shown !== clickable[i]) { item.style.pointerEvents = shown ? 'auto' : 'none'; clickable[i] = shown; }
    }));

    return () => {
      ScrollTrigger.removeEventListener('refreshInit', paginate);
    };
  }

  // The reply card: validation is the browser's; answers go to the Google Sheet, or into an e-mail without one.
  function initReply() {
    const rsvp = CONFIG.rsvp || {};
    const form = $('.reply__card'), coming = $('.reply__coming'), status = $('.reply__status'), send = $('button', form);

    const note = $('textarea', form);                               // the note grows with its text, never below its preset size
    note.addEventListener('input', () => {
      note.style.height = 'auto';
      note.style.height = `${note.scrollHeight}px`;
    });

    form.addEventListener('change', event => {
      if (event.target.name !== 'presence') return;
      const declined = event.target.value === 'non';
      coming.hidden = declined;
      $$('input', coming).forEach(input => { input.disabled = declined; });
      if (window.ScrollTrigger) ScrollTrigger.refresh();          // the card changed height
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const answers = new URLSearchParams();
      for (const [key, value] of new FormData(form)) if (String(value).trim()) answers.append(key, String(value).trim());
      if (!rsvp.endpoint) {
        console.warn('CONFIG.rsvp.endpoint is empty: this reply was not saved. Paste your Apps Script URL (see README).');
        return thank(answers.get('presence') === 'non');
      }
      send.disabled = true;
      status.textContent = '';
      send.classList.add('is-sending');                             // the balloon letters ripple while it sends
      send.setAttribute('aria-busy', 'true');
      try {
        await fetch(rsvp.endpoint, { method: 'POST', mode: 'no-cors', body: answers });   // the Apps Script reads e.parameter
        thank(answers.get('presence') === 'non');
      } catch (error) {
        send.disabled = false;
        status.textContent = rsvp.error || '';
      } finally {
        send.classList.remove('is-sending');
        send.removeAttribute('aria-busy');
      }
    });

    // Those who cannot come get the merci Polaroid alone; those who are coming get the collage, revealed as the swallow flies off.
    function thank(declined) {
      const section = $('.reply'), keepsakes = $('.keepsakes'), merci = $('.polaroid--merci'), bird = $('.reply__bird');
      const thanks = $('.reply__thanks'), back = $('.reply__back'), photo = $('img', merci);
      section.style.minHeight = `${section.offsetHeight}px`;     // nothing below moves while the card leaves
      send.disabled = true;
      if (declined) {
        photo.addEventListener('error', () => { photo.hidden = true; }, { once: true });
        photo.src = rsvp.thanksPhoto || TOGETHER_PHOTO;
      }
      thanks.hidden = false;
      back.hidden = false;
      const reveal = () => {
        form.parentElement.style.pointerEvents = 'none';             // the empty card box no longer sits over what comes next
        if (declined) merci.hidden = false; else { keepsakes.hidden = false; keepsakes.classList.add('is-settling'); }
      };
      const done = () => back.focus({ preventScroll: true });
      if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        form.style.visibility = 'hidden';
        form.parentElement.style.pointerEvents = 'none';
        bird.hidden = true;
        keepsakes.classList.remove('is-settling');
        if (declined) merci.hidden = false; else keepsakes.hidden = false;   // laid out at once
        return done();
      }
      const tl = gsap.timeline({ onComplete: done });
      if (declined) {
        tl.to([form, bird], { opacity: 0, y: 24, duration: 0.5, ease: 'power1.in' })
          .set([form, bird], { visibility: 'hidden' })
          .add(reveal)
          .fromTo(merci, { opacity: 0, y: 60, rotation: 7 }, { opacity: 1, y: 0, rotation: -3, duration: 0.9, ease: 'power3.out' })
          .fromTo([thanks, back], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.15 }, '-=0.3');
        return;
      }
      // One unbroken flight along a curve: out from behind the card to the left (the way it faces), then up and away.
      const FLIGHT = 3.2;
      const end = { x: -(form.offsetWidth / 2 + bird.offsetWidth) - innerWidth, y: -0.85 * innerHeight };
      const bend = { x: -(form.offsetWidth / 2 + bird.offsetWidth) * 1.6, y: 0 };         // keeps it level while it comes out
      const flight = { t: 0 };
      tl.to(flight, {
        t: 1, duration: FLIGHT, ease: 'sine.in',
        onUpdate: () => {
          const t = flight.t, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;     // a quadratic curve: no corner, no stop
          gsap.set(bird, { x: b * bend.x + c * end.x, y: b * bend.y + c * end.y, rotation: 14 * t });
        },
      }, 0)
        .fromTo(bird, { scaleY: 1 }, { scaleY: 0.72, duration: 0.14, repeat: Math.round(FLIGHT / 0.14), yoyo: true, ease: 'sine.inOut' }, 0)   // wings beating
        .to(form, { opacity: 0, y: 24, scale: 0.98, duration: 0.6, ease: 'power1.in' }, 1.1)
        .set(form, { visibility: 'hidden' }, 1.7)
        .add(reveal, 1.7)
        .add(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 1.7)                   // back up to the collage
        .set(bird, { visibility: 'hidden' }, FLIGHT)
        .add(() => { bird.hidden = true; }, FLIGHT)
        .fromTo([thanks, back], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.15 }, FLIGHT);
    }
  }

  // « Trouver ma place »: accents and capitals don't matter. Your seat and the three people around you stay in ink.
  function initSeatingSearch() {
    const seating = CONFIG.seating;
    if (!seating || !seating.show) return;
    const form = $('.seating__find'), input = $('input', form), result = $('.seating__result'), table = $('.table');
    const sides = [0, 1].map(s => $$('.seat-row').map(row => row.children[s].classList.contains('place') ? row.children[s] : null));
    const plain = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
    const name = el => (el ? el.textContent : '');
    form.addEventListener('submit', event => {
      event.preventDefault();
      $$('.place.is-found, .place.is-near').forEach(place => place.classList.remove('is-found', 'is-near'));
      table.classList.remove('has-found');
      const query = plain(input.value);
      if (!query) { result.textContent = ''; return; }
      let side = -1, seat = -1;
      sides.some((places, s) => places.some((place, i) => {
        if (!place || !plain(place.textContent).includes(query)) return false;
        side = s; seat = i; return true;
      }));
      if (side < 0) { result.textContent = seating.notFound || ''; return; }
      const row = sides[side], place = row[seat];
      const before = row[seat - 1], after = row[seat + 1], front = sides[1 - side][seat];
      const left = before || after, right = before && after;
      result.textContent = (right ? seating.found : seating.foundAtEnd || seating.found)
        .replace('{left}', name(left)).replace('{right}', name(right)).replace('{front}', name(front))
        .replace(/\.\.$/, '.');                                  // 'Maxime K..' when a name ends with an initial
      table.classList.add('has-found');
      place.classList.add('is-found');
      [before, after, front].forEach(el => el && el.classList.add('is-near'));
      place.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }

  function buildClosing() {
    gsap.fromTo('.closing__line', { opacity: 0, y: 28 }, {
      opacity: 1, y: 0, ease: 'power2.out',
      scrollTrigger: { trigger: '.closing__line', start: 'top 92%', end: 'top 60%', scrub: 1 },
    });
    gsap.fromTo('.closing__initials', { clipPath: 'inset(0% 100% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', ease: 'power1.inOut',
      scrollTrigger: { trigger: '.closing__initials', start: 'top 92%', end: 'top 62%', scrub: 1 },
    });
  }
})();
