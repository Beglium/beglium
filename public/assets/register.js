/* Beglium · the Hat register page
 * Everything is checked in this browser: the hash chain, the copy on GitHub,
 * and proofs. The secret key never leaves this device. */
(function () {
  'use strict';
  const LANG = document.documentElement.lang;
  const LIVE = '/api/register';
  const GITHUB = 'https://raw.githubusercontent.com/Beglium/beglium/main/register/hats.csv';
  const GITHUB_PAGE = 'https://github.com/Beglium/beglium/commits/main/register/hats.csv';
  const GENESIS = '0'.repeat(64);
  const KEY_KEY = 'beglium.key';

  const T = {
    nl: {
      loading: 'Het register wordt gecontroleerd…',
      chainOk: n => `De ketting klopt: ${n} ${n === 1 ? 'regel' : 'regels'}, elke vingerafdruk past bij de regel ervoor.`,
      chainBad: seq => `Let op: de ketting klopt niet vanaf regel ${seq}.`,
      ghSame: (n, day) => `De kopie op GitHub (${n} ${n === 1 ? 'regel' : 'regels'}, laatst bijgewerkt ${day}) komt overeen met de site.`,
      ghNone: 'Er staat nog geen kopie op GitHub. Die komt er elke nacht.',
      ghDiff: seq => `Let op: de kopie op GitHub wijkt af vanaf regel ${seq}.`,
      ghBehind: n => n === 1 ? 'Eén nieuwere regel staat nog niet op GitHub. Die komt er vannacht bij.' : `${n} nieuwere regels staan nog niet op GitHub. Die komen er vannacht bij.`,
      loadFail: 'Het register kon niet geladen worden. Probeer het later opnieuw.',
      thNr: 'Nr.', thSince: 'Sinds', thStatus: 'Status', thFp: 'Vingerafdruk van de sleutel',
      active: 'staat er', removed: 'verwijderd', noKey: 'nog geen sleutel',
      none: 'Op dit toestel staat geen hoed. Heb je een hoedsleutel (een bestand dat je eerder bewaarde)? Laad het hier om een bewijs te maken.',
      elsewhere: n => `Je hoed nr. ${n} heeft een sleutel op een ander toestel. Maak daar je bewijs, of laad hier je hoedsleutel.`,
      waiting: n => `Je hoed nr. ${n} krijgt bij je volgende bezoek aan de voorpagina een sleutel.`,
      mine: n => `Op dit toestel staat de sleutel van hoed nr. ${n}.`,
      loaded: n => `De hoedsleutel van hoed nr. ${n} is geladen. Hij blijft alleen op deze pagina en wordt niet bewaard.`,
      textLabel: 'Wat wil je ondertekenen?',
      textDefault: (n, d) => `Ik ben Begl nr. ${n}. (${d})`,
      sign: 'Maak een bewijs',
      copy: 'Kopieer', copied: 'Gekopieerd.',
      download: 'Bewaar je hoedsleutel',
      downloadNote: 'Een bestand met je geheime sleutel. Wie het heeft, kan bewijzen dat dit nummer van hem is. Bewaar het zoals een sleutel, en deel het met niemand.',
      load: 'Laad een hoedsleutel',
      badFile: 'Dit is geen geldige hoedsleutel.',
      fileNotInRegister: n => `Deze sleutel hoort niet (meer) bij hoed nr. ${n} in het register.`,
      proofHead: 'Beglium · hoedbewijs',
      proofCheck: 'Controleer op beglium.be/nl/register/',
      checkBtn: 'Controleer',
      checkEmpty: 'Plak eerst een bewijs.',
      checkParse: 'Dit lijkt geen hoedbewijs. Er moeten regels met nr:, text: en sig: in staan.',
      checkUnknown: n => `Hoed nr. ${n} staat niet in het register.`,
      checkRemoved: n => `Hoed nr. ${n} is verwijderd. Een bewijs voor een verwijderde hoed geldt niet meer.`,
      checkNoKey: n => `Hoed nr. ${n} heeft nog geen sleutel in het register.`,
      checkOk: (n, day, gh) => `Geldig. Dit bewijs is gemaakt met de sleutel van hoed nr. ${n}. Die sleutel staat sinds ${day} in het register${gh ? ', ook in de kopie op GitHub' : ''}.`,
      checkBad: n => `Ongeldig. Deze handtekening hoort niet bij hoed nr. ${n}, of de tekst werd veranderd.`,
      noCrypto: 'Deze browser kan geen handtekeningen maken of controleren.'
    },
    fr: {
      loading: 'Vérification du registre…',
      chainOk: n => `La chaîne est intacte : ${n} ${n === 1 ? 'ligne' : 'lignes'}, chaque empreinte correspond à la ligne précédente.`,
      chainBad: seq => `Attention : la chaîne est rompue à partir de la ligne ${seq}.`,
      ghSame: (n, day) => `La copie sur GitHub (${n} ${n === 1 ? 'ligne' : 'lignes'}, mise à jour le ${day}) correspond au site.`,
      ghNone: "Il n'y a pas encore de copie sur GitHub. Elle y est publiée chaque nuit.",
      ghDiff: seq => `Attention : la copie sur GitHub diffère à partir de la ligne ${seq}.`,
      ghBehind: n => n === 1 ? "Une ligne plus récente n'est pas encore sur GitHub. Elle y sera ajoutée cette nuit." : `${n} lignes plus récentes ne sont pas encore sur GitHub. Elles y seront ajoutées cette nuit.`,
      loadFail: "Le registre n'a pas pu être chargé. Réessayez plus tard.",
      thNr: 'N°', thSince: 'Depuis', thStatus: 'Statut', thFp: 'Empreinte de la clé',
      active: 'présent', removed: 'retiré', noKey: 'pas encore de clé',
      none: "Il n'y a pas de chapeau sur cet appareil. Vous avez une clé de chapeau (un fichier gardé plus tôt) ? Chargez-la ici pour créer une preuve.",
      elsewhere: n => `Votre chapeau n° ${n} a une clé sur un autre appareil. Créez-y votre preuve, ou chargez ici votre clé de chapeau.`,
      waiting: n => `Votre chapeau n° ${n} recevra une clé lors de votre prochaine visite sur la page d'accueil.`,
      mine: n => `Cet appareil contient la clé du chapeau n° ${n}.`,
      loaded: n => `La clé du chapeau n° ${n} est chargée. Elle reste uniquement sur cette page et n'est pas conservée.`,
      textLabel: 'Que voulez-vous signer ?',
      textDefault: (n, d) => `Je suis Begle n° ${n}. (${d})`,
      sign: 'Créer une preuve',
      copy: 'Copier', copied: 'Copié.',
      download: 'Gardez votre clé de chapeau',
      downloadNote: "Un fichier avec votre clé secrète. Qui l'a peut prouver que ce numéro est le sien. Gardez-le comme une clé, et ne le partagez avec personne.",
      load: 'Charger une clé de chapeau',
      badFile: "Ce n'est pas une clé de chapeau valide.",
      fileNotInRegister: n => `Cette clé ne correspond pas (plus) au chapeau n° ${n} dans le registre.`,
      proofHead: 'Beglium · preuve de chapeau',
      proofCheck: 'Vérifiez sur beglium.be/fr/registre/',
      checkBtn: 'Vérifier',
      checkEmpty: "Collez d'abord une preuve.",
      checkParse: 'Ceci ne ressemble pas à une preuve de chapeau. Il faut des lignes nr:, text: et sig:.',
      checkUnknown: n => `Le chapeau n° ${n} n'est pas dans le registre.`,
      checkRemoved: n => `Le chapeau n° ${n} a été retiré. Une preuve pour un chapeau retiré n'est plus valable.`,
      checkNoKey: n => `Le chapeau n° ${n} n'a pas encore de clé dans le registre.`,
      checkOk: (n, day, gh) => `Valable. Cette preuve a été créée avec la clé du chapeau n° ${n}. Cette clé figure dans le registre depuis le ${day}${gh ? ', aussi dans la copie sur GitHub' : ''}.`,
      checkBad: n => `Pas valable. Cette signature ne correspond pas au chapeau n° ${n}, ou le texte a été modifié.`,
      noCrypto: 'Ce navigateur ne peut pas créer ni vérifier de signatures.'
    },
    de: {
      loading: 'Das Register wird geprüft…',
      chainOk: n => `Die Kette ist intakt: ${n} ${n === 1 ? 'Zeile' : 'Zeilen'}, jeder Fingerabdruck passt zur Zeile davor.`,
      chainBad: seq => `Achtung: Die Kette ist ab Zeile ${seq} unterbrochen.`,
      ghSame: (n, day) => `Die Kopie auf GitHub (${n} ${n === 1 ? 'Zeile' : 'Zeilen'}, zuletzt aktualisiert am ${day}) stimmt mit der Website überein.`,
      ghNone: 'Es gibt noch keine Kopie auf GitHub. Sie wird jede Nacht veröffentlicht.',
      ghDiff: seq => `Achtung: Die Kopie auf GitHub weicht ab Zeile ${seq} ab.`,
      ghBehind: n => n === 1 ? 'Eine neuere Zeile steht noch nicht auf GitHub. Sie kommt heute Nacht dazu.' : `${n} neuere Zeilen stehen noch nicht auf GitHub. Sie kommen heute Nacht dazu.`,
      loadFail: 'Das Register konnte nicht geladen werden. Versuchen Sie es später erneut.',
      thNr: 'Nr.', thSince: 'Seit', thStatus: 'Status', thFp: 'Fingerabdruck des Schlüssels',
      active: 'vorhanden', removed: 'entfernt', noKey: 'noch kein Schlüssel',
      none: 'Auf diesem Gerät gibt es keinen Hut. Haben Sie einen Hutschlüssel (eine Datei, die Sie gespeichert haben)? Laden Sie ihn hier, um einen Nachweis zu erstellen.',
      elsewhere: n => `Ihr Hut Nr. ${n} hat einen Schlüssel auf einem anderen Gerät. Erstellen Sie dort Ihren Nachweis, oder laden Sie hier Ihren Hutschlüssel.`,
      waiting: n => `Ihr Hut Nr. ${n} bekommt beim nächsten Besuch der Startseite einen Schlüssel.`,
      mine: n => `Auf diesem Gerät liegt der Schlüssel von Hut Nr. ${n}.`,
      loaded: n => `Der Hutschlüssel von Hut Nr. ${n} ist geladen. Er bleibt nur auf dieser Seite und wird nicht gespeichert.`,
      textLabel: 'Was möchten Sie unterschreiben?',
      textDefault: (n, d) => `Ich bin Beglier Nr. ${n}. (${d})`,
      sign: 'Nachweis erstellen',
      copy: 'Kopieren', copied: 'Kopiert.',
      download: 'Hutschlüssel speichern',
      downloadNote: 'Eine Datei mit Ihrem geheimen Schlüssel. Wer sie hat, kann beweisen, dass diese Nummer ihm gehört. Bewahren Sie sie auf wie einen Schlüssel und geben Sie sie niemandem.',
      load: 'Hutschlüssel laden',
      badFile: 'Das ist kein gültiger Hutschlüssel.',
      fileNotInRegister: n => `Dieser Schlüssel gehört im Register nicht (mehr) zu Hut Nr. ${n}.`,
      proofHead: 'Beglium · Hutnachweis',
      proofCheck: 'Prüfen auf beglium.be/de/register/',
      checkBtn: 'Prüfen',
      checkEmpty: 'Fügen Sie zuerst einen Nachweis ein.',
      checkParse: 'Das sieht nicht nach einem Hutnachweis aus. Es braucht Zeilen mit nr:, text: und sig:.',
      checkUnknown: n => `Hut Nr. ${n} steht nicht im Register.`,
      checkRemoved: n => `Hut Nr. ${n} wurde entfernt. Ein Nachweis für einen entfernten Hut gilt nicht mehr.`,
      checkNoKey: n => `Hut Nr. ${n} hat noch keinen Schlüssel im Register.`,
      checkOk: (n, day, gh) => `Gültig. Dieser Nachweis wurde mit dem Schlüssel von Hut Nr. ${n} erstellt. Dieser Schlüssel steht seit dem ${day} im Register${gh ? ', auch in der Kopie auf GitHub' : ''}.`,
      checkBad: n => `Ungültig. Diese Unterschrift gehört nicht zu Hut Nr. ${n}, oder der Text wurde verändert.`,
      noCrypto: 'Dieser Browser kann keine Unterschriften erstellen oder prüfen.'
    }
  }[LANG] || null;
  if (!T) return;

  const $ = id => document.getElementById(id);
  const el = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => { if (k === 'text') e.textContent = v; else e.setAttribute(k, v); });
    kids.forEach(k => e.append(k));
    return e;
  };
  const hasCrypto = !!(window.crypto && crypto.subtle);

  /* ---------- encoding and hashing ---------- */
  const enc = new TextEncoder();
  const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', enc.encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  const fingerprint = async key => (await sha256(key)).slice(0, 16).match(/.{4}/g).join(' ');
  const message = (nr, text) => enc.encode(`beglium-proof:v1\n${nr}\n${text}`);
  const fmtDay = day => new Date(day + 'T12:00:00Z').toLocaleDateString(LANG + '-BE', { day: 'numeric', month: 'long', year: 'numeric' });

  /* ---------- the register ---------- */
  function parse(csv) {
    return csv.trim().split('\n').slice(1).filter(Boolean).map(line => {
      const [seq, day, nr, event, key, prev, hash] = line.split(',');
      return { seq: +seq, day, nr: +nr, event, key, prev, hash };
    });
  }
  // Returns the seq of the first broken line, or 0 if the chain is intact.
  async function brokenAt(rows) {
    let prev = GENESIS;
    for (const r of rows) {
      if (r.prev !== prev || await sha256(`${r.seq},${r.day},${r.nr},${r.event},${r.key},${r.prev}`) !== r.hash) return r.seq;
      prev = r.hash;
    }
    return 0;
  }
  // Per number: since when, whether it was removed, and its key (the first one linked).
  function hats(rows) {
    const m = new Map();
    for (const r of rows) {
      const h = m.get(r.nr) || { nr: r.nr, since: r.day, removed: false, key: '', keyDay: '' };
      if (r.event === 'removed') h.removed = true;
      if (r.key && !h.key) { h.key = r.key; h.keyDay = r.day; }
      m.set(r.nr, h);
    }
    return m;
  }

  let live = [], gh = null, liveHats = new Map(), ghHats = new Map();

  async function load() {
    const status = $('reg-status');
    status.textContent = T.loading;
    try {
      const r = await fetch(LIVE, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      live = parse(await r.text());
    } catch (e) { status.textContent = T.loadFail; return; }
    try {
      const r = await fetch(GITHUB + '?t=' + Date.now(), { cache: 'no-store' });
      gh = r.ok ? parse(await r.text()) : null;
    } catch (e) { gh = null; }
    liveHats = hats(live);
    ghHats = gh ? hats(gh) : new Map();

    const lines = [];
    if (!hasCrypto) lines.push(T.noCrypto);
    else {
      const bad = await brokenAt(live);
      lines.push(bad ? T.chainBad(bad) : T.chainOk(live.length));
      if (!gh || !gh.length) lines.push(T.ghNone);
      else {
        const diff = gh.find((g, i) => !live[i] || live[i].hash !== g.hash);
        if (diff) lines.push(T.ghDiff(diff.seq));
        else {
          lines.push(T.ghSame(gh.length, fmtDay(gh[gh.length - 1].day)));
          if (live.length > gh.length) lines.push(T.ghBehind(live.length - gh.length));
        }
      }
    }
    status.replaceChildren(...lines.map(t => el('p', { text: t })));
    await table();
    mine();
  }

  async function table() {
    const tbody = el('tbody');
    for (const h of [...liveHats.values()].sort((a, b) => a.nr - b.nr)) {
      const fp = h.key && hasCrypto ? await fingerprint(h.key) : '';
      tbody.append(el('tr', { class: h.removed ? 'gone' : '' },
        el('td', { text: String(h.nr) }),
        el('td', { text: fmtDay(h.since) }),
        el('td', { text: h.removed ? T.removed : T.active }),
        el('td', { class: fp && !h.removed ? 'fp' : '', text: h.removed ? '' : fp || T.noKey })));
    }
    $('reg-table').replaceChildren(el('table', { class: 'register' },
      el('thead', {}, el('tr', {}, el('th', { text: T.thNr }), el('th', { text: T.thSince }), el('th', { text: T.thStatus }), el('th', { text: T.thFp }))),
      tbody));
  }

  /* ---------- your own hat: make a proof ---------- */
  function storedKey() { try { return JSON.parse(localStorage.getItem(KEY_KEY) || 'null'); } catch (e) { return null; } }

  function mine() {
    const box = $('reg-mine');
    if (!hasCrypto) { box.replaceChildren(el('p', { text: T.noCrypto })); return; }
    const k = storedKey();
    let meNr = null;
    try { const m = JSON.parse(localStorage.getItem('beglium.mine') || 'null'); meNr = m && m.nr; } catch (e) { /* ignore */ }
    if (k && k.priv && k.pub) return signer(k);
    const parts = [];
    if (k && k.elsewhere) parts.push(el('p', { text: T.elsewhere(k.nr) }));
    else if (localStorage.getItem('beglium.me') && meNr) parts.push(el('p', { text: T.waiting(meNr) }));
    else parts.push(el('p', { text: T.none }));
    parts.push(loader());
    box.replaceChildren(...parts);
  }

  function loader() {
    const input = el('input', { type: 'file', accept: '.json,application/json', id: 'reg-file' });
    const label = el('label', { class: 'btn small ghost', for: 'reg-file', text: T.load });
    const note = el('p', { class: 'how', 'aria-live': 'polite' });
    input.className = 'sr';
    input.addEventListener('change', async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (d.type !== 'beglium-hatkey' || !d.pub || !d.priv || !d.nr) throw new Error('bad');
        const h = liveHats.get(+d.nr);
        if (!h || h.removed || h.key !== d.pub) { note.textContent = T.fileNotInRegister(d.nr); return; }
        signer({ nr: +d.nr, pub: d.pub, priv: d.priv }, true);
      } catch (e) { note.textContent = T.badFile; }
    });
    return el('div', { class: 'reg-load' }, input, label, note);
  }

  function signer(k, fromFile) {
    const box = $('reg-mine');
    const today = new Date().toLocaleDateString(LANG + '-BE', { day: 'numeric', month: 'long', year: 'numeric' });
    const text = el('input', { type: 'text', id: 'reg-text', maxlength: '200' });
    text.value = T.textDefault(k.nr, today);
    const out = el('textarea', { class: 'letter', rows: '6', readonly: '', hidden: '' });
    const copy = el('button', { type: 'button', class: 'btn small ghost', hidden: '', text: T.copy });
    const copied = el('span', { class: 'copied', 'aria-live': 'polite' });
    const sign = el('button', { type: 'button', class: 'btn small', text: T.sign });
    sign.addEventListener('click', async () => {
      const t = text.value.replace(/[\r\n]+/g, ' ').trim();
      if (!t) return;
      const priv = await crypto.subtle.importKey('jwk', k.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
      const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, priv, message(k.nr, t));
      out.value = `${T.proofHead}\nnr: ${k.nr}\ntext: ${t}\nsig: ${b64url(sig)}\n${T.proofCheck}`;
      out.hidden = false; copy.hidden = false; copied.textContent = '';
    });
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(out.value); } catch (e) { out.select(); try { document.execCommand('copy'); } catch (e2) { /* ignore */ } }
      copied.textContent = T.copied;
    });
    const parts = [
      el('p', { text: fromFile ? T.loaded(k.nr) : T.mine(k.nr) }),
      el('label', { for: 'reg-text', class: 'reg-label', text: T.textLabel }), text,
      el('p', {}, sign),
      out, el('p', {}, copy, copied)
    ];
    if (!fromFile) {
      const file = JSON.stringify({ type: 'beglium-hatkey', v: 1, nr: k.nr, pub: k.pub, priv: k.priv }, null, 1);
      const dl = el('a', { class: 'card-dl', download: `beglium-hat-${k.nr}.json`, href: URL.createObjectURL(new Blob([file], { type: 'application/json' })), text: T.download });
      parts.push(el('p', {}, dl), el('p', { class: 'how', text: T.downloadNote }));
    }
    box.replaceChildren(...parts);
  }

  /* ---------- check a proof ---------- */
  const form = $('reg-check');
  if (form) form.addEventListener('submit', async e => {
    e.preventDefault();
    const out = $('reg-check-out');
    out.className = 'reg-result';
    const say = (t, ok) => { out.textContent = t; out.classList.add(ok ? 'ok' : 'bad'); };
    if (!hasCrypto) return say(T.noCrypto, false);
    const v = form.querySelector('textarea').value;
    if (!v.trim()) return say(T.checkEmpty, false);
    const nr = (v.match(/^\s*nr:\s*(\d+)\s*$/m) || [])[1];
    const text = (v.match(/^\s*text: ?(.*?)\s*$/m) || [])[1];
    const sig = (v.match(/^\s*sig:\s*([A-Za-z0-9_-]+)\s*$/m) || [])[1];
    if (!nr || text === undefined || !sig) return say(T.checkParse, false);
    if (!live.length) await load();
    const h = liveHats.get(+nr);
    if (!h) return say(T.checkUnknown(nr), false);
    if (h.removed) return say(T.checkRemoved(nr), false);
    if (!h.key) return say(T.checkNoKey(nr), false);
    try {
      const pub = await crypto.subtle.importKey('raw', unb64url(h.key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, unb64url(sig), message(+nr, text));
      const inGh = ghHats.has(+nr) && ghHats.get(+nr).key === h.key;
      return ok ? say(T.checkOk(nr, fmtDay(h.keyDay), inGh), true) : say(T.checkBad(nr), false);
    } catch (err) { return say(T.checkBad(nr), false); }
  });

  const ghLink = $('reg-github');
  if (ghLink) ghLink.href = GITHUB_PAGE;
  load();
})();
