/* Beglium: the sky above Beglium, where every participant is a bowler hat.
 *
 * Storage: with data-api="/api/participants" on <body> the page talks to the
 * server function in functions/api/participants.js (GET list, POST new hat,
 * DELETE own hat with the token returned by POST). Without data-api it keeps
 * participants in the browser only (localStorage), for testing.
 *
 * Demo view: add ?demo to the URL. The page then draws 400 made-up hats and
 * clearly says they are not real participants.
 */
(function () {
  'use strict';

  const LANG = (document.documentElement.lang || 'nl').slice(0, 2);

  // Remember the language, so beglium.be/ sends you straight to it next time.
  try { if (/^(nl|fr|de)$/.test(LANG)) localStorage.setItem('beglium.lang', LANG); } catch (e) { /* storage blocked */ }

  const ROLES = {
    public_sector:      { color: '#111111', nl: 'Ambtenaar / overheid', fr: 'Fonctionnaire / service public', de: 'Öffentlicher Dienst' },
    employee:     { color: '#d7262b', nl: 'Werknemer',            fr: 'Salarié·e',                     de: 'Arbeitnehmer' },
    employer:     { color: '#f6c700', nl: 'Werkgever',            fr: 'Employeur',                     de: 'Arbeitgeber' },
    self_employed:  { color: '#2f6db5', nl: 'Zelfstandige',         fr: 'Indépendant·e',                 de: 'Selbstständige' },
    student:       { color: '#2e8b57', nl: 'Student',              fr: 'Étudiant·e',                    de: 'Studierende' },
    retired: { color: '#8a5a9e', nl: 'Gepensioneerd',        fr: 'Pensionné·e',                   de: 'Rentner' },
    other:        { color: '#8c8c8c', nl: 'Andere burger',        fr: 'Autre citoyen·ne',              de: 'Andere Bürger' }
  };

  const FLAG = ['#111111', '#f6c700', '#d7262b'];

  const REGIONS = {
    antwerp: { nl: 'Antwerpen',       fr: 'Anvers',              de: 'Antwerpen' },
    limburg: { nl: 'Limburg',         fr: 'Limbourg',            de: 'Limburg' },
    east_flanders: { nl: 'Oost-Vlaanderen', fr: 'Flandre-Orientale',   de: 'Ostflandern' },
    west_flanders: { nl: 'West-Vlaanderen', fr: 'Flandre-Occidentale', de: 'Westflandern' },
    flemish_brabant: { nl: 'Vlaams-Brabant',  fr: 'Brabant flamand',     de: 'Flämisch-Brabant' },
    brussels: { nl: 'Brussel',         fr: 'Bruxelles',           de: 'Brüssel' },
    walloon_brabant: { nl: 'Waals-Brabant',   fr: 'Brabant wallon',      de: 'Wallonisch-Brabant' },
    hainaut: { nl: 'Henegouwen',      fr: 'Hainaut',             de: 'Hennegau' },
    liege: { nl: 'Luik',            fr: 'Liège',               de: 'Lüttich' },
    luxembourg: { nl: 'Luxemburg',       fr: 'Luxembourg',          de: 'Luxemburg' },
    namur: { nl: 'Namen',           fr: 'Namur',               de: 'Namur' },
    east_belgium: { nl: 'Oostkantons',     fr: 'Cantons de l\'Est',   de: 'Ostbelgien' },
    abroad: { nl: 'Buitenland',      fr: 'Étranger',            de: 'Ausland' }
  };

  // What participants promise to do. Shown only as totals.
  const PLEDGES = {
    write_mp: { nl: n => (n === 1 ? 'schrijft de Kamerleden' : 'schrijven hun Kamerleden'), fr: n => (n === 1 ? 'écrit à ses députés' : 'écrivent à leurs députés'), de: n => (n === 1 ? 'schreibt den Abgeordneten' : 'schreiben den Abgeordneten') },
    share:    { nl: n => (n === 1 ? 'stuurt dit naar drie mensen' : 'sturen dit naar drie mensen'), fr: n => (n === 1 ? 'envoie ceci à trois personnes' : 'envoient ceci à trois personnes'), de: n => (n === 1 ? 'schickt dies an drei Menschen' : 'schicken dies an drei Menschen') },
    poster:   { nl: n => (n === 1 ? 'hangt de poster op' : 'hangen de poster op'), fr: n => (n === 1 ? 'affiche le poster' : 'affichent le poster'), de: n => (n === 1 ? 'hängt das Plakat auf' : 'hängen das Plakat auf') },
    critique: { nl: n => (n === 1 ? 'kraakt een voorstel' : 'kraken een voorstel'), fr: n => (n === 1 ? 'démolit une proposition' : 'démolissent une proposition'), de: n => (n === 1 ? 'zerlegt einen Vorschlag' : 'zerlegen einen Vorschlag') },
    draft:    { nl: n => (n === 1 ? 'helpt de teksten verbeteren' : 'helpen de teksten verbeteren'), fr: n => (n === 1 ? 'aide à améliorer les textes' : 'aident à améliorer les textes'), de: n => (n === 1 ? 'hilft, die Texte zu verbessern' : 'helfen, die Texte zu verbessern') }
  };

  const FEW = 50; // below this the counter speaks of "the first Begliers"
  const FOUNDING = 100; // the first 100 hats wear a golden band (honour, no extra say)
  const GOLD = '#d9a520';

  const T = {
    nl: {
      first: n => n === 1 ? 'De eerste Begl' : 'De eerste ' + n + ' Beglen',
      firstSub: 'Elke hoed telt. Zet de jouwe erbij.',
      nr: n => 'Begl nr. ' + n,
      founding: 'stichtend',
      welcome: n => 'Welkom, Begl nr. ' + n + '. Je hoed zweeft nu mee.',
      welcomeFounding: ' Je bent een stichtende Begl: je hoed draagt een gouden lint.',
      shareMe: n => 'Ik ben Begl nr. ' + n + '. België verdient betere spelregels.',
      msCount: (n, t) => n + ' van ' + t + ' Beglen',
      msReached: 'Gehaald!',
      voteTitle: 'Stemming: wat doet Beglium hierna?',
      voteBtn: 'Stem met mijn hoed',
      voteNeedHat: 'Alleen Beglen stemmen. Word eerst Begl, hierboven.',
      votePick: 'Kies eerst een optie.',
      voteThanks: 'Je stem telt. Je kunt hem veranderen zolang de stemming loopt.',
      voteMine: 'jouw stem',
      votes: n => n + (n === 1 ? ' stem' : ' stemmen'),
      unlocked: 'Ontgrendeld',
      cardIam: 'Ik ben',
      cardNr: n => 'Begl nr. ' + n,
      cardFounding: 'Stichtende Begl · gouden lint',
      cardSlogan: 'Betere spelregels voor de politiek.',
      cardJoin: 'Eén hoed, één stem. Word ook Begl:',
      cardFile: 'begl',
      cardAlt: n => 'Jouw beeld: Begl nr. ' + n,
      goldLeft: n => 'Nog ' + n + (n === 1 ? ' gouden lint' : ' gouden linten') + ' voor de eerste 100 Beglen.',
      doing: 'Wat de hoeden doen:',
      copiedLetter: 'Gekopieerd. Plak de brief in een nieuwe mail.',
      countdown: (d, left) => left > 0
        ? 'Dag ' + d + ' zonder volwaardige regering. Over ' + left + (left === 1 ? ' dag' : ' dagen') + ' zou de noodrem in werking treden.'
        : left === 0 ? 'Dag ' + d + ' zonder volwaardige regering. Vandaag zou de noodrem in werking treden.'
        : 'Dag ' + d + ' zonder volwaardige regering. De noodrem had ' + (-left) + (left === -1 ? ' dag' : ' dagen') + ' geleden in werking moeten treden.',
      attacked: n => n === 0 ? 'Nog door niemand aangevallen.' : n + ' keer aangevallen.',
      thanksCritique: 'Ontvangen. Bedankt, dit helpt.',
      needText: 'Schrijf minstens één zin.',
      tooManyCritique: 'Vanop deze verbinding kwam vandaag al genoeg kritiek. Probeer morgen opnieuw.',
      count: n => n + (n === 1 ? ' Begl' : ' Beglen'),
      split: (r, g) => 'uit ' + r + (r === 1 ? ' rol' : ' verschillende rollen') + ' en ' + g + (g === 1 ? ' regio' : " regio's") + '. Samen één vlag.',
      empty: 'Nog geen Beglen. Wees de eerste.',
      demo: 'Voorbeeld: geen echte deelnemers',
      anon: 'Anoniem', you: 'jij',
      pickRole: 'Kies je rol', pickRegion: 'Kies je regio',
      needRole: 'Kies eerst je rol en je regio.',
      needConsent: 'Vink eerst het vakje aan, anders kunnen we je hoed niet tonen.',
      thanks: 'Welkom in de lucht. Jouw hoed zweeft nu mee.',
      already: 'Je hoed zweeft al in de lucht.',
      error: 'Er ging iets mis. Probeer het later opnieuw.',
      copied: 'Link gekopieerd.',
      remove: 'Haal mijn hoed uit de lucht',
      removed: 'Je hoed is weg. Je bent altijd welkom terug.',
      tooMany: 'Vanop deze verbinding zijn vandaag al genoeg hoeden gezet. Probeer morgen opnieuw.',
      badName: 'Gebruik in je voornaam alleen letters.',
      botCheck: 'De robotcontrole lukte niet. Probeer het opnieuw.',
      yes: 'Ja', no: 'Nee',
      answers: n => n + (n === 1 ? ' antwoord' : ' antwoorden'),
      few: n => 'nog te weinig antwoorden (' + n + ')',
      pickRegionOpt: 'Zeg ik liever niet',
      thanksVote: 'Bedankt. Je antwoord telt mee.',
      alreadyVote: 'Je hebt al geantwoord vanop dit toestel.',
      retract: 'Mijn antwoord intrekken',
      retracted: 'Je antwoord is ingetrokken.',
      showResults: 'Toon de resultaten zonder te antwoorden',
      groups: { flanders: 'Vlaanderen', wallonia: 'Wallonië', brussels: 'Brussel', east_belgium: 'Oostbelgië', abroad: 'Buitenland' }
    },
    fr: {
      first: n => n === 1 ? 'Le premier Begle' : 'Les ' + n + ' premiers Begles',
      firstSub: 'Chaque chapeau compte. Ajoutez le vôtre.',
      nr: n => 'Begle n° ' + n,
      founding: 'fondateur',
      welcome: n => 'Bienvenue, Begle n° ' + n + '. Votre chapeau flotte avec les autres.',
      welcomeFounding: ' Vous faites partie des Begles fondateurs : votre chapeau porte un ruban doré.',
      shareMe: n => 'Je suis Begle n° ' + n + '. La Belgique mérite de meilleures règles du jeu.',
      msCount: (n, t) => n + ' sur ' + t + ' Begles',
      msReached: 'Atteinte !',
      voteTitle: 'Vote : que fait Beglium ensuite ?',
      voteBtn: 'Voter avec mon chapeau',
      voteNeedHat: 'Seuls les Begles votent. Devenez d\'abord Begle, ci-dessus.',
      votePick: 'Choisissez d\'abord une option.',
      voteThanks: 'Votre voix compte. Vous pouvez la changer tant que le vote est ouvert.',
      voteMine: 'votre voix',
      votes: n => n + (n === 1 ? ' voix' : ' voix'),
      unlocked: 'Déverrouillée',
      cardIam: 'Je suis',
      cardNr: n => 'Begle n° ' + n,
      cardFounding: 'Begle fondateur · ruban doré',
      cardSlogan: 'De meilleures règles du jeu pour la politique.',
      cardJoin: 'Un chapeau, une voix. Devenez Begle aussi :',
      cardFile: 'begle',
      cardAlt: n => 'Votre image : Begle n° ' + n,
      goldLeft: n => 'Encore ' + n + (n === 1 ? ' ruban doré' : ' rubans dorés') + ' pour les 100 premiers Begles.',
      doing: 'Ce que font les chapeaux :',
      copiedLetter: 'Copié. Collez la lettre dans un nouveau courriel.',
      countdown: (d, left) => left > 0
        ? 'Jour ' + d + ' sans gouvernement de plein exercice. Dans ' + left + (left === 1 ? ' jour' : ' jours') + ', le frein d\'urgence s\'activerait.'
        : left === 0 ? 'Jour ' + d + ' sans gouvernement de plein exercice. Aujourd\'hui, le frein d\'urgence s\'activerait.'
        : 'Jour ' + d + ' sans gouvernement de plein exercice. Le frein d\'urgence aurait dû s\'activer il y a ' + (-left) + (left === -1 ? ' jour.' : ' jours.'),
      attacked: n => n === 0 ? 'Personne ne l\'a encore attaquée.' : 'Attaquée ' + n + ' fois.',
      thanksCritique: 'Reçu. Merci, cela nous aide.',
      needText: 'Écrivez au moins une phrase.',
      tooManyCritique: 'Assez de critiques sont déjà venues de cette connexion aujourd\'hui. Réessayez demain.',
      count: n => n + (n === 1 ? ' Begle' : ' Begles'),
      split: (r, g) => 'de ' + r + (r === 1 ? ' rôle' : ' rôles différents') + ' et ' + g + (g === 1 ? ' région' : ' régions') + '. Ensemble, un seul drapeau.',
      empty: 'Pas encore de Begles. Soyez le premier.',
      demo: 'Exemple : pas de vrais participants',
      anon: 'Anonyme', you: 'vous',
      pickRole: 'Votre rôle', pickRegion: 'Votre région',
      needRole: 'Choisissez d\'abord votre rôle et votre région.',
      needConsent: 'Cochez d\'abord la case, sinon nous ne pouvons pas afficher votre chapeau.',
      thanks: 'Bienvenue dans le ciel. Votre chapeau flotte avec les autres.',
      already: 'Votre chapeau flotte déjà dans le ciel.',
      error: 'Un problème est survenu. Réessayez plus tard.',
      copied: 'Lien copié.',
      remove: 'Retirer mon chapeau du ciel',
      removed: 'Votre chapeau a été retiré. Vous êtes toujours le bienvenu.',
      tooMany: 'Assez de chapeaux ont déjà été posés depuis cette connexion aujourd\'hui. Réessayez demain.',
      badName: 'Utilisez uniquement des lettres dans votre prénom.',
      botCheck: 'La vérification anti-robot a échoué. Réessayez.',
      yes: 'Oui', no: 'Non',
      answers: n => n + (n === 1 ? ' réponse' : ' réponses'),
      few: n => 'pas encore assez de réponses (' + n + ')',
      pickRegionOpt: 'Je préfère ne pas le dire',
      thanksVote: 'Merci. Votre réponse est comptée.',
      alreadyVote: 'Vous avez déjà répondu depuis cet appareil.',
      retract: 'Retirer ma réponse',
      retracted: 'Votre réponse a été retirée.',
      showResults: 'Voir les résultats sans répondre',
      groups: { flanders: 'Flandre', wallonia: 'Wallonie', brussels: 'Bruxelles', east_belgium: 'Cantons de l\'Est', abroad: 'Étranger' }
    },
    de: {
      first: n => n === 1 ? 'Der erste Beglier' : 'Die ersten ' + n + ' Beglier',
      firstSub: 'Jeder Hut zählt. Setzen Sie Ihren dazu.',
      nr: n => 'Beglier Nr. ' + n,
      founding: 'Gründungsmitglied',
      welcome: n => 'Willkommen, Beglier Nr. ' + n + '. Ihr Hut schwebt jetzt mit.',
      welcomeFounding: ' Sie gehören zu den ersten 100: Ihr Hut trägt ein goldenes Band.',
      shareMe: n => 'Ich bin Beglier Nr. ' + n + '. Belgien verdient bessere Spielregeln.',
      msCount: (n, t) => n + ' von ' + t + ' Begliern',
      msReached: 'Erreicht!',
      voteTitle: 'Abstimmung: Was tut Beglium als Nächstes?',
      voteBtn: 'Mit meinem Hut abstimmen',
      voteNeedHat: 'Nur Beglier stimmen ab. Werden Sie zuerst Beglier, weiter oben.',
      votePick: 'Wählen Sie zuerst eine Option.',
      voteThanks: 'Ihre Stimme zählt. Sie können sie ändern, solange die Abstimmung läuft.',
      voteMine: 'Ihre Stimme',
      votes: n => n + (n === 1 ? ' Stimme' : ' Stimmen'),
      unlocked: 'Freigeschaltet',
      cardIam: 'Ich bin',
      cardNr: n => 'Beglier Nr. ' + n,
      cardFounding: 'Gründungs-Beglier · goldenes Band',
      cardSlogan: 'Bessere Spielregeln für die Politik.',
      cardJoin: 'Ein Hut, eine Stimme. Werden Sie auch Beglier:',
      cardFile: 'beglier',
      cardAlt: n => 'Ihr Bild: Beglier Nr. ' + n,
      goldLeft: n => 'Noch ' + n + (n === 1 ? ' goldenes Band' : ' goldene Bänder') + ' für die ersten 100 Beglier.',
      doing: 'Was die Hüte tun:',
      copiedLetter: 'Kopiert. Fügen Sie den Brief in eine neue E-Mail ein.',
      countdown: (d, left) => left > 0
        ? 'Tag ' + d + ' ohne vollwertige Regierung. In ' + left + (left === 1 ? ' Tag' : ' Tagen') + ' würde die Notbremse greifen.'
        : left === 0 ? 'Tag ' + d + ' ohne vollwertige Regierung. Heute würde die Notbremse greifen.'
        : 'Tag ' + d + ' ohne vollwertige Regierung. Die Notbremse hätte vor ' + (-left) + (left === -1 ? ' Tag' : ' Tagen') + ' greifen müssen.',
      attacked: n => n === 0 ? 'Noch von niemandem angegriffen.' : n + '-mal angegriffen.',
      thanksCritique: 'Angekommen. Danke, das hilft.',
      needText: 'Schreiben Sie mindestens einen Satz.',
      tooManyCritique: 'Von dieser Verbindung kam heute schon genug Kritik. Bitte morgen erneut versuchen.',
      count: n => n + ' Beglier',
      split: (r, g) => 'aus ' + r + (r === 1 ? ' Rolle' : ' verschiedenen Rollen') + ' und ' + g + (g === 1 ? ' Region' : ' Regionen') + '. Zusammen eine Flagge.',
      empty: 'Noch keine Beglier. Seien Sie der Erste.',
      demo: 'Beispiel: keine echten Teilnehmer',
      anon: 'Anonym', you: 'Sie',
      pickRole: 'Ihre Rolle', pickRegion: 'Ihre Region',
      needRole: 'Wählen Sie zuerst Ihre Rolle und Ihre Region.',
      needConsent: 'Bitte zuerst das Kästchen ankreuzen, sonst können wir Ihren Hut nicht zeigen.',
      thanks: 'Willkommen am Himmel. Ihr Hut schwebt jetzt mit.',
      already: 'Ihr Hut schwebt schon am Himmel.',
      error: 'Etwas ist schiefgelaufen. Bitte später erneut versuchen.',
      copied: 'Link kopiert.',
      remove: 'Meinen Hut vom Himmel holen',
      removed: 'Ihr Hut ist weg. Sie sind jederzeit wieder willkommen.',
      tooMany: 'Von dieser Verbindung wurden heute schon genug Hüte gesetzt. Bitte morgen erneut versuchen.',
      badName: 'Bitte im Vornamen nur Buchstaben verwenden.',
      botCheck: 'Die Roboterprüfung ist fehlgeschlagen. Bitte erneut versuchen.',
      yes: 'Ja', no: 'Nein',
      answers: n => n + (n === 1 ? ' Antwort' : ' Antworten'),
      few: n => 'noch zu wenige Antworten (' + n + ')',
      pickRegionOpt: 'Möchte ich nicht sagen',
      thanksVote: 'Danke. Ihre Antwort zählt.',
      alreadyVote: 'Sie haben auf diesem Gerät schon geantwortet.',
      retract: 'Meine Antwort zurückziehen',
      retracted: 'Ihre Antwort wurde zurückgezogen.',
      showResults: 'Ergebnisse ohne Antwort anzeigen',
      groups: { flanders: 'Flandern', wallonia: 'Wallonien', brussels: 'Brüssel', east_belgium: 'Ostbelgien', abroad: 'Ausland' }
    }
  }[LANG] || null;

  if (!T) return;

  /* ---------- storage ---------- */
  const API = document.body.dataset.api || '';
  const LS_KEY = 'beglium.participants';
  const ME_KEY = 'beglium.me';
  const TOKEN_KEY = 'beglium.token';
  const MINE_KEY = 'beglium.mine';
  const KEY_KEY = 'beglium.key';         // this hat's signing key for the Hat register: { id, nr, pub, priv }
  const REG_API = API ? '/api/register' : '';

  /* ---------- the hat's key for the Hat register ----------
   * The browser makes an ECDSA P-256 key pair. Only the public half goes to the server
   * (and into the public register); the secret half stays on this device. With it you can
   * later prove that a number is yours (see the register page). */
  const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function makeKey() {
    if (!(window.crypto && crypto.subtle)) return null;
    try {
      const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      return { pub: b64url(await crypto.subtle.exportKey('raw', k.publicKey)), priv: await crypto.subtle.exportKey('jwk', k.privateKey) };
    } catch (e) { return null; }
  }
  function storedKey() { try { return JSON.parse(localStorage.getItem(KEY_KEY) || 'null'); } catch (e) { return null; } }
  // A hat placed before the register existed gets a key on its next visit (once).
  async function linkKey(me) {
    if (!REG_API || !me) return;
    const have = storedKey();
    if (have && have.id === me.id) return;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    const k = await makeKey();
    if (!k) return;
    try {
      const r = await fetch(REG_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: me.id, token, key: k.pub }) });
      if (r.status === 201) {
        localStorage.setItem(KEY_KEY, JSON.stringify({ id: me.id, nr: me.nr, pub: k.pub, priv: k.priv }));
        if (window.begliumKeyLink) window.begliumKeyLink();
      }
      else if (r.status === 409) localStorage.setItem(KEY_KEY, JSON.stringify({ id: me.id, nr: me.nr, elsewhere: true }));
    } catch (e) { /* try again next visit */ }
  }

  async function failure(r) {
    let code = 'error';
    try { code = (await r.json()).error || code; } catch (e) { /* not JSON */ }
    const err = new Error(code); err.status = r.status; err.code = code; return err;
  }

  const Store = {
    async list() {
      if (API) { const r = await fetch(API); if (!r.ok) throw await failure(r); return r.json(); }
      try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (e) { return []; }
    },
    async add(p) {
      if (API) {
        const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ consent: true }, p)) });
        if (!r.ok) throw await failure(r);
        return r.json();
      }
      const all = await Store.list();
      const saved = Object.assign({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t: Date.now(), deleteToken: 'local' }, p);
      all.push(saved);
      localStorage.setItem(LS_KEY, JSON.stringify(all));
      return saved;
    },
    async remove(id, token) {
      if (API) {
        const r = await fetch(API, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, token }) });
        if (!r.ok && r.status !== 404) throw await failure(r);
        return;
      }
      const all = (await Store.list()).filter(p => p.id !== id);
      localStorage.setItem(LS_KEY, JSON.stringify(all));
    }
  };

  /* ---------- helpers ---------- */
  function hash(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    return h1 >>> 0;
  }
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const DEMO = /[?&]demo\b/.test(location.search);
  function demoData(n) {
    const r = rng(1830);
    const roles = Object.keys(ROLES), weights = [22, 30, 12, 12, 9, 9, 6];
    const regions = Object.keys(REGIONS);
    const out = [];
    for (let i = 0; i < n; i++) {
      let x = r() * 100, role = roles[0];
      for (let k = 0; k < roles.length; k++) { x -= weights[k]; if (x <= 0) { role = roles[k]; break; } }
      const pledges = Object.keys(PLEDGES).filter(() => r() < 0.3).join(',');
      out.push({ id: 'demo' + i, nr: i + 1, role, region: regions[Math.floor(r() * regions.length)], pledges });
    }
    return out;
  }

  /* ---------- bot check (Turnstile) ----------
   * Enabled once <body data-turnstile-sitekey="..."> is filled in. Usually
   * invisible; only when in doubt does the visitor get one click to make. */
  const SITEKEY = document.body.dataset.turnstileSitekey || '';
  function addTurnstile(form, beforeEl) {
    if (!SITEKEY) return;
    if (!document.getElementById('cf-turnstile-js')) {
      const s = document.createElement('script');
      s.id = 'cf-turnstile-js'; s.async = true; s.defer = true;
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      document.head.appendChild(s);
    }
    const d = document.createElement('div');
    d.className = 'cf-turnstile';
    d.dataset.sitekey = SITEKEY;
    d.dataset.appearance = 'interaction-only';
    d.dataset.language = LANG;
    d.style.margin = '0 0 12px';
    beforeEl.before(d);
  }
  function turnstileToken(form) {
    const i = form.querySelector('[name="cf-turnstile-response"]');
    return i ? i.value : '';
  }
  function turnstileReset(form) {
    const d = form.querySelector('.cf-turnstile');
    if (d && window.turnstile) try { window.turnstile.reset(d); } catch (e) { /* ignore */ }
  }

  /* ---------- countdown: days without a full government ----------
   * <p id="countdown" data-since="YYYY-MM-DD" data-brake-days="60" data-end="">.
   * Fill in data-end (YYYY-MM-DD) once a new government is sworn in: the line then disappears. */
  (function countdown() {
    const el = document.getElementById('countdown');
    if (!el || el.dataset.end) return;
    const [y, m, d] = el.dataset.since.split('-').map(Number);
    const since = new Date(y, m - 1, d), now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((today - since) / 86400000);
    if (days < 1) return;
    el.textContent = T.countdown(days, Number(el.dataset.brakeDays || 60) - days);
  })();

  /* ---------- critique: attack the proposals ---------- */
  (function critique() {
    const form = document.getElementById('critique-form');
    const API_C = '/api/critique';
    const counters = document.querySelectorAll('.attacked[data-proposal]');
    let counts = null;
    function show() {
      if (!counts) return;
      counters.forEach(c => { c.textContent = T.attacked(counts[c.dataset.proposal] || 0); });
    }
    if (DEMO) { counts = { brake: 37, chamber: 21, choices: 54, general: 12 }; show(); }
    else if (counters.length) fetch(API_C).then(r => r.ok ? r.json() : null).then(d => { counts = d; show(); }).catch(() => {});
    // "Attack this proposal" buttons preselect the proposal in the form.
    document.querySelectorAll('[data-pick]').forEach(a => a.addEventListener('click', () => {
      if (form) form.proposal.value = a.dataset.pick;
      setTimeout(() => form && form.text.focus({ preventScroll: true }), 400);
    }));
    if (!form) return;
    const msg = form.querySelector('.formmsg');
    addTurnstile(form, form.querySelector('button[type=submit]'));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const text = form.text.value.trim(), proposal = form.proposal.value;
      if (text.length < 10) { msg.textContent = T.needText; return; }
      try {
        if (!DEMO) {
          const r = await fetch(API_C, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ proposal, text, turnstile: turnstileToken(form) }) });
          if (!r.ok) { const err = await failure(r); turnstileReset(form); throw err; }
        }
        form.text.value = '';
        msg.textContent = T.thanksCritique;
        if (counts) { counts[proposal] = (counts[proposal] || 0) + 1; show(); }
      } catch (err) {
        msg.textContent = err.status === 429 ? T.tooManyCritique : err.code === 'bot_check' ? T.botCheck : T.error;
      }
    });
  })();

  /* ---------- citizen poll ---------- */
  (function poll() {
    const form = document.getElementById('poll-form');
    const out = document.getElementById('poll-results');
    if (!form || !out) return;
    const POLL_API = document.body.dataset.pollApi || '';
    const VOTE_KEY = 'beglium.vote.sire-brake-in-law'; // one key per question
    const msg = form.querySelector('.formmsg');
    const regSel = form.querySelector('[name=region]');
    regSel.add(new Option(T.pickRegionOpt, ''));
    Object.keys(REGIONS).forEach(k => regSel.add(new Option(REGIONS[k][LANG], k)));
    addTurnstile(form, form.querySelector('.answers'));

    const MIN_N = 20; // smaller groups are not shown as a percentage
    let data = null;

    function bar(yes, no) {
      const n = yes + no, pct = n ? Math.round(100 * yes / n) : 0;
      const wrap = document.createElement('div'); wrap.className = 'pbar';
      const y = document.createElement('i'); y.className = 'y'; y.style.width = pct + '%';
      wrap.appendChild(y);
      return [wrap, pct];
    }

    function render() {
      if (!data) return;
      out.innerHTML = '';
      const head = document.createElement('div'); head.className = 'ptotal';
      const [b, pct] = bar(data.yes, data.no);
      const lbl = document.createElement('p');
      lbl.textContent = data.total
        ? T.yes + ' ' + pct + '% · ' + T.no + ' ' + (100 - pct) + '% · ' + T.answers(data.total)
        : T.answers(0);
      head.append(lbl, b); out.appendChild(head);
      const rows = document.createElement('div'); rows.className = 'pgroups';
      ['flanders', 'wallonia', 'brussels', 'east_belgium', 'abroad'].forEach(g => {
        const gd = data.groups[g] || { yes: 0, no: 0 }, n = gd.yes + gd.no;
        const row = document.createElement('div'); row.className = 'prow';
        const name = document.createElement('span'); name.textContent = T.groups[g];
        const val = document.createElement('span'); val.className = 'pval';
        if (n >= MIN_N) {
          const [gb, gp] = bar(gd.yes, gd.no);
          val.textContent = T.yes + ' ' + gp + '% · ' + n;
          row.append(name, gb, val);
        } else {
          val.textContent = T.few(n);
          const empty = document.createElement('div'); empty.className = 'pbar empty';
          row.append(name, empty, val);
        }
        rows.appendChild(row);
      });
      out.appendChild(rows);
      out.hidden = false;
      showLink.hidden = true;
    }

    async function load() {
      if (DEMO) {
        data = { total: 1268, yes: 802, no: 466, groups: { flanders: { yes: 431, no: 251 }, wallonia: { yes: 238, no: 140 }, brussels: { yes: 104, no: 58 }, east_belgium: { yes: 12, no: 6 }, abroad: { yes: 17, no: 11 } } };
        const d = document.createElement('p'); d.className = 'demo-inline'; d.textContent = T.demo;
        out.before(d);
        return;
      }
      if (!POLL_API) return;
      try { const r = await fetch(POLL_API); if (r.ok) data = await r.json(); } catch (e) { /* offline */ }
    }

    const showLink = document.createElement('button');
    showLink.type = 'button'; showLink.className = 'linkish'; showLink.textContent = T.showResults;
    showLink.addEventListener('click', render);
    form.after(showLink);

    const retract = document.createElement('button');
    retract.type = 'button'; retract.className = 'linkish'; retract.textContent = T.retract; retract.hidden = true;
    msg.after(retract);

    function mine() { try { return JSON.parse(localStorage.getItem(VOTE_KEY) || 'null'); } catch (e) { return null; } }

    retract.addEventListener('click', async () => {
      const v = mine(); if (!v) return;
      try {
        if (POLL_API && !DEMO) {
          const r = await fetch(POLL_API, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: v.id, token: v.token }) });
          if (!r.ok && r.status !== 404) throw new Error(r.status);
        }
        if (data) { data[v.answer]--; data.total--; const g = v.group || 'unknown'; if (data.groups[g]) data.groups[g][v.answer]--; }
        localStorage.removeItem(VOTE_KEY);
        retract.hidden = true; msg.textContent = T.retracted; render();
      } catch (e) { msg.textContent = T.error; }
    });

    const GROUP = { antwerp: 'flanders', limburg: 'flanders', east_flanders: 'flanders', west_flanders: 'flanders', flemish_brabant: 'flanders', walloon_brabant: 'wallonia', hainaut: 'wallonia', liege: 'wallonia', luxembourg: 'wallonia', namur: 'wallonia', brussels: 'brussels', east_belgium: 'east_belgium', abroad: 'abroad' };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const answer = e.submitter && e.submitter.value;
      if (answer !== 'yes' && answer !== 'no') return;
      if (mine()) { msg.textContent = T.alreadyVote; render(); return; }
      const region = regSel.value;
      try {
        let saved = { id: 'demo', deleteToken: '' };
        if (POLL_API && !DEMO) {
          const r = await fetch(POLL_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer, region, turnstile: turnstileToken(form) }) });
          if (!r.ok) { const err = await failure(r); turnstileReset(form); throw err; }
          saved = await r.json();
        }
        const group = GROUP[region] || 'unknown';
        localStorage.setItem(VOTE_KEY, JSON.stringify({ id: saved.id, token: saved.deleteToken, answer, group }));
        if (data) { data[answer]++; data.total++; if (data.groups[group]) data.groups[group][answer]++; }
        msg.textContent = T.thanksVote; retract.hidden = false; render();
      } catch (err) {
        msg.textContent = err.status === 429 ? T.tooMany : err.code === 'bot_check' ? T.botCheck : T.error;
      }
    });

    load().then(() => {
      if (mine()) { retract.hidden = false; render(); }
    });
  })();

  /* ---------- the sky ---------- */
  const box = document.getElementById('sky');
  if (!box) return;
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const tip = box.querySelector('.tip');
  const countEl = box.querySelector('.count');
  const legendEl = document.getElementById('legend');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let people = [], hats = [], links = [], meId = localStorage.getItem(ME_KEY);
  let W = 0, H = 0, hover = null;

  if (DEMO) {
    const d = document.createElement('div');
    d.className = 'demo'; d.textContent = T.demo; box.appendChild(d);
  }

  function layout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = box.clientWidth; H = box.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const size = people.length > 600 ? 10 : people.length > 200 ? 13 : 17;
    // Everyone forms the flag together: hats are dealt in turn into three bands
    // (black, yellow, red), whatever their role. The more hats, the clearer the flag.
    const bandW = (W - 40) / 3;
    hats = people.map((p, i) => {
      const r = rng(hash(p.id));
      const band = i % 3;
      return { p, band, color: FLAG[band], gold: p.nr > 0 && p.nr <= FOUNDING, x: 20 + band * bandW + 12 + r() * (bandW - 24), y: 92 + r() * (H - 118), ph: r() * Math.PI * 2, s: p.id === meId ? size * 1.7 : size };
    });
    // Every hat gets a line to the nearest hat with a *different* role:
    // those who differ get connected. A grid keeps it fast.
    links = [];
    const cell = 90, grid = new Map();
    hats.forEach((h, i) => {
      const k = Math.floor(h.x / cell) + ',' + Math.floor(h.y / cell);
      if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
    });
    hats.forEach((h, i) => {
      const cx = Math.floor(h.x / cell), cy = Math.floor(h.y / cell);
      let best = -1, bd = Infinity;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        (grid.get((cx + dx) + ',' + (cy + dy)) || []).forEach(j => {
          if (j === i || hats[j].p.role === h.p.role) return;
          const d = (hats[j].x - h.x) ** 2 + (hats[j].y - h.y) ** 2;
          if (d < bd) { bd = d; best = j; }
        });
      }
      if (best >= 0) links.push([i, best]);
    });
  }

  function pos(h, t) {
    return reduce ? [h.x, h.y] : [h.x + Math.sin(t / 2400 + h.ph) * 3, h.y + Math.cos(t / 1900 + h.ph) * 4];
  }

  function drawHat(x, y, s, color, isMe, isHover, gold) {
    ctx.save(); ctx.translate(x, y);
    const k = s / 20;
    ctx.scale(k, k);
    ctx.beginPath(); ctx.ellipse(0, 6, 19, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.bezierCurveTo(-12, -12, -7, -16, 0, -16); ctx.bezierCurveTo(7, -16, 12, -12, 12, 6); ctx.closePath();
    ctx.fill();
    if (gold) {
      ctx.fillStyle = GOLD; ctx.fillRect(-11.6, -1, 23.2, 4.5);
      if (color === '#f6c700') { ctx.lineWidth = 0.8; ctx.strokeStyle = '#111'; ctx.strokeRect(-11.6, -1, 23.2, 4.5); }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(-11.6, 0, 23.2, 3);
    }
    if (color === '#f6c700' || isHover || isMe) {
      ctx.lineWidth = isMe || isHover ? 2.2 : 1.2; ctx.strokeStyle = '#111';
      ctx.beginPath(); ctx.ellipse(0, 6, 19, 4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 6); ctx.bezierCurveTo(-12, -12, -7, -16, 0, -16); ctx.bezierCurveTo(7, -16, 12, -12, 12, 6); ctx.stroke();
    }
    ctx.restore();
  }

  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    // a faint tricolour in the sky, so the flag is there even before the hats are
    const bw = (W - 40) / 3;
    ['rgba(17,17,17,.07)', 'rgba(246,199,0,.13)', 'rgba(215,38,43,.09)'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(20 + i * bw, 0, bw, H); });
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
    ctx.beginPath();
    links.forEach(([a, b]) => {
      const pa = pos(hats[a], t), pb = pos(hats[b], t);
      ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]);
    });
    ctx.stroke();
    hats.forEach(h => {
      const [x, y] = pos(h, t);
      h.cx = x; h.cy = y;
      drawHat(x, y, h.s, h.color, h.p.id === meId, h === hover, h.gold);
      if (h.p.id === meId) {
        ctx.font = '700 22px Caveat, "Segoe Print", cursive'; ctx.fillStyle = '#d7262b'; ctx.textAlign = 'center';
        ctx.fillText(T.you, x, y - h.s * 1.1);
      }
    });
    if (!reduce) requestAnimationFrame(frame);
  }

  function updateCounts() {
    const c = {}; Object.keys(ROLES).forEach(k => c[k] = 0);
    people.forEach(p => { if (c[p.role] !== undefined) c[p.role]++; });
    countEl.innerHTML = '';
    const n = people.length;
    countEl.append(!n ? T.empty : n < FEW ? T.first(n) : T.count(n));
    if (n && n < FEW) {
      const s = document.createElement('small'); s.textContent = T.firstSub; countEl.appendChild(s);
    } else if (n) {
      const s = document.createElement('small');
      s.textContent = T.split(Object.keys(c).filter(k => c[k] > 0).length, new Set(people.map(p => p.region)).size);
      countEl.appendChild(s);
    }
    const pc = document.getElementById('pledgecount');
    if (pc) {
      const tally = {}; Object.keys(PLEDGES).forEach(k => tally[k] = 0);
      people.forEach(p => String(p.pledges || '').split(',').forEach(k => { if (k in tally) tally[k]++; }));
      const parts = Object.keys(tally).filter(k => tally[k] > 0).map(k => tally[k] + ' ' + PLEDGES[k][LANG](tally[k]));
      pc.innerHTML = '';
      if (parts.length) {
        const b = document.createElement('strong'); b.textContent = T.doing + ' ';
        pc.append(b, parts.join(' · '));
      }
    }
    if (legendEl) {
      legendEl.innerHTML = '';
      Object.keys(ROLES).forEach(k => {
        const span = document.createElement('span');
        span.append(ROLES[k][LANG] + ' (' + c[k] + ')');
        legendEl.appendChild(span);
      });
    }
  }

  // In the hero: how many golden bands are still to be had (numbers are never reused).
  // Golden bands left: 100 minus the highest number ever given out. A removed number
  // is never given out again, so its band does not come back. `issued` comes from /api/vote.
  let issued = 0;
  window.begliumIssued = n => { issued = Math.max(issued, n || 0); updateGold(); };
  function updateGold() {
    const el = document.getElementById('gold-left');
    if (!el || DEMO) return;
    const left = FOUNDING - Math.max(issued, people.reduce((m, p) => Math.max(m, p.nr || 0), 0));
    el.hidden = left <= 0;
    if (left > 0) el.textContent = T.goldLeft(left);
  }

  function refresh() { layout(); updateCounts(); updateGold(); if (reduce) frame(0); }

  canvas.addEventListener('mousemove', e => {
    const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    let best = null, bd = 18 * 18;
    hats.forEach(h => { const d = (h.cx - mx) ** 2 + (h.cy - my) ** 2; if (d < bd) { bd = d; best = h; } });
    hover = best;
    if (best) {
      const p = best.p;
      tip.textContent = (p.nr ? T.nr(p.nr) + (p.nr <= FOUNDING ? ' (' + T.founding + ')' : '') + ' · ' : '') +
        (ROLES[p.role] ? ROLES[p.role][LANG] : '') + ' · ' + (REGIONS[p.region] ? REGIONS[p.region][LANG] : '');
      tip.style.left = best.cx + 'px'; tip.style.top = (best.cy - best.s) + 'px'; tip.style.display = 'block';
    } else tip.style.display = 'none';
    if (reduce) frame(0);
  });
  canvas.addEventListener('mouseleave', () => { hover = null; tip.style.display = 'none'; if (reduce) frame(0); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(refresh, 150); });

  /* ---------- join form ---------- */
  const form = document.getElementById('join-form');
  if (form) {
    const roleSel = form.querySelector('[name=role]'), regSel = form.querySelector('[name=region]');
    roleSel.add(new Option(T.pickRole, ''));
    Object.keys(ROLES).forEach(k => roleSel.add(new Option(ROLES[k][LANG], k)));
    regSel.add(new Option(T.pickRegion, ''));
    Object.keys(REGIONS).forEach(k => regSel.add(new Option(REGIONS[k][LANG], k)));
    const msg = form.querySelector('.formmsg');
    addTurnstile(form, form.querySelector('button[type=submit]'));

    // Button to remove your own hat (only on the device that placed it).
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.textContent = T.remove;
    removeBtn.style.cssText = 'background:none;border:0;padding:0;margin-top:12px;font:15px var(--sans);color:var(--muted);text-decoration:underline;cursor:pointer';
    removeBtn.hidden = true;
    msg.after(removeBtn);
    const after = document.getElementById('afterjoin');
    // "Save your hat key": a separate file with the secret key, never inside the shared image.
    const keyDl = document.getElementById('key-dl');
    let keyUrl = null;
    window.begliumKeyLink = () => {
      if (!keyDl) return;
      const k = storedKey();
      const ok = !!(k && k.priv && k.pub && k.id === meId && people.some(p => p.id === meId));
      keyDl.parentElement.hidden = !ok;
      if (!ok) return;
      if (keyUrl) URL.revokeObjectURL(keyUrl);
      const file = JSON.stringify({ type: 'beglium-hatkey', v: 1, nr: k.nr, pub: k.pub, priv: k.priv }, null, 1);
      keyUrl = URL.createObjectURL(new Blob([file], { type: 'application/json' }));
      keyDl.href = keyUrl;
      keyDl.download = 'beglium-hat-' + k.nr + '.json';
    };
    form.syncRemove = () => {
      const has = !!(meId && people.some(p => p.id === meId));
      window.begliumKeyLink();
      removeBtn.hidden = !has;
      if (after) after.hidden = !has;
      if (has && window.begliumCard) window.begliumCard();
      if (window.begliumVote) window.begliumVote();
    };

    removeBtn.addEventListener('click', async () => {
      try {
        await Store.remove(meId, localStorage.getItem(TOKEN_KEY) || '');
        const gone = people.find(p => p.id === meId);
        people = people.filter(p => p.id !== meId);
        meId = null; localStorage.removeItem(ME_KEY); localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(MINE_KEY); localStorage.removeItem(KEY_KEY);
        Object.keys(localStorage).filter(k => k.startsWith('beglium.hatvote.')).forEach(k => localStorage.removeItem(k)); // the hat's votes went with it
        refresh(); form.syncRemove();
        msg.textContent = T.removed;
        if (window.begliumMilestone) window.begliumMilestone(-1, gone && gone.region);
      } catch (err) { msg.textContent = T.error; }
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (meId && people.some(p => p.id === meId)) { msg.textContent = T.already; return; }
      const role = roleSel.value, region = regSel.value;
      if (!role || !region) { msg.textContent = T.needRole; return; }
      if (!form.querySelector('[name=consent]').checked) { msg.textContent = T.needConsent; return; }
      try {
        const pledges = [...form.querySelectorAll('[name=pledge]:checked')].map(i => i.value);
        const key = await makeKey();
        const saved = await Store.add(Object.assign({ role, region, pledges, turnstile: turnstileToken(form) }, key ? { key: key.pub } : {}));
        const nr = saved.nr || (people.reduce((m, p) => Math.max(m, p.nr || 0), 0) + 1);
        if (key) localStorage.setItem(KEY_KEY, JSON.stringify({ id: saved.id, nr, pub: key.pub, priv: key.priv }));
        const rec = { id: saved.id, nr, role: saved.role, region: saved.region, pledges: Array.isArray(saved.pledges) ? saved.pledges.join(',') : (saved.pledges || pledges.join(',')) };
        meId = saved.id; localStorage.setItem(ME_KEY, meId);
        if (saved.deleteToken) localStorage.setItem(TOKEN_KEY, saved.deleteToken);
        localStorage.setItem(MINE_KEY, JSON.stringify(Object.assign({ t: Date.now() }, rec)));
        people.push(rec);
        refresh(); form.syncRemove();
        if (window.begliumMilestone) window.begliumMilestone(+1, region);
        msg.textContent = T.welcome(nr) + (nr <= FOUNDING ? T.welcomeFounding : '');
        // Show the welcome, with your own image to share right below it (on a phone the sky is far above).
        msg.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        turnstileReset(form);
        msg.textContent = err.status === 429 ? T.tooMany : err.code === 'invalid_name' ? T.badName : err.code === 'bot_check' ? T.botCheck : T.error;
      }
    });
  }

  /* ---------- share ---------- */
  const share = document.getElementById('share');
  if (share) share.addEventListener('click', async () => {
    try {
      if (navigator.share) { await navigator.share({ title: document.title, url: location.href.split('?')[0] }); return; }
      await navigator.clipboard.writeText(location.href.split('?')[0]);
      share.nextElementSibling.textContent = T.copied;
    } catch (e) { /* user cancelled */ }
  });

  /* ---------- your own Begl image ----------
   * Drawn on this device with a canvas: nothing is sent to the server.
   * Square (1080 x 1080), so it fits WhatsApp, Instagram, Facebook and LinkedIn. */
  const shareMe = document.getElementById('share-me');
  const cardImg = document.getElementById('card-img');
  const cardDl = document.getElementById('card-dl');
  const cardDetails = document.getElementById('card-details');
  let cardBlob = null;

  function cardHat(c, x, y, k, gold) {
    c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = '#111';
    c.beginPath(); c.ellipse(0, 6, 19, 4, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(-12, 6); c.bezierCurveTo(-12, -12, -7, -16, 0, -16); c.bezierCurveTo(7, -16, 12, -12, 12, 6); c.closePath(); c.fill();
    if (gold) { c.fillStyle = GOLD; c.fillRect(-11.6, -0.6, 23.2, 3.6); }
    else { ['#111', '#f6c700', '#d7262b'].forEach((col, i) => { c.fillStyle = col; c.fillRect(-11.6 + i * 23.2 / 3, -0.6, 23.2 / 3, 3.6); }); }
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-11.6, -1.1, 23.2, 0.5); c.fillRect(-11.6, 3.0, 23.2, 0.5);
    c.restore();
  }

  function cardCloud(c, x, y, w) {
    c.fillStyle = 'rgba(255,255,255,.92)';
    c.beginPath(); c.roundRect(x, y, w, w * 0.28, w * 0.14); c.fill();
    c.beginPath(); c.arc(x + w * 0.32, y + w * 0.02, w * 0.2, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + w * 0.6, y + w * 0.06, w * 0.15, 0, Math.PI * 2); c.fill();
  }

  function fitFont(c, text, weight, family, size, maxW) {
    do { c.font = weight + ' ' + size + 'px ' + family; size -= 2; } while (c.measureText(text).width > maxW && size > 12);
  }

  async function drawCard(me, details) {
    try {
      await Promise.all(['400 100px "Abril Fatface"', '700 60px Caveat', '400 40px "Source Serif 4"', '600 40px "Source Serif 4"'].map(f => document.fonts.load(f)));
    } catch (e) { /* fall back to system fonts */ }
    const S = 1080, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
    const c = cv.getContext('2d');
    const sky = c.createLinearGradient(0, 0, 0, S); sky.addColorStop(0, '#6f9fd0'); sky.addColorStop(1, '#c9dff2');
    c.fillStyle = sky; c.fillRect(0, 0, S, S);
    cardCloud(c, 60, 140, 230); cardCloud(c, 830, 190, 200); cardCloud(c, 70, 690, 150);
    const founding = me.nr <= FOUNDING;
    cardHat(c, S / 2, 320, 15, founding);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#d7262b'; c.font = '700 66px Caveat, "Segoe Print", cursive';
    c.fillText(T.cardIam, S / 2, 545);
    c.fillStyle = '#111'; fitFont(c, T.cardNr(me.nr), '400', '"Abril Fatface", Georgia, serif', 132, 960);
    c.fillText(T.cardNr(me.nr), S / 2, 675);
    let y = 675;
    if (founding) {
      c.fillStyle = '#8a6400'; c.font = '700 52px Caveat, "Segoe Print", cursive';
      y += 72; c.fillText(T.cardFounding, S / 2, y);
    }
    if (details) {
      c.fillStyle = '#1a1a1a'; c.font = '400 38px "Source Serif 4", Georgia, serif';
      y += 62; c.fillText((ROLES[me.role] ? ROLES[me.role][LANG] : '') + ' · ' + (REGIONS[me.region] ? REGIONS[me.region][LANG] : ''), S / 2, y);
    }
    c.fillStyle = '#1a1a1a'; fitFont(c, T.cardSlogan, '600', '"Source Serif 4", Georgia, serif', 48, 960);
    c.fillText(T.cardSlogan, S / 2, 905);
    fitFont(c, T.cardJoin, '400', '"Source Serif 4", Georgia, serif', 36, 960); c.fillText(T.cardJoin, S / 2, 962);
    c.fillStyle = '#d7262b'; c.font = '700 46px system-ui, "Segoe UI", sans-serif'; c.fillText('beglium.be', S / 2, 1022);
    ['#111', '#f6c700', '#d7262b'].forEach((col, i) => { c.fillStyle = col; c.fillRect(i * S / 3, S - 26, S / 3 + 1, 26); });
    return new Promise(res => cv.toBlob(res, 'image/png'));
  }

  async function renderCard() {
    const me = people.find(p => p.id === meId);
    if (!cardImg || !me || !me.nr) return;
    cardBlob = await drawCard(me, cardDetails && cardDetails.checked);
    if (!cardBlob) return;
    if (cardImg.dataset.url) URL.revokeObjectURL(cardImg.dataset.url);
    const url = URL.createObjectURL(cardBlob);
    cardImg.src = url; cardImg.dataset.url = url; cardImg.alt = T.cardAlt(me.nr);
    if (cardDl) { cardDl.href = url; cardDl.download = T.cardFile + '-' + me.nr + '.png'; }
  }
  window.begliumCard = renderCard;
  if (cardDetails) cardDetails.addEventListener('change', renderCard);

  if (shareMe) shareMe.addEventListener('click', async () => {
    const me = people.find(p => p.id === meId);
    if (!me || !me.nr) return;
    const note = shareMe.parentElement.querySelector('.copied');
    const url = location.origin + '/' + LANG + '/';
    const text = T.shareMe(me.nr);
    try {
      if (!cardBlob) await renderCard();
      const file = cardBlob ? new File([cardBlob], T.cardFile + '-' + me.nr + '.png', { type: 'image/png' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: text + ' ' + url });
        return;
      }
      if (navigator.share) { await navigator.share({ title: document.title, text, url }); return; }
      await navigator.clipboard.writeText(text + ' ' + url);
      if (note) note.textContent = T.copied;
    } catch (e) { /* user cancelled */ }
  });

  /* ---------- milestones and the Begliers' vote ----------
   * GET /api/vote gives the milestone status and, once milestone 1 is reached, the question.
   * A hat votes with the token it got when it was placed. ?demo shows a reached milestone
   * and a sample vote, clearly marked as an example. */
  (function milestones() {
    const wrap = document.getElementById('milestones');
    if (!wrap) return;
    const VOTE_API = API ? '/api/vote' : '';
    const bar = wrap.querySelector('#ms1 .ms-bar i');
    const countP = wrap.querySelector('#ms1 .ms-count');
    const ms1 = wrap.querySelector('#ms1'), ms2 = wrap.querySelector('#ms2');
    const vform = document.getElementById('vote-form');
    let st = null;

    function gewestLine(m) {
      return ['flanders', 'wallonia', 'brussels'].map(g => T.groups[g] + ' ' + m.gewesten[g] + (m.reached ? '' : '/' + m.perGewest)).join(' · ');
    }

    function renderMilestone() {
      const m = st.milestone;
      const pct = Math.round(100 * Math.min(1, m.total / m.target));
      bar.style.width = (m.reached ? 100 : Math.min(99, pct)) + '%';
      // hats from abroad count for the total, not for a region: show them, so the numbers add up
      const abroad = m.total - ['flanders', 'wallonia', 'brussels'].reduce((a, g) => a + m.gewesten[g], 0);
      countP.textContent = (m.reached ? T.msReached + ' ' + T.count(m.total) : T.msCount(m.total, m.target)) + ' · ' + gewestLine(m) + (abroad > 0 ? ' · ' + T.groups.abroad + ' ' + abroad : '');
      ms1.classList.toggle('done', m.reached);
      if (m.reached) {
        ms2.classList.remove('locked');
        const tag = ms2.querySelector('.ms-tag');
        if (tag && !tag.dataset.unlocked) { tag.dataset.unlocked = '1'; tag.querySelector('.lock').textContent = '🔓'; tag.querySelector('.sr').textContent = T.unlocked; }
      }
    }

    const MYVOTE = q => 'beglium.hatvote.' + q;

    function renderVote() {
      const v = st.vote;
      if (!v || !v.open || !vform) { if (vform) vform.hidden = true; return; }
      ms2.classList.remove('locked');
      const mine = localStorage.getItem(MYVOTE(v.id));
      const hasHat = !!(meId && people.some(p => p.id === meId));
      const total = Object.values(v.counts).reduce((a, b) => a + b, 0);
      vform.innerHTML = '';
      const h = document.createElement('h4'); h.textContent = T.voteTitle; vform.appendChild(h);
      if (DEMO) { const d = document.createElement('p'); d.className = 'demo-inline'; d.textContent = T.demo; vform.appendChild(d); }
      v.options.forEach(o => {
        const n = v.counts[o.id] || 0, pc = total ? Math.round(100 * n / total) : 0;
        const lab = document.createElement('label'); lab.className = 'vopt';
        const inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'choice'; inp.value = o.id; inp.checked = mine === o.id; inp.disabled = !hasHat;
        const txt = document.createElement('span'); txt.className = 'vtxt'; txt.textContent = o[LANG] || o.nl;
        const meter = document.createElement('span'); meter.className = 'vbar'; const fill = document.createElement('i'); fill.style.width = pc + '%'; meter.appendChild(fill);
        const num = document.createElement('span'); num.className = 'vnum'; num.textContent = T.votes(n) + (mine === o.id ? ' · ' + T.voteMine : '');
        lab.append(inp, txt, meter, num);
        vform.appendChild(lab);
      });
      const btn = document.createElement('button'); btn.className = 'btn small'; btn.type = 'submit'; btn.textContent = T.voteBtn; btn.disabled = !hasHat;
      const msg = document.createElement('p'); msg.className = 'formmsg'; msg.setAttribute('aria-live', 'polite');
      if (!hasHat) msg.textContent = T.voteNeedHat;
      vform.append(btn, msg);
      vform.hidden = false;
    }

    function render() { if (!st) return; renderMilestone(); renderVote(); }
    window.begliumVote = render;
    // keep the bar in step when this visitor joins or leaves (the API is cached for 30 s)
    window.begliumMilestone = (delta, region) => {
      if (!st) return;
      const m = st.milestone;
      m.total = Math.max(0, m.total + delta);
      const GEW = { antwerp: 'flanders', limburg: 'flanders', east_flanders: 'flanders', west_flanders: 'flanders', flemish_brabant: 'flanders', brussels: 'brussels', walloon_brabant: 'wallonia', hainaut: 'wallonia', liege: 'wallonia', luxembourg: 'wallonia', namur: 'wallonia', east_belgium: 'wallonia' };
      if (GEW[region]) m.gewesten[GEW[region]] = Math.max(0, m.gewesten[GEW[region]] + delta);
      render();
    };

    if (vform) vform.addEventListener('submit', async e => {
      e.preventDefault();
      const v = st && st.vote; if (!v) return;
      const msg = vform.querySelector('.formmsg');
      const pick = vform.querySelector('input[name=choice]:checked');
      if (!pick) { msg.textContent = T.votePick; return; }
      const prev = localStorage.getItem(MYVOTE(v.id));
      try {
        if (VOTE_API && !DEMO) {
          const r = await fetch(VOTE_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hat: meId, token: localStorage.getItem(TOKEN_KEY) || '', choice: pick.value }) });
          if (!r.ok) throw await failure(r);
        }
        if (prev && v.counts[prev] > 0) v.counts[prev]--;
        v.counts[pick.value] = (v.counts[pick.value] || 0) + 1;
        localStorage.setItem(MYVOTE(v.id), pick.value);
        renderVote();
        vform.querySelector('.formmsg').textContent = T.voteThanks;
      } catch (err) { msg.textContent = err.code === 'no_hat' ? T.voteNeedHat : T.error; }
    });

    (async () => {
      if (DEMO) {
        st = { milestone: { target: 100, perGewest: 10, total: 400, gewesten: { flanders: 212, wallonia: 131, brussels: 41 }, reached: true },
          vote: { id: 'demo', open: true, counts: { a: 143, b: 97, c: 61 }, options: [
            { id: 'a', nl: 'Voorbeeldoptie A', fr: 'Option d\'exemple A', de: 'Beispieloption A' },
            { id: 'b', nl: 'Voorbeeldoptie B', fr: 'Option d\'exemple B', de: 'Beispieloption B' },
            { id: 'c', nl: 'Voorbeeldoptie C', fr: 'Option d\'exemple C', de: 'Beispieloption C' }] } };
      } else if (VOTE_API) {
        try { const r = await fetch(VOTE_API); if (r.ok) st = await r.json(); } catch (e) { /* offline */ }
        if (st && st.milestone && window.begliumIssued) window.begliumIssued(st.milestone.issued);
      }
      if (!st) { wrap.hidden = true; return; }
      render();
    })();
  })();

  /* ---------- copy buttons (e.g. the letter to MPs) ---------- */
  document.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const src = document.getElementById(btn.dataset.copy);
    if (!src) return;
    const note = btn.nextElementSibling;
    try { await navigator.clipboard.writeText(src.value || src.textContent); }
    catch (e) { src.focus(); src.select(); try { document.execCommand('copy'); } catch (e2) { /* ignore */ } }
    if (note) note.textContent = T.copiedLetter;
  }));

  /* ---------- start ---------- */
  (async () => {
    let loaded = false;
    try { people = DEMO ? demoData(400) : await Store.list(); loaded = true; } catch (e) { people = []; }
    // The list is cached for 30 s. Just placed? Then show your own hat already.
    // Missing from the list for a while? Then it was removed.
    if (!DEMO && loaded && meId && !people.some(p => p.id === meId)) {
      let mineRec = null;
      try { mineRec = JSON.parse(localStorage.getItem(MINE_KEY) || 'null'); } catch (e) { /* ignore */ }
      if (mineRec && mineRec.id === meId && Date.now() - mineRec.t < 5 * 60 * 1000) {
        people.push({ id: mineRec.id, nr: mineRec.nr, role: mineRec.role, region: mineRec.region, pledges: mineRec.pledges || '' });
      } else {
        meId = null; localStorage.removeItem(ME_KEY); localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(MINE_KEY); localStorage.removeItem(KEY_KEY);
      }
    }
    refresh();
    if (!DEMO && loaded && meId) linkKey(people.find(p => p.id === meId));
    if (form && form.syncRemove) form.syncRemove();
    if (!reduce) requestAnimationFrame(frame);
  })();
})();
