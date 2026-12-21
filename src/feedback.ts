/* Trang góp ý cộng đồng & lộ trình phát triển (feedback.html, FEAT-08).
   - Ai cũng gửi được (không cần vào phòng): loại (bug / feature / improve / general), tiêu đề, nội dung, tên (tuỳ chọn).
   - Ai cũng xem, tìm, lọc theo loại / trạng thái, sắp xếp, mở chi tiết và bình chọn (1 phiếu / thiết bị: localStorage santa-voter).
   - Lộ trình: mỗi trạng thái một cột. Trạng thái + lời đáp do người kiểm duyệt đặt (mật khẩu trang quản trị, window.ADMIN_HASH).
   Dữ liệu: ideas/<key> = {type, title, body, name?, by, lang, t, status, sAt?, reply?, votes: {<voter>: true}, hist: {<k>: {s, at}}}
   Ngôn ngữ: dùng chung localStorage santa-lang với trò chơi; chữ của trang này nằm ở đây (D), không ở js/i18n.js. */
(function () {
  const TYPES = ['bug', 'feature', 'improve', 'general'];
  const STATUSES = ['submitted', 'review', 'planned', 'progress', 'testing', 'done', 'rejected'];
  const FLOW = STATUSES.slice(0, 6); // thanh tiến độ (Rejected đứng riêng)
  const ICON = {
    bug: '🐞',
    feature: '💡',
    improve: '🛠️',
    general: '💬',
    submitted: '📮',
    review: '🔍',
    planned: '🗓️',
    progress: '🔨',
    testing: '🧪',
    done: '✅',
    rejected: '🚫',
  };
  const SEND_GAP = 30e3; // chống gửi liên tục

  const D = {
    en: {
      title: '💡 Ideas & Roadmap',
      sub: 'Found a bug or have an idea? Tell us! Vote for the ideas you like and see what we are building next.',
      backGame: '🎅 Back to the game',
      shipped: '✨ New in the game',
      tabList: '🗣️ All ideas',
      tabMap: '🗺️ Roadmap',
      tabNew: '✍️ Share an idea',
      searchPh: '🔍 Search ideas…',
      allTypes: 'All',
      mine: '🙋 Mine',
      allStatus: 'Every status',
      sortNew: '🕒 Newest first',
      sortVotes: '👍 Most votes',
      sortUpd: '🔄 Recently updated',
      t_bug: 'Bug',
      t_feature: 'New feature',
      t_improve: 'Improvement',
      t_general: 'General feedback',
      h_bug: 'Something is broken',
      h_feature: 'An idea for something new',
      h_improve: 'Make something better',
      h_general: 'Anything else',
      s_submitted: 'Submitted',
      s_review: 'Under review',
      s_planned: 'Planned',
      s_progress: 'In progress',
      s_testing: 'Testing',
      s_done: 'Done',
      s_rejected: 'Rejected',
      d_submitted: 'New, not looked at yet',
      d_review: 'We are thinking about it',
      d_planned: 'It is on our list',
      d_progress: 'We are building it',
      d_testing: 'Almost ready, we are trying it out',
      d_done: 'Ready to play!',
      d_rejected: 'We will not do this one',
      count: '{n} ideas',
      count1: '1 idea',
      empty: 'No ideas here yet. Be the first! ✍️',
      noMatch: 'Nothing found. Try other words or filters.',
      vote: 'Vote for this idea',
      voted: 'You voted. Tap again to take it back.',
      votes: '{n} votes',
      votes1: '1 vote',
      fType: '1️⃣ What is it about?',
      fTitle: '2️⃣ Title',
      fTitlePh: 'Short and clear, e.g. “Bigger crayons on phones”',
      fBody: '3️⃣ Tell us more',
      fBodyPh: 'Describe your idea. Why would it be fun or useful?',
      fBodyPhBug: 'What happened? What did you expect? Which game and which device (iPad, phone, laptop)?',
      fName: '4️⃣ Your name (optional)',
      fNamePh: 'e.g. Minh, Lilly’s mum',
      fSend: '📨 Send',
      fSent: '🎉 Thank you! Your idea is on the list now.',
      fNeedType: 'Pick what it is about first. ☝️',
      fNeedTitle: 'Please write a title (at least 3 letters).',
      fWait: 'Please wait a moment before sending again.',
      fErr: 'Could not send. Check the internet and try again.',
      similar: '👀 Maybe someone already said it? Vote for it instead:',
      by: 'by {name}',
      anon: 'someone',
      progress: 'Progress',
      reply: '💌 Reply from the team',
      hist: '📜 History',
      share: '🔗 Copy link',
      copied: 'Link copied! ✓',
      close: 'Close',
      rejected: 'The team decided not to do this one.',
      rejShow: '🚫 Show rejected ({n})',
      rejHide: '🚫 Hide rejected',
      mapEmpty: 'Nothing here yet',
      loading: 'Loading…',
      loadErr: 'Could not load ideas: {e}',
      modLogin: '🔐 Moderator login',
      modPw: 'Admin password',
      modOk: 'Log in',
      modBad: 'Wrong password',
      modOn: '🔐 Moderator mode: you can change status, reply and delete.',
      modOff: 'Log out',
      modStatus: 'Status',
      modReply: 'Reply (everyone can read it)',
      modSave: '💾 Save',
      modSaved: 'Saved ✓',
      modDel: '🗑 Delete',
      modDelQ: 'Delete this idea for everyone?',
    },
    vi: {
      title: '💡 Góp ý & Lộ trình',
      sub: 'Gặp lỗi hay có ý tưởng? Kể cho tụi mình nghe nhé! Bình chọn ý tưởng bạn thích và xem tụi mình sắp làm gì.',
      backGame: '🎅 Về trò chơi',
      shipped: '✨ Mới có trong trò chơi',
      tabList: '🗣️ Tất cả góp ý',
      tabMap: '🗺️ Lộ trình',
      tabNew: '✍️ Gửi góp ý',
      searchPh: '🔍 Tìm góp ý…',
      allTypes: 'Tất cả',
      mine: '🙋 Của tôi',
      allStatus: 'Mọi trạng thái',
      sortNew: '🕒 Mới nhất',
      sortVotes: '👍 Nhiều bình chọn nhất',
      sortUpd: '🔄 Mới cập nhật',
      t_bug: 'Báo lỗi',
      t_feature: 'Tính năng mới',
      t_improve: 'Cải tiến',
      t_general: 'Nhận xét chung',
      h_bug: 'Có gì đó bị hỏng',
      h_feature: 'Ý tưởng cho điều mới',
      h_improve: 'Làm cho tốt hơn',
      h_general: 'Điều gì khác',
      s_submitted: 'Mới gửi',
      s_review: 'Đang xem xét',
      s_planned: 'Đã lên kế hoạch',
      s_progress: 'Đang phát triển',
      s_testing: 'Đang kiểm thử',
      s_done: 'Đã hoàn thành',
      s_rejected: 'Không triển khai',
      d_submitted: 'Mới gửi, chưa ai xem',
      d_review: 'Tụi mình đang suy nghĩ',
      d_planned: 'Đã có trong danh sách',
      d_progress: 'Tụi mình đang làm',
      d_testing: 'Sắp xong, đang chơi thử',
      d_done: 'Chơi được rồi!',
      d_rejected: 'Ý này tụi mình sẽ không làm',
      count: '{n} góp ý',
      count1: '1 góp ý',
      empty: 'Chưa có góp ý nào. Bạn gửi đầu tiên nhé! ✍️',
      noMatch: 'Không tìm thấy. Thử từ khác hoặc bỏ bớt bộ lọc.',
      vote: 'Bình chọn ý này',
      voted: 'Bạn đã bình chọn. Bấm lần nữa để bỏ.',
      votes: '{n} bình chọn',
      votes1: '1 bình chọn',
      fType: '1️⃣ Góp ý về điều gì?',
      fTitle: '2️⃣ Tiêu đề',
      fTitlePh: 'Ngắn gọn, VD: “Bút sáp to hơn trên điện thoại”',
      fBody: '3️⃣ Kể thêm chi tiết',
      fBodyPh: 'Tả ý tưởng của bạn. Vì sao nó vui hoặc có ích?',
      fBodyPhBug: 'Chuyện gì xảy ra? Bạn muốn nó thế nào? Trò nào, máy nào (iPad, điện thoại, laptop)?',
      fName: '4️⃣ Tên bạn (không bắt buộc)',
      fNamePh: 'VD: Minh, mẹ của Lilly',
      fSend: '📨 Gửi',
      fSent: '🎉 Cảm ơn bạn! Góp ý đã có trong danh sách.',
      fNeedType: 'Chọn loại góp ý trước nhé. ☝️',
      fNeedTitle: 'Viết tiêu đề nhé (ít nhất 3 chữ cái).',
      fWait: 'Chờ một chút rồi hãy gửi tiếp nhé.',
      fErr: 'Không gửi được. Kiểm tra mạng rồi thử lại.',
      similar: '👀 Có thể ai đó đã nói rồi? Bình chọn ý đó nhé:',
      by: 'của {name}',
      anon: 'một bạn',
      progress: 'Tiến độ',
      reply: '💌 Trả lời của nhóm phát triển',
      hist: '📜 Lịch sử',
      share: '🔗 Sao chép link',
      copied: 'Đã sao chép link! ✓',
      close: 'Đóng',
      rejected: 'Nhóm phát triển quyết định không làm ý này.',
      rejShow: '🚫 Xem ý không triển khai ({n})',
      rejHide: '🚫 Ẩn ý không triển khai',
      mapEmpty: 'Chưa có gì',
      loading: 'Đang tải…',
      loadErr: 'Không tải được góp ý: {e}',
      modLogin: '🔐 Đăng nhập kiểm duyệt',
      modPw: 'Mật khẩu quản trị',
      modOk: 'Đăng nhập',
      modBad: 'Sai mật khẩu',
      modOn: '🔐 Chế độ kiểm duyệt: đổi trạng thái, trả lời và xoá được.',
      modOff: 'Đăng xuất',
      modStatus: 'Trạng thái',
      modReply: 'Trả lời (mọi người đều đọc được)',
      modSave: '💾 Lưu',
      modSaved: 'Đã lưu ✓',
      modDel: '🗑 Xoá',
      modDelQ: 'Xoá góp ý này cho mọi người?',
    },
    de: {
      title: '💡 Ideen & Fahrplan',
      sub: 'Einen Fehler gefunden oder eine Idee? Erzähl es uns! Stimme für Ideen, die dir gefallen, und sieh, woran wir gerade bauen.',
      backGame: '🎅 Zurück zum Spiel',
      shipped: '✨ Neu im Spiel',
      tabList: '🗣️ Alle Ideen',
      tabMap: '🗺️ Fahrplan',
      tabNew: '✍️ Idee teilen',
      searchPh: '🔍 Ideen suchen…',
      allTypes: 'Alle',
      mine: '🙋 Meine',
      allStatus: 'Jeder Status',
      sortNew: '🕒 Neueste zuerst',
      sortVotes: '👍 Meiste Stimmen',
      sortUpd: '🔄 Zuletzt geändert',
      t_bug: 'Fehler',
      t_feature: 'Neue Funktion',
      t_improve: 'Verbesserung',
      t_general: 'Allgemeines',
      h_bug: 'Etwas funktioniert nicht',
      h_feature: 'Eine Idee für etwas Neues',
      h_improve: 'Etwas besser machen',
      h_general: 'Alles andere',
      s_submitted: 'Eingereicht',
      s_review: 'In Prüfung',
      s_planned: 'Geplant',
      s_progress: 'In Arbeit',
      s_testing: 'Im Test',
      s_done: 'Fertig',
      s_rejected: 'Abgelehnt',
      d_submitted: 'Neu, noch nicht angesehen',
      d_review: 'Wir denken darüber nach',
      d_planned: 'Steht auf unserer Liste',
      d_progress: 'Wir bauen es gerade',
      d_testing: 'Fast fertig, wir probieren es aus',
      d_done: 'Kann gespielt werden!',
      d_rejected: 'Das machen wir nicht',
      count: '{n} Ideen',
      count1: '1 Idee',
      empty: 'Noch keine Ideen. Sei die/der Erste! ✍️',
      noMatch: 'Nichts gefunden. Versuch andere Wörter oder Filter.',
      vote: 'Für diese Idee stimmen',
      voted: 'Du hast abgestimmt. Nochmal tippen zum Zurücknehmen.',
      votes: '{n} Stimmen',
      votes1: '1 Stimme',
      fType: '1️⃣ Worum geht es?',
      fTitle: '2️⃣ Titel',
      fTitlePh: 'Kurz und klar, z. B. „Größere Stifte auf dem Handy“',
      fBody: '3️⃣ Erzähl mehr',
      fBodyPh: 'Beschreibe deine Idee. Warum wäre sie lustig oder nützlich?',
      fBodyPhBug: 'Was ist passiert? Was hast du erwartet? Welches Spiel und welches Gerät (iPad, Handy, Laptop)?',
      fName: '4️⃣ Dein Name (freiwillig)',
      fNamePh: 'z. B. Minh, Lillys Mama',
      fSend: '📨 Senden',
      fSent: '🎉 Danke! Deine Idee steht jetzt auf der Liste.',
      fNeedType: 'Wähle zuerst, worum es geht. ☝️',
      fNeedTitle: 'Bitte schreib einen Titel (mindestens 3 Buchstaben).',
      fWait: 'Bitte warte kurz, bevor du wieder sendest.',
      fErr: 'Senden fehlgeschlagen. Prüfe das Internet und versuch es nochmal.',
      similar: '👀 Hat das schon jemand gesagt? Stimm lieber dafür:',
      by: 'von {name}',
      anon: 'jemandem',
      progress: 'Fortschritt',
      reply: '💌 Antwort vom Team',
      hist: '📜 Verlauf',
      share: '🔗 Link kopieren',
      copied: 'Link kopiert! ✓',
      close: 'Schließen',
      rejected: 'Das Team hat entschieden, das nicht umzusetzen.',
      rejShow: '🚫 Abgelehnte zeigen ({n})',
      rejHide: '🚫 Abgelehnte ausblenden',
      mapEmpty: 'Noch nichts',
      loading: 'Lädt…',
      loadErr: 'Ideen konnten nicht geladen werden: {e}',
      modLogin: '🔐 Moderation anmelden',
      modPw: 'Admin-Passwort',
      modOk: 'Anmelden',
      modBad: 'Falsches Passwort',
      modOn: '🔐 Moderationsmodus: Status ändern, antworten und löschen.',
      modOff: 'Abmelden',
      modStatus: 'Status',
      modReply: 'Antwort (für alle sichtbar)',
      modSave: '💾 Speichern',
      modSaved: 'Gespeichert ✓',
      modDel: '🗑 Löschen',
      modDelQ: 'Diese Idee für alle löschen?',
    },
    fr: {
      title: '💡 Idées & Feuille de route',
      sub: 'Un bug ou une idée ? Dis-le-nous ! Vote pour les idées que tu aimes et regarde ce que nous préparons.',
      backGame: '🎅 Retour au jeu',
      shipped: '✨ Nouveau dans le jeu',
      tabList: '🗣️ Toutes les idées',
      tabMap: '🗺️ Feuille de route',
      tabNew: '✍️ Proposer une idée',
      searchPh: '🔍 Chercher une idée…',
      allTypes: 'Toutes',
      mine: '🙋 Les miennes',
      allStatus: 'Tous les statuts',
      sortNew: '🕒 Plus récentes',
      sortVotes: '👍 Plus de votes',
      sortUpd: '🔄 Mises à jour récentes',
      t_bug: 'Bug',
      t_feature: 'Nouvelle fonction',
      t_improve: 'Amélioration',
      t_general: 'Avis général',
      h_bug: 'Quelque chose ne marche pas',
      h_feature: 'Une idée de nouveauté',
      h_improve: 'Rendre quelque chose meilleur',
      h_general: 'Autre chose',
      s_submitted: 'Envoyée',
      s_review: 'À l’étude',
      s_planned: 'Prévue',
      s_progress: 'En cours',
      s_testing: 'En test',
      s_done: 'Terminée',
      s_rejected: 'Refusée',
      d_submitted: 'Nouvelle, pas encore lue',
      d_review: 'Nous y réfléchissons',
      d_planned: 'Elle est sur notre liste',
      d_progress: 'Nous la construisons',
      d_testing: 'Presque prête, nous l’essayons',
      d_done: 'Prête à jouer !',
      d_rejected: 'Nous ne ferons pas celle-ci',
      count: '{n} idées',
      count1: '1 idée',
      empty: 'Pas encore d’idées. Sois le premier ! ✍️',
      noMatch: 'Rien trouvé. Essaie d’autres mots ou filtres.',
      vote: 'Voter pour cette idée',
      voted: 'Tu as voté. Touche encore pour annuler.',
      votes: '{n} votes',
      votes1: '1 vote',
      fType: '1️⃣ De quoi s’agit-il ?',
      fTitle: '2️⃣ Titre',
      fTitlePh: 'Court et clair, ex. « Crayons plus gros sur téléphone »',
      fBody: '3️⃣ Raconte-nous',
      fBodyPh: 'Décris ton idée. Pourquoi serait-elle amusante ou utile ?',
      fBodyPhBug: 'Que s’est-il passé ? Qu’attendais-tu ? Quel jeu et quel appareil (iPad, téléphone, ordinateur) ?',
      fName: '4️⃣ Ton prénom (facultatif)',
      fNamePh: 'ex. Minh, la maman de Lilly',
      fSend: '📨 Envoyer',
      fSent: '🎉 Merci ! Ton idée est maintenant dans la liste.',
      fNeedType: 'Choisis d’abord le sujet. ☝️',
      fNeedTitle: 'Écris un titre (au moins 3 lettres).',
      fWait: 'Attends un peu avant d’envoyer à nouveau.',
      fErr: 'Envoi impossible. Vérifie Internet et réessaie.',
      similar: '👀 Quelqu’un l’a peut-être déjà dit ? Vote plutôt pour :',
      by: 'par {name}',
      anon: 'quelqu’un',
      progress: 'Avancement',
      reply: '💌 Réponse de l’équipe',
      hist: '📜 Historique',
      share: '🔗 Copier le lien',
      copied: 'Lien copié ! ✓',
      close: 'Fermer',
      rejected: 'L’équipe a décidé de ne pas faire celle-ci.',
      rejShow: '🚫 Voir les refusées ({n})',
      rejHide: '🚫 Masquer les refusées',
      mapEmpty: 'Rien pour l’instant',
      loading: 'Chargement…',
      loadErr: 'Impossible de charger les idées : {e}',
      modLogin: '🔐 Connexion modération',
      modPw: 'Mot de passe admin',
      modOk: 'Se connecter',
      modBad: 'Mot de passe incorrect',
      modOn: '🔐 Mode modération : changer le statut, répondre et supprimer.',
      modOff: 'Se déconnecter',
      modStatus: 'Statut',
      modReply: 'Réponse (visible par tous)',
      modSave: '💾 Enregistrer',
      modSaved: 'Enregistré ✓',
      modDel: '🗑 Supprimer',
      modDelQ: 'Supprimer cette idée pour tout le monde ?',
    },
  };
  const LANGS = [
    ['en', 'EN'],
    ['de', 'DE'],
    ['fr', 'FR'],
    ['vi', 'VI'],
  ];
  let lang = localStorage.getItem('santa-lang') || (navigator.language || 'en').slice(0, 2);
  if (!D[lang]) lang = 'en';
  const t = (k, p?) => {
    let s = D[lang][k] ?? D.en[k] ?? k;
    if (p) for (const x in p) s = s.split('{' + x + '}').join(p[x]);
    return s;
  };
  const $ = (id: string): any => document.getElementById(id);
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const fold = (s) =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  const fmtDate = (ts) =>
    ts
      ? new Date(ts).toLocaleDateString({ vi: 'vi-VN', de: 'de-DE', fr: 'fr-FR' }[lang] || 'en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';
  const nVotes = (x) => Object.keys(x.votes || {}).length;
  const typeLbl = (ty) => ICON[ty] + ' ' + t('t_' + ty);
  const stLbl = (s) => ICON[s] + ' ' + t('s_' + s);
  const votesLbl = (n) => (n === 1 ? t('votes1') : t('votes', { n }));

  // Người bình chọn: một mã cố định cho mỗi trình duyệt (1 phiếu / người / góp ý)
  let VOTER = localStorage.getItem('santa-voter');
  if (!VOTER || !/^[A-Za-z0-9_-]{6,40}$/.test(VOTER)) {
    VOTER = Array.from(
      crypto.getRandomValues(new Uint8Array(15)),
      (b) => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-'[b & 63],
    ).join('');
    localStorage.setItem('santa-voter', VOTER);
  }
  const sha = async (s) =>
    [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  const isMod = () => !!window.ADMIN_HASH && sessionStorage.getItem('santa-admin') === window.ADMIN_HASH;

  const params = new URLSearchParams(location.search);
  const S = {
    tab: ['list', 'map', 'new'].includes(params.get('tab')) ? params.get('tab') : 'list',
    q: '',
    type: '',
    status: '',
    sort: 'new',
    newType: TYPES.includes(params.get('type')) ? params.get('type') : '',
    open: params.get('id') || '',
    rejOpen: false,
    loaded: false,
  };
  let net = null,
    ideas = [];

  /* ---------- Chữ tĩnh ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    document.title = 'Santa Picasso · ' + t('title').replace(/^\S+\s/, '');
    document.querySelectorAll('[data-t]').forEach((e: any) => (e.textContent = t(e.dataset.t)));
    document.querySelectorAll('[data-ph]').forEach((e: any) => (e.placeholder = t(e.dataset.ph)));
    $('typeChips').innerHTML = [['', t('allTypes')], ...TYPES.map((ty) => [ty, typeLbl(ty)]), ['mine', t('mine')]]
      .map(([v, l]) => `<button data-v="${v}" class="chip${S.type === v ? ' on' : ''}">${esc(l)}</button>`)
      .join('');
    $('stSel').innerHTML =
      `<option value="">${esc(t('allStatus'))}</option>` +
      STATUSES.map((s) => `<option value="${s}">${esc(stLbl(s))}</option>`).join('');
    $('stSel').value = S.status;
    $('sortSel').innerHTML = ['new', 'votes', 'upd']
      .map((v) => `<option value="${v}">${esc(t('sort' + v[0].toUpperCase() + v.slice(1)))}</option>`)
      .join('');
    $('sortSel').value = S.sort;
    $('typePick').innerHTML = TYPES.map(
      (ty) =>
        `<button type="button" data-v="${ty}" class="tp tp-${ty}${S.newType === ty ? ' on' : ''}"><span class="tpI">${ICON[ty]}</span><b>${esc(t('t_' + ty))}</b><small>${esc(t('h_' + ty))}</small></button>`,
    ).join('');
    $('fStatus').innerHTML = STATUSES.map((s) => `<option value="${s}">${esc(stLbl(s))}</option>`).join('');
    $('fBody').placeholder = t(S.newType === 'bug' ? 'fBodyPhBug' : 'fBodyPh');
    window.dispatchEvent(
      new CustomEvent('feedback-language-change', {
        detail: {
          lang,
          labels: { list: t('tabList'), map: t('tabMap'), new: t('tabNew') },
          modLogin: t('modLogin'),
        },
      }),
    );
    render();
  }
  window.addEventListener('feedback-language-request', (e: any) => {
    if (!LANGS.some(([code]) => code === e.detail)) return;
    lang = e.detail;
    localStorage.setItem('santa-lang', lang);
    applyLang();
  });

  /* ---------- Thẻ tab ---------- */
  function setTab(tab, push?) {
    S.tab = tab;
    window.dispatchEvent(new CustomEvent('feedback-tab-change', { detail: tab }));
    $('tabList').classList.toggle('hidden', tab !== 'list');
    $('tabMap').classList.toggle('hidden', tab !== 'map');
    $('tabNew').classList.toggle('hidden', tab !== 'new');
    if (push) {
      const u = new URL(location.href);
      u.searchParams.delete('id');
      if (tab === 'list') u.searchParams.delete('tab');
      else u.searchParams.set('tab', tab);
      history.replaceState(null, '', u);
    }
    if (tab === 'new' && !S.newType) setTimeout(() => $('typePick').querySelector('button')?.focus(), 30);
  }
  window.addEventListener('feedback-tab-request', (e: any) => setTab(e.detail, true));

  /* ---------- Thẻ một góp ý ---------- */
  function voteBtn(x) {
    const mine = !!(x.votes && x.votes[VOTER]),
      n = nVotes(x);
    return `<button class="vote${mine ? ' on' : ''}" data-vote="${esc(x.id)}" title="${esc(t(mine ? 'voted' : 'vote'))}" aria-pressed="${mine}"><span class="vI">👍</span><b>${n}</b></button>`;
  }
  const badge = (s) => `<span class="badge st-${s}">${esc(stLbl(s))}</span>`;
  function card(x, compact?) {
    const body = (x.body || '').trim();
    return `<article class="item ty-${x.type}${compact ? ' compact' : ''}" data-open="${esc(x.id)}" tabindex="0">
      ${voteBtn(x)}
      <div class="iMain"><div class="iTop"><span class="iType">${esc(typeLbl(x.type))}</span>${compact ? '' : badge(x.status)}</div>
      <h3>${esc(x.title)}</h3>${body && !compact ? `<p class="iBody">${esc(body.length > 160 ? body.slice(0, 160) + '…' : body)}</p>` : ''}
      <div class="iMeta">${esc(fmtDate(x.t))}${x.name ? ' · ' + esc(t('by', { name: x.name })) : ''}${x.reply ? ' · 💌' : ''}</div></div></article>`;
  }

  /* ---------- Lọc / sắp xếp ---------- */
  function filtered() {
    const words = fold(S.q).split(/\s+/).filter(Boolean);
    let l = ideas.filter(
      (x) =>
        (!S.type || (S.type === 'mine' ? x.by === VOTER || (x.votes && x.votes[VOTER]) : x.type === S.type)) &&
        (!S.status || x.status === S.status),
    );
    if (words.length)
      l = l.filter((x) => {
        const h = fold(x.title + ' ' + (x.body || '') + ' ' + (x.name || '') + ' ' + (x.reply || ''));
        return words.every((w) => h.includes(w));
      });
    const by = {
      new: (a, b) => b.t - a.t,
      votes: (a, b) => nVotes(b) - nVotes(a) || b.t - a.t,
      upd: (a, b) => (b.sAt || b.t) - (a.sAt || a.t),
    }[S.sort];
    return l.sort(by);
  }

  function render() {
    if (!S.loaded) {
      window.dispatchEvent(
        new CustomEvent('feedback-ideas-list-update', { detail: { items: [], emptyMessage: t('loading') } }),
      );
      return;
    }
    // ✨ vừa hoàn thành (3 cái mới nhất)
    const shipped = ideas
      .filter((x) => x.status === 'done')
      .sort((a, b) => (b.sAt || b.t) - (a.sAt || a.t))
      .slice(0, 3);
    $('shipped').classList.toggle('hidden', !shipped.length);
    $('shipList').innerHTML = shipped
      .map(
        (x) =>
          `<button class="ship" data-open="${esc(x.id)}"><span>✅</span><b>${esc(x.title)}</b><small>${esc(fmtDate(x.sAt || x.t))}</small></button>`,
      )
      .join('');
    // danh sách
    const l = filtered();
    $('count').textContent = l.length === 1 ? t('count1') : t('count', { n: l.length });
    window.dispatchEvent(
      new CustomEvent('feedback-ideas-list-update', {
        detail: {
          items: l.map((x) => ({
            id: x.id,
            type: x.type,
            status: x.status,
            title: x.title,
            body: x.body || '',
            typeLabel: typeLbl(x.type),
            statusLabel: stLbl(x.status),
            date: fmtDate(x.t),
            author: x.name ? t('by', { name: x.name }) : '',
            hasReply: !!x.reply,
            votes: nVotes(x),
            voted: !!(x.votes && x.votes[VOTER]),
            voteTitle: t(x.votes && x.votes[VOTER] ? 'voted' : 'vote'),
          })),
          emptyMessage: l.length ? '' : t(ideas.length ? 'noMatch' : 'empty'),
        },
      }),
    );
    // lộ trình: mỗi trạng thái một cột, nhiều bình chọn ở trên
    const col = (s) => ideas.filter((x) => x.status === s).sort((a, b) => nVotes(b) - nVotes(a) || b.t - a.t);
    $('board').innerHTML = FLOW.map((s) => {
      const c = col(s);
      return `<div class="col st-${s}"><div class="colHead"><span class="colI">${ICON[s]}</span><b>${esc(t('s_' + s))}</b><span class="colN">${c.length}</span><small>${esc(t('d_' + s))}</small></div>
        <div class="colBody">${c.length ? c.map((x) => card(x, true)).join('') : `<p class="empty sm">${esc(t('mapEmpty'))}</p>`}</div></div>`;
    }).join('');
    const rej = col('rejected');
    $('rejToggle').classList.toggle('hidden', !rej.length);
    $('rejToggle').textContent = S.rejOpen ? t('rejHide') : t('rejShow', { n: rej.length });
    $('rejList').classList.toggle('hidden', !S.rejOpen || !rej.length);
    $('rejList').innerHTML = rej.map((x) => card(x, true)).join('');
    similar();
    if (S.open) openItem(S.open, true);
  }
  $('rejToggle').onclick = () => {
    S.rejOpen = !S.rejOpen;
    render();
  };
  $('q').oninput = () => {
    S.q = $('q').value;
    render();
  };
  $('typeChips').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    S.type = b.dataset.v;
    $('typeChips')
      .querySelectorAll('button')
      .forEach((x) => x.classList.toggle('on', x === b));
    render();
  };
  $('stSel').onchange = () => {
    S.status = $('stSel').value;
    render();
  };
  $('sortSel').onchange = () => {
    S.sort = $('sortSel').value;
    render();
  };

  /* ---------- Bình chọn và mở chi tiết (mọi nơi trên trang) ---------- */
  async function toggleVote(id) {
    const x = ideas.find((i) => i.id === id);
    if (!x) return;
    const on = !(x.votes && x.votes[VOTER]);
    x.votes = { ...(x.votes || {}) };
    if (on) x.votes[VOTER] = true;
    else delete x.votes[VOTER]; // hiện ngay, máy chủ xác nhận sau
    render();
    try {
      await net.voteIdea(id, VOTER, on);
    } catch (e) {
      $('netErr').textContent = t('fErr');
    }
  }
  document.addEventListener('click', (e) => {
    const v = (e.target as any).closest('[data-vote]');
    if (v) {
      e.stopPropagation();
      toggleVote(v.dataset.vote);
      return;
    }
    const o = (e.target as any).closest('[data-open]');
    if (o) openItem(o.dataset.open);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeItem();
      $('pwDlg').classList.add('hidden');
    }
    if (e.key === 'Enter' && (e.target as any).matches && (e.target as any).matches('article[data-open]'))
      openItem((e.target as any).dataset.open);
  });

  function openItem(id, refresh?) {
    const x = ideas.find((i) => i.id === id);
    if (!x) {
      if (S.loaded) closeItem();
      return;
    }
    // người kiểm duyệt đang sửa trạng thái / trả lời: chỉ cập nhật nút bình chọn, không vẽ lại kẻo mất chữ
    const fe = document.activeElement;
    if (refresh && fe && $('dlgBody').contains(fe) && /^(SELECT|TEXTAREA|INPUT)$/.test(fe.tagName)) {
      $('dlgBody').querySelector('.vote').outerHTML = voteBtn(x);
      return;
    }
    S.open = id;
    const u = new URL(location.href);
    u.searchParams.set('id', id);
    history.replaceState(null, '', u);
    const rej = x.status === 'rejected',
      idx = FLOW.indexOf(x.status);
    const steps = rej
      ? `<p class="rejNote">🚫 ${esc(t('rejected'))}</p>`
      : `<ol class="steps">${FLOW.map((s, i) => `<li class="${i < idx ? 'past' : i === idx ? 'now' : ''}"><span class="sI">${ICON[s]}</span><span class="sL">${esc(t('s_' + s))}</span></li>`).join('')}</ol>
       <p class="stDesc">${esc(t('d_' + x.status))}</p>`;
    const hist = Object.values(x.hist || {}).sort((a: any, b: any) => a.at - b.at);
    const mod = isMod()
      ? `<div class="modBox"><label class="lbl" for="mStatus">${esc(t('modStatus'))}</label>
        <select id="mStatus">${STATUSES.map((s) => `<option value="${s}"${s === x.status ? ' selected' : ''}>${esc(stLbl(s))}</option>`).join('')}</select>
        <label class="lbl" for="mReply">${esc(t('modReply'))}</label><textarea id="mReply" maxlength="1000" rows="3">${esc(x.reply || '')}</textarea>
        <p id="mMsg" class="msg"></p><div class="btnRow"><button id="mSave" class="big">${esc(t('modSave'))}</button><button id="mDel" class="big danger">${esc(t('modDel'))}</button></div></div>`
      : '';
    $('dlgBody').innerHTML = `<button class="xBtn" id="dlgX" aria-label="${esc(t('close'))}">✖</button>
      <div class="dTop"><span class="iType">${esc(typeLbl(x.type))}</span>${badge(x.status)}</div>
      <div class="dHead">${voteBtn(x)}<div><h2>${esc(x.title)}</h2><div class="iMeta">${esc(fmtDate(x.t))} · ${esc(t('by', { name: x.name || t('anon') }))} · ${esc(votesLbl(nVotes(x)))}</div></div></div>
      ${x.body ? `<div class="dBody">${esc(x.body)}</div>` : ''}
      <h3>${esc(t('progress'))}</h3>${steps}
      ${x.reply ? `<div class="reply"><b>${esc(t('reply'))}</b><p>${esc(x.reply)}</p></div>` : ''}
      ${hist.length ? `<details class="hist"><summary>${esc(t('hist'))}</summary><ul><li>${esc(fmtDate(x.t))} · ${esc(stLbl('submitted'))}</li>${hist.map((h: any) => `<li>${esc(fmtDate(h.at))} · ${esc(stLbl(h.s))}</li>`).join('')}</ul></details>` : ''}
      ${mod}
      <div class="btnRow"><button id="dShare" class="big ghost">${esc(t('share'))}</button><button id="dClose" class="big">${esc(t('close'))}</button></div>`;
    $('dlg').classList.remove('hidden');
    $('dlgX').onclick = $('dClose').onclick = closeItem;
    $('dShare').onclick = async () => {
      const link = location.origin + location.pathname + '?id=' + encodeURIComponent(id);
      try {
        await navigator.clipboard.writeText(link);
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = link;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      $('dShare').textContent = t('copied');
    };
    if (isMod()) {
      $('mSave').onclick = async () => {
        const st = $('mStatus').value,
          patch: any = { reply: $('mReply').value.trim() };
        if (st !== x.status) patch.status = st;
        try {
          await net.updateIdea(id, patch);
          $('mMsg').className = 'msg ok';
          $('mMsg').textContent = t('modSaved');
          $('mReply').blur();
        } catch (e) {
          $('mMsg').className = 'msg err';
          $('mMsg').textContent = e.message;
        }
      };
      $('mDel').onclick = async () => {
        if (!confirm(t('modDelQ'))) return;
        try {
          await net.removeIdea(id);
          closeItem();
        } catch (e) {
          $('mMsg').textContent = e.message;
        }
      };
    }
  }
  function closeItem() {
    $('dlg').classList.add('hidden');
    S.open = '';
    const u = new URL(location.href);
    if (u.searchParams.has('id')) {
      u.searchParams.delete('id');
      history.replaceState(null, '', u);
    }
  }
  $('dlg').onclick = (e) => {
    if (e.target === $('dlg')) closeItem();
  };

  /* ---------- Gửi góp ý ---------- */
  $('typePick').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    S.newType = b.dataset.v;
    $('typePick')
      .querySelectorAll('button')
      .forEach((x) => x.classList.toggle('on', x === b));
    $('fBody').placeholder = t(S.newType === 'bug' ? 'fBodyPhBug' : 'fBodyPh');
    $('fMsg').textContent = '';
    $('fTitle').focus();
  };
  $('fName').value = localStorage.getItem('santa-name') || '';
  // Gợi ý góp ý giống nhau khi gõ tiêu đề: bình chọn thay vì gửi trùng
  function similar() {
    const words = fold($('fTitle').value)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3);
    const hits = words.length
      ? ideas
          .map((x) => {
            const h = fold(x.title + ' ' + (x.body || ''));
            return [x, words.filter((w) => h.includes(w)).length];
          })
          .filter(([, n]) => n >= Math.min(2, words.length))
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([x]) => x)
      : [];
    $('similar').classList.toggle('hidden', !hits.length);
    $('similar').innerHTML = hits.length ? `<p>${esc(t('similar'))}</p>` + hits.map((x) => card(x, true)).join('') : '';
  }
  $('fTitle').oninput = similar;
  $('form').onsubmit = async (e) => {
    e.preventDefault();
    const msg = (k, ok?) => {
      $('fMsg').className = 'msg ' + (ok ? 'ok' : 'err');
      $('fMsg').textContent = t(k);
    };
    const title = $('fTitle').value.trim().replace(/\s+/g, ' '),
      body = $('fBody').value.trim(),
      name = $('fName').value.trim();
    if (!S.newType) return msg('fNeedType');
    if (title.length < 3) {
      $('fTitle').focus();
      return msg('fNeedTitle');
    }
    if (!isMod() && Date.now() - (+localStorage.getItem('santa-idea-at') || 0) < SEND_GAP) return msg('fWait');
    $('fSend').disabled = true;
    try {
      const v: any = { type: S.newType, title, by: VOTER, lang, status: 'submitted' };
      if (body) v.body = body;
      if (name) v.name = name;
      const id = await net.addIdea(v);
      if (isMod() && $('fStatus').value !== 'submitted') await net.updateIdea(id, { status: $('fStatus').value });
      localStorage.setItem('santa-idea-at', String(Date.now()));
      $('fTitle').value = '';
      $('fBody').value = '';
      S.newType = '';
      $('typePick')
        .querySelectorAll('button')
        .forEach((x) => x.classList.remove('on'));
      msg('fSent', true);
      similar();
      S.type = '';
      S.status = '';
      S.q = '';
      S.sort = 'new';
      $('q').value = '';
      applyLang();
      setTimeout(() => {
        $('fMsg').textContent = '';
        setTab('list', true);
        openItem(id);
      }, 900);
    } catch (err) {
      msg('fErr');
      console.warn(err);
    }
    $('fSend').disabled = false;
  };

  /* ---------- Người kiểm duyệt ---------- */
  function paintMod() {
    $('modBar').classList.toggle('hidden', !isMod());
    $('fModSt').classList.toggle('hidden', !isMod());
    window.dispatchEvent(new CustomEvent('feedback-moderator-change', { detail: isMod() }));
  }
  window.addEventListener('feedback-moderator-request', () => {
    if (isMod()) return;
    $('pwIn').value = '';
    $('pwErr').textContent = '';
    $('pwDlg').classList.remove('hidden');
    setTimeout(() => $('pwIn').focus(), 30);
  });
  $('pwNo').onclick = () => $('pwDlg').classList.add('hidden');
  $('pwOk').onclick = async () => {
    if (window.ADMIN_HASH && (await sha($('pwIn').value)) === window.ADMIN_HASH) {
      sessionStorage.setItem('santa-admin', window.ADMIN_HASH);
      $('pwDlg').classList.add('hidden');
      paintMod();
      render();
    } else {
      $('pwErr').textContent = t('modBad');
      $('pwIn').select();
    }
  };
  $('pwIn').onkeydown = (e) => {
    if (e.key === 'Enter') $('pwOk').click();
  };
  $('modOut').onclick = () => {
    sessionStorage.removeItem('santa-admin');
    paintMod();
    render();
  };

  /* ---------- Khởi động ---------- */
  setTab(S.tab);
  paintMod();
  applyLang();
  (async () => {
    try {
      net = await window.Net.create();
    } catch (e) {
      $('netErr').textContent = t('loadErr', { e: e.message });
      return;
    }
    net.onIdeas((v, err) => {
      if (err) {
        $('netErr').textContent = t('loadErr', { e: err.message });
        return;
      }
      $('netErr').textContent = '';
      ideas = Object.entries(v || {})
        .filter(([, x]) => x && (x as any).title && TYPES.includes((x as any).type))
        .map(([id, x]) => ({
          ...(x as any),
          id,
          status: STATUSES.includes((x as any).status) ? (x as any).status : 'submitted',
          t: (x as any).t || 0,
        }));
      S.loaded = true;
      render();
    });
  })();
})();
