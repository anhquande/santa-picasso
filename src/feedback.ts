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
  const ICON: any = {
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

  const D: any = {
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
  const t = (k: any, p?: any) => {
    let s = D[lang][k] ?? (D.en as any)[k] ?? k;
    if (p) for (const x in p) s = s.split('{' + x + '}').join(p[x]);
    return s;
  };
  const $ = (id: string): any => document.getElementById(id);
  const fold = (s: any) =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  const fmtDate = (ts: any) =>
    ts
      ? new Date(ts).toLocaleDateString({ vi: 'vi-VN', de: 'de-DE', fr: 'fr-FR' }[lang] || 'en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';
  const nVotes = (x: any) => Object.keys(x.votes || {}).length;
  const typeLbl = (ty: any) => ICON[ty] + ' ' + t('t_' + ty);
  const stLbl = (s: any) => ICON[s] + ' ' + t('s_' + s);
  const votesLbl = (n: any) => (n === 1 ? t('votes1') : t('votes', { n }));

  // Người bình chọn: một mã cố định cho mỗi trình duyệt (1 phiếu / người / góp ý)
  let VOTER = localStorage.getItem('santa-voter');
  if (!VOTER || !/^[A-Za-z0-9_-]{6,40}$/.test(VOTER)) {
    VOTER = Array.from(
      crypto.getRandomValues(new Uint8Array(15)),
      (b) => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-'[b & 63],
    ).join('');
    localStorage.setItem('santa-voter', VOTER);
  }
  const sha = async (s: any) =>
    [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  const isMod = () => !!window.ADMIN_HASH && sessionStorage.getItem('santa-admin') === window.ADMIN_HASH;

  const params = new URLSearchParams(location.search);
  const S = {
    tab: ['list', 'map', 'new'].includes(params.get('tab')!) ? params.get('tab') : 'list',
    q: '',
    type: '',
    status: '',
    sort: 'new',
    newType: TYPES.includes(params.get('type')!) ? params.get('type') : '',
    open: params.get('id') || '',
    rejOpen: false,
    loaded: false,
  };
  let net: any = null,
    ideas: any = [];

  /* ---------- Chữ tĩnh ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    document.title = 'Santa Picasso · ' + t('title').replace(/^\S+\s/, '');
    document.querySelectorAll('[data-t]').forEach((e: any) => (e.textContent = t(e.dataset.t)));
    document.querySelectorAll('[data-ph]').forEach((e: any) => (e.placeholder = t(e.dataset.ph)));
    window.dispatchEvent(
      new CustomEvent('feedback-language-change', {
        detail: {
          lang,
          labels: { list: t('tabList'), map: t('tabMap'), new: t('tabNew') },
          filterLabels: {
            search: t('searchPh'),
            allTypes: t('allTypes'),
            types: TYPES.map((type) => ({ value: type, label: typeLbl(type) })),
            mine: t('mine'),
            allStatus: t('allStatus'),
            statuses: STATUSES.map((status) => ({ value: status, label: stLbl(status) })),
            sorts: ['new', 'votes', 'upd'].map((sort) => ({
              value: sort,
              label: t('sort' + sort[0].toUpperCase() + sort.slice(1)),
            })),
          },
          typeChoices: TYPES.map((type) => ({
            value: type,
            icon: ICON[type],
            label: t('t_' + type),
            hint: t('h_' + type),
          })),
          newType: S.newType,
          moderatorDialog: {
            title: t('modLogin'),
            password: t('modPw'),
            submit: t('modOk'),
            wrong: t('modBad'),
            close: t('close'),
          },
          formLabels: {
            type: t('fType'),
            title: t('fTitle'),
            titlePlaceholder: t('fTitlePh'),
            body: t('fBody'),
            bodyPlaceholder: t('fBodyPh'),
            bodyBugPlaceholder: t('fBodyPhBug'),
            name: t('fName'),
            namePlaceholder: t('fNamePh'),
            send: t('fSend'),
            moderatorStatus: t('modStatus'),
            similar: t('similar'),
          },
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
  function setTab(tab: any, push?: any) {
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

  /* ---------- Lọc / sắp xếp ---------- */
  function filtered() {
    const words = fold(S.q).split(/\s+/).filter(Boolean);
    let l: any = ideas.filter(
      (x: any) =>
        (!S.type || (S.type === 'mine' ? x.by === VOTER || (x.votes && x.votes[VOTER!]) : x.type === S.type)) &&
        (!S.status || x.status === S.status),
    );
    if (words.length)
      l = l.filter((x: any) => {
        const h = fold(x.title + ' ' + (x.body || '') + ' ' + (x.name || '') + ' ' + (x.reply || ''));
        return words.every((w) => h.includes(w));
      });
    const by = {
      new: (a: any, b: any) => b.t - a.t,
      votes: (a: any, b: any) => nVotes(b) - nVotes(a) || b.t - a.t,
      upd: (a: any, b: any) => (b.sAt || b.t) - (a.sAt || a.t),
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
    window.dispatchEvent(new CustomEvent('feedback-filters-state', { detail: S }));
    // ✨ vừa hoàn thành (3 cái mới nhất)
    const shipped: any = ideas
      .filter((x: any) => x.status === 'done')
      .sort((a: any, b: any) => (b.sAt || b.t) - (a.sAt || a.t))
      .slice(0, 3);
    $('shipped').classList.toggle('hidden', !shipped.length);
    // danh sách
    const l = filtered();
    $('count').textContent = l.length === 1 ? t('count1') : t('count', { n: l.length });
    window.dispatchEvent(
      new CustomEvent('feedback-ideas-list-update', {
        detail: {
          items: l.map(viewIdea),
          emptyMessage: l.length ? '' : t(ideas.length ? 'noMatch' : 'empty'),
        },
      }),
    );
    // lộ trình: mỗi trạng thái một cột, nhiều bình chọn ở trên
    const col: any = (s: any) =>
      ideas.filter((x: any) => x.status === s).sort((a: any, b: any) => nVotes(b) - nVotes(a) || b.t - a.t);
    const rej = col('rejected');
    $('rejToggle').classList.toggle('hidden', !rej.length);
    $('rejToggle').textContent = S.rejOpen ? t('rejHide') : t('rejShow', { n: rej.length });
    $('rejList').classList.toggle('hidden', !S.rejOpen || !rej.length);
    window.dispatchEvent(
      new CustomEvent('feedback-ideas-views-update', {
        detail: {
          shipped: shipped.map((idea: any) => ({ id: idea.id, title: idea.title, date: fmtDate(idea.sAt || idea.t) })),
          shippedTitle: t('shipped'),
          columns: FLOW.map((status) => ({
            status,
            icon: ICON[status],
            title: t('s_' + status),
            hint: t('d_' + status),
            items: col(status).map(viewIdea),
          })),
          rejected: rej.map(viewIdea),
          mapEmpty: t('mapEmpty'),
        },
      }),
    );
    similar();
    if (S.open) openItem(S.open, true);
  }
  function viewIdea(x: any) {
    return {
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
      voted: !!(x.votes && x.votes[VOTER!]),
      voteTitle: t(x.votes && x.votes[VOTER!] ? 'voted' : 'vote'),
    };
  }
  $('rejToggle').onclick = () => {
    S.rejOpen = !S.rejOpen;
    render();
  };
  window.addEventListener('feedback-filter-request', (e: any) => {
    const { field, value } = e.detail;
    if (field === 'q') S.q = value;
    else if (field === 'type') S.type = value;
    else if (field === 'status') S.status = value;
    else if (field === 'sort') S.sort = value;
    else return;
    render();
  });

  /* ---------- Bình chọn và mở chi tiết (mọi nơi trên trang) ---------- */
  async function toggleVote(id: any) {
    const x: any = ideas.find((i: any) => i.id === id);
    if (!x) return;
    const on = !(x.votes && x.votes[VOTER!]);
    x.votes = { ...(x.votes || {}) };
    if (on) x.votes[VOTER!] = true;
    else delete x.votes[VOTER!]; // hiện ngay, máy chủ xác nhận sau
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
      window.dispatchEvent(new CustomEvent('feedback-moderator-close'));
    }
    if (e.key === 'Enter' && (e.target as any).matches && (e.target as any).matches('article[data-open]'))
      openItem((e.target as any).dataset.open);
  });

  function openItem(id: any, refresh?: any) {
    const x: any = ideas.find((i: any) => i.id === id);
    if (!x) {
      if (S.loaded) closeItem();
      return;
    }
    S.open = id;
    const u = new URL(location.href);
    u.searchParams.set('id', id);
    history.replaceState(null, '', u);
    const hist = Object.values(x.hist || {}).sort((a: any, b: any) => a.at - b.at);
    const index = FLOW.indexOf(x.status);
    window.dispatchEvent(
      new CustomEvent('feedback-detail-open', {
        detail: {
          ...viewIdea(x),
          author: t('by', { name: x.name || t('anon') }),
          voteCount: votesLbl(nVotes(x)),
          rejected: x.status === 'rejected',
          rejectedMessage: t('rejected'),
          progressLabel: t('progress'),
          steps: FLOW.map((status, stepIndex) => ({
            status,
            icon: ICON[status],
            label: t('s_' + status),
            className: stepIndex < index ? 'past' : stepIndex === index ? 'now' : '',
          })),
          statusDescription: t('d_' + x.status),
          reply: x.reply || '',
          replyTitle: t('reply'),
          history: [
            ...(hist.length ? [{ date: fmtDate(x.t), label: stLbl('submitted') }] : []),
            ...hist.map((entry: any) => ({ date: fmtDate(entry.at), label: stLbl(entry.s) })),
          ],
          historyTitle: t('hist'),
          shareLabel: t('share'),
          copiedLabel: t('copied'),
          closeLabel: t('close'),
          moderator: isMod()
            ? {
                statusLabel: t('modStatus'),
                replyLabel: t('modReply'),
                saveLabel: t('modSave'),
                deleteLabel: t('modDel'),
                confirmDelete: t('modDelQ'),
                statuses: STATUSES.map((status) => ({ value: status, label: stLbl(status) })),
              }
            : undefined,
        },
      }),
    );
  }
  function closeItem() {
    S.open = '';
    window.dispatchEvent(new CustomEvent('feedback-detail-close'));
    const u = new URL(location.href);
    if (u.searchParams.has('id')) {
      u.searchParams.delete('id');
      history.replaceState(null, '', u);
    }
  }
  window.addEventListener('feedback-detail-close-request', closeItem);
  window.addEventListener('feedback-detail-moderator-save', async (event: any) => {
    if (!isMod()) return;
    const { id, status, reply } = event.detail;
    const idea: any = ideas.find((item: any) => item.id === id);
    if (!idea) return;
    const patch: any = { reply: String(reply || '').trim() };
    if (status !== idea.status) patch.status = status;
    try {
      await net.updateIdea(id, patch);
      window.dispatchEvent(
        new CustomEvent('feedback-detail-save-result', { detail: { ok: true, message: t('modSaved') } }),
      );
    } catch (error) {
      window.dispatchEvent(
        new CustomEvent('feedback-detail-save-result', { detail: { ok: false, message: (error as any).message } }),
      );
    }
  });
  window.addEventListener('feedback-detail-moderator-delete', async (event: any) => {
    if (!isMod() || !confirm(t('modDelQ'))) return;
    try {
      await net.removeIdea(event.detail.id);
      closeItem();
    } catch (error) {
      window.dispatchEvent(
        new CustomEvent('feedback-detail-save-result', { detail: { ok: false, message: (error as any).message } }),
      );
    }
  });

  /* ---------- Gửi góp ý ---------- */
  window.addEventListener('feedback-new-type-request', (e: any) => {
    if (!TYPES.includes(e.detail)) return;
    S.newType = e.detail;
    window.dispatchEvent(new CustomEvent('feedback-new-type-change', { detail: S.newType }));
    window.dispatchEvent(new CustomEvent('feedback-form-result', { detail: { message: '' } }));
    document.getElementById('fTitle')?.focus();
  });
  // Gợi ý góp ý giống nhau khi gõ tiêu đề: bình chọn thay vì gửi trùng
  let formTitle = '';
  function similar() {
    const words = fold(formTitle)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3);
    const hits: any = words.length
      ? ideas
          .map((x: any) => {
            const h = fold(x.title + ' ' + (x.body || ''));
            return [x, words.filter((w) => h.includes(w)).length];
          })
          .filter(([, n]: any) => n >= Math.min(2, words.length))
          .sort((a: any, b: any) => b[1] - a[1])
          .slice(0, 3)
          .map(([x]: any) => x)
      : [];
    window.dispatchEvent(new CustomEvent('feedback-form-similar-update', { detail: hits.map(viewIdea) }));
  }
  window.addEventListener('feedback-form-title-change', (e: any) => {
    formTitle = e.detail;
    similar();
  });
  window.addEventListener('feedback-form-submit', async (e: any) => {
    const { title: inputTitle, body: inputBody, name: inputName, status } = e.detail;
    const title = inputTitle.trim().replace(/\s+/g, ' ');
    const body = inputBody.trim();
    const name = inputName.trim();
    const result = (message: any, ok = false, extra = {}) =>
      window.dispatchEvent(new CustomEvent('feedback-form-result', { detail: { message, ok, ...extra } }));
    if (!S.newType) return result(t('fNeedType'));
    if (title.length < 3) {
      return result(t('fNeedTitle'), false, { focusTitle: true });
    }
    if (!isMod() && Date.now() - (+localStorage.getItem('santa-idea-at')! || 0) < SEND_GAP) return result(t('fWait'));
    try {
      const v: any = { type: S.newType, title, by: VOTER, lang, status: 'submitted' };
      if (body) v.body = body;
      if (name) v.name = name;
      const id: any = await net.addIdea(v);
      if (isMod() && status !== 'submitted') await net.updateIdea(id, { status });
      localStorage.setItem('santa-idea-at', String(Date.now()));
      formTitle = '';
      S.newType = '';
      window.dispatchEvent(new CustomEvent('feedback-new-type-change', { detail: '' }));
      result(t('fSent'), true, { reset: true });
      similar();
      S.type = '';
      S.status = '';
      S.q = '';
      S.sort = 'new';
      applyLang();
      setTimeout(() => {
        setTab('list', true);
        openItem(id);
      }, 900);
    } catch (err) {
      result(t('fErr'));
      console.warn(err);
    }
  });

  /* ---------- Người kiểm duyệt ---------- */
  function paintMod() {
    $('modBar').classList.toggle('hidden', !isMod());
    window.dispatchEvent(new CustomEvent('feedback-moderator-change', { detail: isMod() }));
  }
  window.addEventListener('feedback-moderator-login', async (e: any) => {
    const ok = !!window.ADMIN_HASH && (await sha(e.detail)) === window.ADMIN_HASH;
    if (ok) {
      sessionStorage.setItem('santa-admin', window.ADMIN_HASH);
      paintMod();
      render();
    }
    window.dispatchEvent(new CustomEvent('feedback-moderator-login-result', { detail: { ok } }));
  });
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
      $('netErr').textContent = t('loadErr', { e: (e as any).message });
      return;
    }
    net.onIdeas((v: any, err: any) => {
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
