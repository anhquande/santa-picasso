/* Đa ngôn ngữ: Tiếng Việt / English / Deutsch.
   - Văn bản tĩnh: thuộc tính data-i18n (textContent), data-i18n-html (innerHTML), data-i18n-ph (placeholder).
   - Văn bản động: t('key', {tham: số}). */
(function () {
  const D = {
    vi: {
      fill: '🪣 Thùng sơn',
      teamNames: ["🦌 Tuần Lộc Siêu Tốc", "⛄ Người Tuyết Vui Vẻ", "🐧 Cánh Cụt Nhảy Múa", "🍪 Biệt Đội Bánh Gừng", "🧝 Yêu Tinh Tinh Nghịch", "🌟 Ngôi Sao Lấp Lánh", "🎁 Hộp Quà Bí Mật", "🐻 Gấu Bắc Cực", "🔔 Chuông Leng Keng", "🍭 Kẹo Gậy Ngọt Ngào", "❄️ Bông Tuyết Tí Hon", "🛷 Xe Trượt Tuyết Thần Tốc", "🦉 Cú Mèo Thông Thái", "🐿️ Sóc Nhanh Nhẹn", "☕ Hội Ca Cao Nóng", "🎄 Cây Thông Xanh Xanh"], renameHint: 'Bấm vào tên để đổi, 🎲 để lấy tên ngẫu nhiên',
      welcome: '👋 Chào mừng đến phòng <b>{room}</b>!<br>Đội của bạn: {team}',
      newPic: '🔄 Đổi hình khác', newPicTitle: '🔄 Đổi sang hình khác?', newPicText: 'Hình này đã vẽ rồi? Máy sẽ chọn hình mới, đếm giờ lại từ đầu và xoá bảng vẽ của hai đội.', newPicYes: '✅ Đổi hình', adminTitle: '🔐 Quản trị phòng', adminLogin: '🔐 Vào trang quản trị', adminPw: 'Mật khẩu', adminEnter: 'Vào', wrongPw: 'Sai mật khẩu rồi 🙈', selectAll: 'Chọn tất cả', deleteSelected: '🗑️ Xoá phòng đã chọn ({n})', refresh: '🔄 Tải lại', delete: 'Xoá', admRoom: 'Phòng', admStatus: 'Trạng thái', admWho: 'Đang online', admPhase: 'Giai đoạn', admCreated: 'Tạo lúc', admJump: 'Vào phòng', admOpenHost: 'Mở màn hình lớn (C)', admActive: '🟢 Đang chơi', admIdle: '⚪ Trống', admSummary: '{n} phòng, {a} phòng đang có người online', admEmpty: 'Chưa có phòng nào.', admLoadErr: 'Không đọc được danh sách phòng. Kiểm tra Rules của Firebase.', admDelErr: 'Không xoá được.', admDelTitle: '🗑️ Xoá {n} phòng?', admDelText: 'Phòng: {rooms}. Xoá rồi thì không lấy lại được.', admDelActive: '⚠️ {n} phòng đang có người chơi!', ph_lobby: 'Phòng chờ', ph_drawing: 'Đang vẽ', ph_collect: 'Thu bài', ph_reveal: 'Chấm vỗ tay', ph_roundEnd: 'Hết lượt', ph_final: 'Kết thúc', cancel: 'Thôi',
      pausedP: '⏸️ Tạm dừng một chút…<br><small>Chờ người dẫn bấm chơi tiếp nhé!</small>',
      resume: '▶️ Chơi tiếp',
      pause: '⏸️ Tạm dừng',
      penOnlyHint: 'Bật khi vẽ bằng bút cảm ứng: chạm tay hoặc lòng bàn tay lên màn hình sẽ không vẽ ra nét.',
      eraser: '🧽 Cục tẩy',
      back: '← Quay lại',
      showJoin: '🙋 Vào phòng có sẵn',
      rejoinBtn: '📱 Vào lại', watchBtn: '👀 Link khán giả', watchTitle: '👀 Xem cùng khán giả', watchHint: 'Quét mã hoặc mở link này trên máy khác để xem trò chơi giống màn hình lớn. Máy đó chỉ xem, không điều khiển được.', watchBadge: '👀 Đang xem (khán giả)', watchShort: 'Khán giả', watchWaitClap: 'Chờ máy chủ đo tiếng vỗ tay… 👂', rejoinTitle: '📱 {team} vào lại phòng', rejoinHint: 'Máy bị mất mạng? Quét mã này bằng máy của đội để vào lại. Hình đang vẽ vẫn được giữ nguyên.',
      congrats: ['🎉 Hoan hô!', '🌟 Giỏi quá!', '🥳 Tuyệt vời!', '👏 Xuất sắc!'], congratsChamp: '🏆 Chúc mừng nhà vô địch!',
      title: 'Santa Picasso', appTitle: 'Santa Picasso', ttlLobby: '🔑 Phòng {room} · Phòng chờ', ttlDraw: '✏️ Đang vẽ · Lượt {r}', ttlReveal: '👏 Chấm vỗ tay · Lượt {r}', ttlResult: '🏆 Kết quả lượt {r}', ttlFinal: '🏆 Chung cuộc', ttlPlayer: '🎨 Bảng vẽ · {team}', ttlAdmin: '🔐 Quản trị phòng', ttlSettings: '⚙️ Cài đặt', grpEasy: '🟢 Dễ', grpMedium: '🟠 Vừa', grpCount: '{n}/{t}', ttlHelp: "❓ Hướng dẫn", helpTitle: "❓ Hướng dẫn", helpStep: "Bước {n}/{t}", helpSteps: [{"t": "Chuẩn bị 3 máy", "b": ["<b>Máy C</b> (laptop hoặc TV có micro) đặt trước mọi người: mở trang này và bấm <b>✨ Tạo phòng chơi</b>.", "<b>Máy A</b> và <b>máy B</b> (iPad) là bảng vẽ của hai đội.", "Cả 3 máy cần có mạng. Không cần cài đặt gì."]}, {"t": "Phòng chờ trên máy C", "b": ["Máy C hiện <b>mã phòng</b> và 2 mã QR, mỗi đội một mã.", "Bấm vào tên đội để đổi tên, hoặc bấm 🎲 để lấy tên vui ngẫu nhiên.", "Chọn thời gian vẽ, số lượt và thời gian vỗ tay."]}, {"t": "Đội A và B vào phòng", "b": ["Dùng camera iPad quét mã QR của đội mình.", "Màn hình chào hiện tên phòng và tên đội, bấm <b>🚀 Vào chơi!</b>", "Không quét được? Bấm <b>🙋 Vào phòng có sẵn</b> rồi gõ mã phòng.", "Khi cả hai đội <b>sẵn sàng</b>, máy C bấm <b>🎮 Bắt đầu chơi!</b>"]}, {"t": "Luật vẽ", "b": ["Máy C hiện hình ông già Noel và đồng hồ đếm ngược.", "<b>Người vẽ ngồi quay lưng</b>, không được nhìn hình mẫu 🙈.", "Đồng đội nhìn hình và <b>tả bằng lời</b> cho người vẽ, không được chỉ tay.", "Máy C có nút ⏸️ Tạm dừng, ⏹️ Dừng sớm, 🔄 Đổi hình khác và 📱 Vào lại (khi iPad rớt mạng)."]}, {"t": "Bảng vẽ", "b": ["Chọn màu ở cột bên trái, chọn nét Mảnh, Vừa hoặc Đậm.", "🪣 Thùng sơn: chạm vào một vùng kín để tô màu.", "🧽 Cục tẩy, ↩️ Quay lại, 🗑️ Vẽ lại từ đầu.", "Hết giờ thì bản vẽ <b>tự gửi</b> lên máy C."]}, {"t": "Chấm điểm bằng tiếng vỗ tay", "b": ["Máy C lần lượt hiện bản vẽ của từng đội, bên cạnh là hình mẫu.", "Bấm <b>🎤 Đo tiếng vỗ tay!</b> Cả phòng im lặng một chút, đếm 3-2-1 rồi vỗ tay thật to 👏.", "Lần đầu, trình duyệt hỏi quyền dùng micro: bấm <b>Cho phép</b>.", "Đo xong, bấm <b>Tiếp theo</b> để chấm đội kia."]}, {"t": "Kết quả", "b": ["Đội được vỗ tay to hơn sẽ <b>thắng lượt</b> đó, có pháo hoa 🎆.", "Bấm <b>➜ Lượt sau</b> để chơi tiếp với hình mới.", "Hết các lượt, máy C công bố <b>đội vô địch</b> 🏆."]}, {"t": "Mẹo hay", "b": ["<b>👀 Khán giả</b> (đầu thanh bên trái máy C): chia sẻ mã QR để người khác xem trên máy của họ.", "<b>⚙️ Cài đặt</b>: chọn hình nào được dùng trong trò chơi.", "Dải đỏ <b>📡 Mất mạng</b> nghĩa là đang kết nối lại. Bản vẽ không bị mất.", "Đổi ngôn ngữ VI / EN / DE ở đáy thanh bên trái."]}], settingsTitle: '⚙️ Cài đặt', picAll: '☑️ Chọn hết', picNone: '⬜ Bỏ chọn hết', picSub: '🖼️ Hình dùng trong trò chơi: {n}/{t} hình được chọn. Bỏ dấu tích để không dùng hình đó.', picNeedOne: '⚠️ Cần giữ ít nhất 1 hình để chơi nhé!', offline: '📡 Mất mạng… đang kết nối lại. Bản vẽ sẽ tự gửi khi có mạng.', 
      tagline: 'Người vẽ không được nhìn hình mẫu 🙈, chỉ vẽ theo lời đồng đội kể. Ai được vỗ tay to nhất sẽ thắng! 👏',
      hostCardTitle: '📺 Màn hình lớn (C)', hostCardText: 'Hiện hình ông già Noel, đồng hồ và nghe tiếng vỗ tay.',
      createRoom: '✨ Tạo phòng chơi', playerCardTitle: '✏️ Bảng vẽ của đội (A / B)', roomCode: '🔑 Mã phòng', roomPh: 'VD: KQ7M',
      team: 'Đội', teamNameOpt: '🏷️ Tên đội (nếu thích)', teamNamePh: 'VD: Tuần Lộc Siêu Tốc', join: '🚀 Vào chơi!',
      enterRoom: 'Nhập mã phòng trước nhé! 🔑', roomNotFound: 'Ơ, không thấy phòng {room} 🤔',
      roomCodeLbl: '🔑 Mã phòng:', scanHint: 'Bảng vẽ A và B: quét mã QR 📷 rồi bấm <b>Vào chơi!</b>',
      orHome: 'Hoặc mở trang chủ trên máy A/B, nhập mã phòng và chọn đội.',
      connected: 'sẵn sàng! 🎉', notJoined: 'đang chờ… ⏳', submitted: 'vẽ xong rồi! ✅', drawingNow: 'đang vẽ… ✏️', disconnected: 'mất kết nối 😟',
      setDur: '⏱️ Thời gian vẽ (phút)', setRounds: '🔁 Số lượt', setMeasure: '👏 Thời gian vỗ tay (giây)', start: '🎮 Bắt đầu chơi!',
      micHint: '🎤 Nhớ bấm “Cho phép” micro để máy nghe tiếng vỗ tay nhé.',
      micFail: 'Không mở được micro ({err}). Bạn vẫn chơi được và nhập điểm tay.',
      round: 'Lượt', timeUp: '⏰ Hết giờ!', stopEarly: '⏹️ Dừng sớm', model: 'Hình mẫu', noDrawing: 'Đội này chưa gửi hình 😢',
      pressMeasure: 'Sẵn sàng vỗ tay chưa? 👐', measured: 'Xong rồi! 🎉', measure: '🎤 Đo tiếng vỗ tay!', remeasure: '🔁 Đo lại',
      manual: '✍️ Sửa:', save: 'Lưu', quiet: '🤫 Suỵt… cả nhà im lặng một chút nhé!', clapNow: '👏 VỖ TAY THẬT TO NÀO! 📣',
      secLeft: 'Còn {s} giây… 👏', result: 'Tuyệt vời: {n} tiếng vỗ tay! 🎉', micErr: 'Không dùng được micro: {err}. Hãy nhập điểm tay.',
      nextTeam: 'Tiếp theo: {team} ➜', seeRound: '🏁 Xem ai thắng!', noImg: 'Không có hình',
      roundsWon: '{n} lượt thắng ⭐', champion: '🏆 {team} là nhà vô địch! 🏆', drawAll: '🤝 Hai đội hoà nhau! Giỏi quá! 🤝',
      finalScore: 'Kết quả: {a} ⭐ – {b} ⭐', lastRound: ' · Lượt cuối: {a} 👏 – {b} 👏', playAgain: '🔄 Chơi lại nào!',
      roundDraw: 'Lượt {r}: Hoà nhau! 🤝', roundWin: 'Lượt {r}: {team} thắng! 🎉', score: '⭐ {A} {a} – {b} {B} ⭐', nextRound: '➜ Lượt {r}',
      thin: '✏️ Mảnh', mid: '🖊️ Vừa', thick: '🖍️ Đậm', undo: '↩️ Quay lại', clear: '🗑️ Vẽ lại từ đầu', clearConfirm: 'Chắc chưa? Bấm lần nữa 🗑️', penOnly: '✋ Không nhận ngón tay',
      sending: '📤 Đang gửi tranh…', waitStart: '🎉 {team} đã vào phòng <b>{room}</b>!<br><br>Chờ một chút nhé…<br><small>Người vẽ ơi, quay lưng lại màn hình lớn nhé, đừng nhìn trộm! 🙈</small>',
      waitOthers: '✅ Vẽ xong rồi! Chờ đội bạn nhé… ⏳', judgingYou: '🌟 Tranh của đội bạn đang lên màn hình!<br>Vỗ tay thật to nào! 👏👏👏',
      judgingOther: '👀 Đang xem tranh của đội bạn kia…', youWinRound: '🎉 Đội bạn thắng lượt {r}! Siêu quá!', roundDrawP: '🤝 Lượt {r} hoà nhau!',
      loseRound: 'Lượt {r}: lượt sau cố lên nhé! 💪', youChamp: '🏆 Đội bạn là nhà vô địch! 🏆', otherChamp: 'Hết giờ chơi! Cả hai đội đều giỏi lắm! 🌟', drawP: '🤝 Hoà nhau! Giỏi quá!',
      localMode: 'Chế độ thử: chưa cấu hình Firebase, chỉ chơi được giữa các tab trên cùng trình duyệt.', fbError: 'Lỗi kết nối Firebase: ',
      poses: ['Vẫy tay chào, tay kia ôm hộp quà', 'Dang tay trái, tay phải giơ cao ngôi sao', 'Chống gậy kẹo, tay kia xoa bụng',
        'Vác bao quà trên vai, tay kia vẫy', 'Đứng một chân, giơ cao cái chuông', 'Nhảy lên, cầm bóng bay',
        'Hai tay ôm cây thông nhỏ', 'Cầm cốc cacao nóng, tay kia chống hông', 'Đứng trên mái nhà cạnh ống khói đang bốc khói, vác bao quà, trời đêm có trăng và sao', 'Cầm cốc cacao, đứng trước lò sưởi có lửa, trên lò treo hai chiếc tất đỏ và xanh', 'Vẫy tay, tay kia chỉ vào người tuyết đội mũ đen, quàng khăn đỏ, mũi cà rốt', 'Chống gậy kẹo, đứng trước ba ngọn núi tuyết, có mặt trời và hai cây thông nhỏ', 'Giơ ngôi sao bên cạnh cây thông Noel lớn có quả châu, dưới gốc có hai hộp quà', 'Giơ cái chuông, đứng cạnh chiếc xe trượt tuyết màu đỏ chở đầy quà', 'Ôm hộp quà, vẫy tay trước ngôi nhà có cửa sổ sáng đèn và vòng hoa trên cửa', 'Nhảy lên cầm bóng bay, đứng cạnh cột đèn đường trong đêm tuyết, có một cây thông'],
    },
    en: {
      fill: '🪣 Paint bucket',
      teamNames: ["🦌 Speedy Reindeers", "⛄ Jolly Snowmen", "🐧 Dancing Penguins", "🍪 Gingerbread Gang", "🧝 Cheeky Elves", "🌟 Twinkle Stars", "🎁 Mystery Gifts", "🐻 Polar Bears", "🔔 Jingle Bells", "🍭 Sweet Candy Canes", "❄️ Tiny Snowflakes", "🛷 Super Sleds", "🦉 Wise Owls", "🐿️ Speedy Squirrels", "☕ Hot Cocoa Crew", "🎄 Green Christmas Trees"], renameHint: 'Tap a name to change it, 🎲 for a random one',
      welcome: '👋 Welcome to room <b>{room}</b>!<br>Your team: {team}',
      newPic: '🔄 New picture', newPicTitle: '🔄 Switch to a new picture?', newPicText: 'Already drawn this one? We\'ll pick a new picture, restart the timer and clear both boards.', newPicYes: '✅ New picture', adminTitle: '🔐 Room admin', adminLogin: '🔐 Admin login', adminPw: 'Password', adminEnter: 'Enter', wrongPw: 'Wrong password 🙈', selectAll: 'Select all', deleteSelected: '🗑️ Delete selected ({n})', refresh: '🔄 Refresh', delete: 'Delete', admRoom: 'Room', admStatus: 'Status', admWho: 'Online', admPhase: 'Phase', admCreated: 'Created', admJump: 'Open', admOpenHost: 'Open the big screen (C)', admActive: '🟢 Active', admIdle: '⚪ Idle', admSummary: '{n} rooms, {a} with people online', admEmpty: 'No rooms yet.', admLoadErr: 'Could not read the room list. Check the Firebase Rules.', admDelErr: 'Could not delete.', admDelTitle: '🗑️ Delete {n} room(s)?', admDelText: 'Rooms: {rooms}. This cannot be undone.', admDelActive: '⚠️ {n} of them have players online!', ph_lobby: 'Lobby', ph_drawing: 'Drawing', ph_collect: 'Collecting', ph_reveal: 'Applause', ph_roundEnd: 'Round over', ph_final: 'Finished', cancel: 'Cancel',
      pausedP: '⏸️ Short break…<br><small>Wait for the host to continue!</small>',
      resume: '▶️ Continue',
      pause: '⏸️ Pause',
      penOnlyHint: 'Turn on when drawing with a stylus: fingers or a palm resting on the screen will not draw.',
      eraser: '🧽 Eraser',
      back: '← Back',
      showJoin: '🙋 Join a room',
      rejoinBtn: '📱 Rejoin', watchBtn: '👀 Spectator link', watchTitle: '👀 Watch the game', watchHint: 'Scan this or open the link on another device to watch the game like the big screen. That device can only watch, not control.', watchBadge: '👀 Watching (spectator)', watchShort: 'Viewer', watchWaitClap: 'Waiting for the big screen to measure the applause… 👂', rejoinTitle: '📱 {team}: join again', rejoinHint: "Lost internet? Scan this with the team's device to get back in. The drawing is kept.",
      congrats: ['🎉 Hooray!', '🌟 Well done!', '🥳 Awesome!', '👏 Brilliant!'], congratsChamp: '🏆 Congratulations, champions!',
      title: 'Santa Picasso', appTitle: 'Santa Picasso', ttlLobby: '🔑 Room {room} · Lobby', ttlDraw: '✏️ Drawing · Round {r}', ttlReveal: '👏 Applause · Round {r}', ttlResult: '🏆 Round {r} results', ttlFinal: '🏆 Final results', ttlPlayer: '🎨 Drawing board · {team}', ttlAdmin: '🔐 Room admin', ttlSettings: '⚙️ Settings', grpEasy: '🟢 Easy', grpMedium: '🟠 Medium', grpCount: '{n}/{t}', ttlHelp: "❓ Help", helpTitle: "❓ How to play", helpStep: "Step {n}/{t}", helpSteps: [{"t": "Get 3 devices ready", "b": ["<b>Device C</b> (a laptop or TV with a microphone) faces everyone: open this page and tap <b>✨ Make a game room</b>.", "<b>Device A</b> and <b>device B</b> (iPads) are the two teams' drawing boards.", "All 3 need internet. Nothing to install."]}, {"t": "The lobby on device C", "b": ["Device C shows the <b>room code</b> and 2 QR codes, one per team.", "Tap a team name to rename it, or tap 🎲 for a random fun name.", "Choose the drawing time, the number of rounds and the clapping time."]}, {"t": "Teams A and B join", "b": ["Scan your team's QR code with the iPad camera.", "A welcome screen shows the room and team: tap <b>🚀 Let's play!</b>", "Can't scan? Tap <b>🙋 Join a room</b> and type the room code.", "When both teams are <b>ready</b>, device C taps <b>🎮 Start playing!</b>"]}, {"t": "Drawing rules", "b": ["Device C shows a Santa picture and a countdown.", "The <b>artist sits with their back</b> to it and must not peek 🙈.", "Teammates look at the picture and <b>describe it in words</b>, no pointing!", "Device C has ⏸️ Pause, ⏹️ Stop now, 🔄 New picture and 📱 Rejoin (if an iPad loses its connection)."]}, {"t": "The drawing board", "b": ["Pick a colour on the left, and a Thin, Medium or Thick line.", "🪣 Paint bucket: tap a closed area to fill it.", "🧽 Eraser, ↩️ Undo, 🗑️ Start over.", "When time is up, the drawing is <b>sent automatically</b> to device C."]}, {"t": "Score with applause", "b": ["Device C shows each team's drawing next to the original.", "Tap <b>🎤 Clap-o-meter!</b> Everyone stays quiet for a moment, then 3-2-1, clap loudly 👏.", "The first time, the browser asks for the microphone: tap <b>Allow</b>.", "Then tap <b>Next</b> to score the other team."]}, {"t": "Results", "b": ["The team with the louder applause <b>wins the round</b>, with fireworks 🎆.", "Tap <b>➜ Next round</b> to play on with a new picture.", "After the last round, device C crowns the <b>champion</b> 🏆."]}, {"t": "Handy tips", "b": ["<b>👀 Viewers</b> (top of the left bar on device C): share a QR code so others can watch on their own device.", "<b>⚙️ Settings</b>: choose which pictures are used.", "A red <b>📡 Connection lost</b> bar means it is reconnecting. Drawings are not lost.", "Switch language VI / EN / DE at the bottom of the left bar."]}], settingsTitle: '⚙️ Settings', picAll: '☑️ Select all', picNone: '⬜ Clear all', picSub: '🖼️ Pictures used in the game: {n}/{t} selected. Untick a picture to leave it out.', picNeedOne: '⚠️ Keep at least 1 picture to play!', offline: '📡 Connection lost… reconnecting. Drawings will be sent when it is back.', 
      tagline: "The artist can't see the picture 🙈 and draws only from the team's description. The loudest clapping wins! 👏",
      hostCardTitle: '📺 Big screen (C)', hostCardText: 'Shows Santa, the timer, and listens to the clapping.',
      createRoom: '✨ Make a game room', playerCardTitle: '✏️ Team drawing board (A / B)', roomCode: '🔑 Room code', roomPh: 'e.g. KQ7M',
      team: 'Team', teamNameOpt: '🏷️ Team name (if you like)', teamNamePh: 'e.g. Speedy Reindeers', join: '🚀 Let\'s play!',
      enterRoom: 'Type the room code first! 🔑', roomNotFound: 'Oops, can\'t find room {room} 🤔',
      roomCodeLbl: '🔑 Room code:', scanHint: 'Boards A and B: scan the QR code 📷, then tap <b>Let\'s play!</b>',
      orHome: 'Or open the home page on A/B, enter the room code and choose a team.',
      connected: 'ready! 🎉', notJoined: 'waiting… ⏳', submitted: 'all done! ✅', drawingNow: 'drawing… ✏️', disconnected: 'connection lost 😟',
      setDur: '⏱️ Drawing time (min)', setRounds: '🔁 Rounds', setMeasure: '👏 Clapping time (sec)', start: '🎮 Start playing!',
      micHint: '🎤 Tap “Allow” for the microphone so we can hear the clapping.',
      micFail: 'Could not open the microphone ({err}). You can still play and enter scores manually.',
      round: 'Round', timeUp: '⏰ Time\'s up!', stopEarly: '⏹️ Stop now', model: 'Santa', noDrawing: 'No picture from this team 😢',
      pressMeasure: 'Ready to clap? 👐', measured: 'Done! 🎉', measure: '🎤 Clap-o-meter!', remeasure: '🔁 Again',
      manual: '✍️ Fix:', save: 'Save', quiet: '🤫 Shhh… everybody quiet for a second!', clapNow: '👏 CLAP AS LOUD AS YOU CAN! 📣',
      secLeft: '{s} seconds left… 👏', result: 'Wow: {n} claps! 🎉', micErr: 'Microphone unavailable: {err}. Please enter the score manually.',
      nextTeam: 'Next: {team} ➜', seeRound: '🏁 Who won?', noImg: 'No drawing',
      roundsWon: '{n} rounds won ⭐', champion: '🏆 {team} is the champion! 🏆', drawAll: '🤝 It\'s a tie! Great job, everyone! 🤝',
      finalScore: 'Final: {a} ⭐ – {b} ⭐', lastRound: ' · Last round: {a} 👏 – {b} 👏', playAgain: '🔄 Play again!',
      roundDraw: 'Round {r}: It\'s a tie! 🤝', roundWin: 'Round {r}: {team} wins! 🎉', score: '⭐ {A} {a} – {b} {B} ⭐', nextRound: '➜ Round {r}',
      thin: '✏️ Thin', mid: '🖊️ Medium', thick: '🖍️ Thick', undo: '↩️ Undo', clear: '🗑️ Start over', clearConfirm: 'Sure? Tap again 🗑️', penOnly: '✋ Ignore fingers',
      sending: '📤 Sending your picture…', waitStart: '🎉 {team} joined room <b>{room}</b>!<br><br>Get ready…<br><small>Artist, turn your back to the big screen. No peeking! 🙈</small>',
      waitOthers: '✅ All done! Waiting for the other team… ⏳', judgingYou: '🌟 Your picture is on the big screen!<br>Clap really loud! 👏👏👏',
      judgingOther: '👀 Looking at the other team\'s picture…', youWinRound: '🎉 Your team won round {r}! Awesome!', roundDrawP: '🤝 Round {r} is a tie!',
      loseRound: 'Round {r}: you can do it next time! 💪', youChamp: '🏆 Your team are the champions! 🏆', otherChamp: 'Game over! Both teams did great! 🌟', drawP: '🤝 It\'s a tie! Great job!',
      localMode: 'Test mode: Firebase is not configured, works only between tabs in this browser.', fbError: 'Firebase connection error: ',
      poses: ['Waving, holding a gift box', 'Left arm out, right hand raising a star', 'Leaning on a candy cane, rubbing his belly',
        'Sack over the shoulder, waving', 'Standing on one leg, ringing a bell', 'Jumping with a balloon',
        'Hugging a small Christmas tree', 'Holding hot cocoa, other hand on hip', 'Standing on a roof next to a smoking chimney, carrying a sack, at night with a moon and stars', 'Holding a mug of cocoa in front of a burning fireplace with a red and a green stocking', 'Waving, the other hand pointing at a snowman with a black hat, red scarf and carrot nose', 'Leaning on a candy cane in front of three snowy mountains, with a sun and two little pine trees', 'Holding up a star next to a big Christmas tree with baubles and two presents underneath', 'Ringing a bell next to a red sleigh full of presents', 'Holding a gift and waving in front of a house with a glowing window and a wreath on the door', 'Jumping with a balloon next to a street lamp on a snowy night, with one pine tree'],
    },
    de: {
      fill: '🪣 Farbeimer',
      teamNames: ["🦌 Flinke Rentiere", "⛄ Lustige Schneemänner", "🐧 Tanzende Pinguine", "🍪 Lebkuchen-Bande", "🧝 Freche Wichtel", "🌟 Funkelsterne", "🎁 Geheime Geschenke", "🐻 Eisbären", "🔔 Klingelglöckchen", "🍭 Süße Zuckerstangen", "❄️ Kleine Schneeflocken", "🛷 Superschlitten", "🦉 Kluge Eulen", "🐿️ Flinke Eichhörnchen", "☕ Kakao-Crew", "🎄 Grüne Tannenbäume"], renameHint: 'Auf den Namen tippen zum Ändern, 🎲 für einen Zufallsnamen',
      welcome: '👋 Willkommen im Raum <b>{room}</b>!<br>Dein Team: {team}',
      newPic: '🔄 Anderes Bild', newPicTitle: '🔄 Anderes Bild nehmen?', newPicText: 'Dieses Bild schon gemalt? Es kommt ein neues Bild, die Zeit beginnt neu und beide Malbretter werden geleert.', newPicYes: '✅ Neues Bild', adminTitle: '🔐 Raumverwaltung', adminLogin: '🔐 Admin-Anmeldung', adminPw: 'Passwort', adminEnter: 'Los', wrongPw: 'Falsches Passwort 🙈', selectAll: 'Alle auswählen', deleteSelected: '🗑️ Auswahl löschen ({n})', refresh: '🔄 Neu laden', delete: 'Löschen', admRoom: 'Raum', admStatus: 'Status', admWho: 'Online', admPhase: 'Phase', admCreated: 'Erstellt', admJump: 'Öffnen', admOpenHost: 'Großen Bildschirm (C) öffnen', admActive: '🟢 Aktiv', admIdle: '⚪ Leer', admSummary: '{n} Räume, {a} mit Leuten online', admEmpty: 'Noch keine Räume.', admLoadErr: 'Raumliste nicht lesbar. Bitte die Firebase-Rules prüfen.', admDelErr: 'Löschen fehlgeschlagen.', admDelTitle: '🗑️ {n} Raum/Räume löschen?', admDelText: 'Räume: {rooms}. Das kann man nicht rückgängig machen.', admDelActive: '⚠️ In {n} davon wird gerade gespielt!', ph_lobby: 'Warteraum', ph_drawing: 'Malen', ph_collect: 'Einsammeln', ph_reveal: 'Applaus', ph_roundEnd: 'Runde vorbei', ph_final: 'Fertig', cancel: 'Abbrechen',
      pausedP: '⏸️ Kurze Pause…<br><small>Warte, bis die Spielleitung weitermacht!</small>',
      resume: '▶️ Weiter',
      pause: '⏸️ Pause',
      penOnlyHint: 'Beim Malen mit Stift einschalten: Finger oder Handballen auf dem Bildschirm malen dann nicht.',
      eraser: '🧽 Radiergummi',
      back: '← Zurück',
      showJoin: '🙋 Raum beitreten',
      rejoinBtn: '📱 Wieder rein', watchBtn: '👀 Zuschauer-Link', watchTitle: '👀 Zuschauen', watchHint: 'Code scannen oder Link auf einem anderen Gerät öffnen, um wie auf dem großen Bildschirm zuzuschauen. Dort kann man nur zuschauen, nicht steuern.', watchBadge: '👀 Zuschauer-Modus', watchShort: 'Zuschauer', watchWaitClap: 'Warte, bis der große Bildschirm den Applaus misst… 👂', rejoinTitle: '📱 {team}: wieder beitreten', rejoinHint: 'Internet weg? Diesen Code mit dem Gerät des Teams scannen. Das Bild bleibt erhalten.',
      congrats: ['🎉 Hurra!', '🌟 Super gemacht!', '🥳 Toll!', '👏 Spitze!'], congratsChamp: '🏆 Herzlichen Glückwunsch, Sieger!',
      title: 'Santa Picasso', appTitle: 'Santa Picasso', ttlLobby: '🔑 Raum {room} · Warteraum', ttlDraw: '✏️ Malen · Runde {r}', ttlReveal: '👏 Applaus · Runde {r}', ttlResult: '🏆 Ergebnis Runde {r}', ttlFinal: '🏆 Endergebnis', ttlPlayer: '🎨 Malbrett · {team}', ttlAdmin: '🔐 Raumverwaltung', ttlSettings: '⚙️ Einstellungen', grpEasy: '🟢 Leicht', grpMedium: '🟠 Mittel', grpCount: '{n}/{t}', ttlHelp: "❓ Hilfe", helpTitle: "❓ So geht's", helpStep: "Schritt {n}/{t}", helpSteps: [{"t": "3 Geräte vorbereiten", "b": ["<b>Gerät C</b> (Laptop oder Fernseher mit Mikrofon) steht vor allen: diese Seite öffnen und <b>✨ Spielraum erstellen</b> tippen.", "<b>Gerät A</b> und <b>Gerät B</b> (iPads) sind die Malbretter der beiden Teams.", "Alle 3 brauchen Internet. Nichts zu installieren."]}, {"t": "Warteraum auf Gerät C", "b": ["Gerät C zeigt den <b>Raumcode</b> und 2 QR-Codes, einen pro Team.", "Auf den Teamnamen tippen zum Ändern, oder 🎲 für einen lustigen Zufallsnamen.", "Malzeit, Anzahl der Runden und Klatschzeit einstellen."]}, {"t": "Team A und B treten bei", "b": ["Den QR-Code des eigenen Teams mit der iPad-Kamera scannen.", "Ein Willkommensbild zeigt Raum und Team: <b>🚀 Los geht's!</b> tippen.", "Scannen klappt nicht? <b>🙋 Raum beitreten</b> tippen und den Raumcode eingeben.", "Wenn beide Teams <b>bereit</b> sind, tippt Gerät C auf <b>🎮 Spiel starten!</b>"]}, {"t": "Malregeln", "b": ["Gerät C zeigt ein Weihnachtsmann-Bild und einen Countdown.", "Der <b>Maler sitzt mit dem Rücken</b> dazu und darf nicht schauen 🙈.", "Die Teamkollegen schauen auf das Bild und <b>beschreiben es mit Worten</b>, nicht zeigen!", "Gerät C hat ⏸️ Pause, ⏹️ Jetzt stoppen, 🔄 Anderes Bild und 📱 Wieder rein (wenn ein iPad die Verbindung verliert)."]}, {"t": "Das Malbrett", "b": ["Links eine Farbe wählen, dazu Dünn, Mittel oder Dick.", "🪣 Farbeimer: auf eine geschlossene Fläche tippen zum Ausmalen.", "🧽 Radiergummi, ↩️ Zurück, 🗑️ Neu anfangen.", "Ist die Zeit um, wird das Bild <b>automatisch</b> an Gerät C geschickt."]}, {"t": "Punkte mit Applaus", "b": ["Gerät C zeigt jedes Teambild neben der Vorlage.", "<b>🎤 Klatsch-o-Meter!</b> tippen. Kurz ganz leise sein, dann 3-2-1 und laut klatschen 👏.", "Beim ersten Mal fragt der Browser nach dem Mikrofon: <b>Erlauben</b> tippen.", "Danach <b>Weiter</b> tippen für das andere Team."]}, {"t": "Ergebnis", "b": ["Das Team mit dem lauteren Applaus <b>gewinnt die Runde</b>, mit Feuerwerk 🎆.", "<b>➜ Nächste Runde</b> tippen, um mit einem neuen Bild weiterzuspielen.", "Nach der letzten Runde kürt Gerät C den <b>Champion</b> 🏆."]}, {"t": "Gute Tipps", "b": ["<b>👀 Zuschauer</b> (oben in der linken Leiste von Gerät C): QR-Code teilen, damit andere auf ihrem Gerät zuschauen.", "<b>⚙️ Einstellungen</b>: wählen, welche Bilder benutzt werden.", "Ein roter Balken <b>📡 Keine Verbindung</b> heißt: es verbindet neu. Bilder gehen nicht verloren.", "Sprache VI / EN / DE unten in der linken Leiste wechseln."]}], settingsTitle: '⚙️ Einstellungen', picAll: '☑️ Alle wählen', picNone: '⬜ Alle abwählen', picSub: '🖼️ Bilder im Spiel: {n}/{t} ausgewählt. Haken entfernen, um ein Bild wegzulassen.', picNeedOne: '⚠️ Mindestens 1 Bild muss bleiben!', offline: '📡 Keine Verbindung… verbinde neu. Bilder werden gesendet, sobald das Netz zurück ist.', 
      tagline: 'Der Maler darf die Vorlage nicht sehen 🙈 und malt nur nach der Beschreibung des Teams. Wer den lautesten Applaus bekommt, gewinnt! 👏',
      hostCardTitle: '📺 Großer Bildschirm (C)', hostCardText: 'Zeigt den Weihnachtsmann und die Uhr und hört den Applaus.',
      createRoom: '✨ Spielraum erstellen', playerCardTitle: '✏️ Malbrett vom Team (A / B)', roomCode: '🔑 Raumcode', roomPh: 'z. B. KQ7M',
      team: 'Team', teamNameOpt: '🏷️ Teamname (wenn ihr wollt)', teamNamePh: 'z. B. Flinke Rentiere', join: '🚀 Los geht\'s!',
      enterRoom: 'Gib zuerst den Raumcode ein! 🔑', roomNotFound: 'Hoppla, Raum {room} gibt es nicht 🤔',
      roomCodeLbl: '🔑 Raumcode:', scanHint: 'Malbretter A und B: QR-Code scannen 📷 und dann <b>Los geht\'s!</b> tippen',
      orHome: 'Oder auf A/B die Startseite öffnen, Raumcode eingeben und Team wählen.',
      connected: 'bereit! 🎉', notJoined: 'warten… ⏳', submitted: 'fertig! ✅', drawingNow: 'malt… ✏️', disconnected: 'Verbindung weg 😟',
      setDur: '⏱️ Malzeit (Min.)', setRounds: '🔁 Runden', setMeasure: '👏 Klatschzeit (Sek.)', start: '🎮 Spiel starten!',
      micHint: '🎤 Bitte das Mikrofon „Erlauben“, damit wir den Applaus hören.',
      micFail: 'Mikrofon konnte nicht geöffnet werden ({err}). Ihr könnt trotzdem spielen und Punkte von Hand eingeben.',
      round: 'Runde', timeUp: '⏰ Zeit ist um!', stopEarly: '⏹️ Jetzt stoppen', model: 'Vorlage', noDrawing: 'Kein Bild von diesem Team 😢',
      pressMeasure: 'Bereit zum Klatschen? 👐', measured: 'Fertig! 🎉', measure: '🎤 Klatsch-o-Meter!', remeasure: '🔁 Nochmal',
      manual: '✍️ Ändern:', save: 'Speichern', quiet: '🤫 Pssst… alle kurz ganz leise!', clapNow: '👏 KLATSCHT SO LAUT IHR KÖNNT! 📣',
      secLeft: 'Noch {s} Sekunden… 👏', result: 'Super: {n} Klatscher! 🎉', micErr: 'Mikrofon nicht verfügbar: {err}. Bitte Punkte von Hand eingeben.',
      nextTeam: 'Weiter: {team} ➜', seeRound: '🏁 Wer hat gewonnen?', noImg: 'Kein Bild',
      roundsWon: '{n} Runden gewonnen ⭐', champion: '🏆 {team} sind die Sieger! 🏆', drawAll: '🤝 Unentschieden! Toll gemacht! 🤝',
      finalScore: 'Endstand: {a} ⭐ – {b} ⭐', lastRound: ' · Letzte Runde: {a} 👏 – {b} 👏', playAgain: '🔄 Nochmal spielen!',
      roundDraw: 'Runde {r}: Unentschieden! 🤝', roundWin: 'Runde {r}: {team} gewinnen! 🎉', score: '⭐ {A} {a} – {b} {B} ⭐', nextRound: '➜ Runde {r}',
      thin: '✏️ Dünn', mid: '🖊️ Mittel', thick: '🖍️ Dick', undo: '↩️ Zurück', clear: '🗑️ Neu anfangen', clearConfirm: 'Sicher? Nochmal tippen 🗑️', penOnly: '✋ Finger ignorieren',
      sending: '📤 Bild wird geschickt…', waitStart: '🎉 {team} ist im Raum <b>{room}</b>!<br><br>Gleich geht es los…<br><small>Maler, dreh dich vom großen Bildschirm weg. Nicht schummeln! 🙈</small>',
      waitOthers: '✅ Fertig! Wir warten auf das andere Team… ⏳', judgingYou: '🌟 Euer Bild ist auf dem großen Bildschirm!<br>Klatscht ganz laut! 👏👏👏',
      judgingOther: '👀 Wir schauen das Bild vom anderen Team an…', youWinRound: '🎉 Ihr habt Runde {r} gewonnen! Super!', roundDrawP: '🤝 Runde {r} unentschieden!',
      loseRound: 'Runde {r}: nächstes Mal schafft ihr das! 💪', youChamp: '🏆 Ihr seid die Sieger! 🏆', otherChamp: 'Spiel vorbei! Beide Teams waren toll! 🌟', drawP: '🤝 Unentschieden! Toll gemacht!',
      localMode: 'Testmodus: Firebase ist nicht eingerichtet, funktioniert nur zwischen Tabs in diesem Browser.', fbError: 'Firebase-Verbindungsfehler: ',
      poses: ['Winkt und hält ein Geschenk', 'Linker Arm ausgestreckt, rechte Hand hebt einen Stern', 'Stützt sich auf eine Zuckerstange, reibt sich den Bauch',
        'Sack über der Schulter, winkt', 'Steht auf einem Bein und läutet eine Glocke', 'Springt mit einem Luftballon',
        'Umarmt einen kleinen Tannenbaum', 'Hält heißen Kakao, andere Hand an der Hüfte', 'Steht auf einem Dach neben einem rauchenden Schornstein, trägt einen Sack, nachts mit Mond und Sternen', 'Hält eine Tasse Kakao vor einem brennenden Kamin mit einem roten und einem grünen Strumpf', 'Winkt und zeigt mit der anderen Hand auf einen Schneemann mit schwarzem Hut, rotem Schal und Karottennase', 'Stützt sich auf eine Zuckerstange vor drei verschneiten Bergen, mit Sonne und zwei kleinen Tannen', 'Hält einen Stern neben einem großen Weihnachtsbaum mit Kugeln und zwei Geschenken darunter', 'Läutet eine Glocke neben einem roten Schlitten voller Geschenke', 'Hält ein Geschenk und winkt vor einem Haus mit hellem Fenster und Kranz an der Tür', 'Springt mit einem Luftballon neben einer Straßenlaterne in einer Schneenacht, mit einer Tanne'],
    }
  };
  const LANGS = [['vi', 'VI'], ['en', 'EN'], ['de', 'DE']];
  let lang = localStorage.getItem('santa-lang') || ((navigator.language || 'vi').slice(0, 2));
  if (!D[lang]) lang = 'en';

  function t(key, p) {
    let s = (D[lang][key] ?? D.vi[key] ?? key);
    if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]);
    return s;
  }
  function apply() {
    document.documentElement.lang = lang; document.title = t('title');
    document.querySelectorAll('[data-i18n]').forEach(e => e.textContent = t(e.dataset.i18n));
    document.querySelectorAll('[data-i18n-html]').forEach(e => e.innerHTML = t(e.dataset.i18nHtml));
    document.querySelectorAll('[data-i18n-ph]').forEach(e => e.placeholder = t(e.dataset.i18nPh));
    document.querySelectorAll('[data-i18n-title]').forEach(e => e.title = t(e.dataset.i18nTitle));
    document.querySelectorAll('#langSwitch button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
  }
  function set(l) { if (!D[l]) return; lang = l; localStorage.setItem('santa-lang', l); apply(); window.dispatchEvent(new Event('langchange')); }
  function mount() {
    const box = document.createElement('div'); box.id = 'langSwitch';
    box.innerHTML = LANGS.map(([k, lbl]) => `<button data-lang="${k}">${lbl}</button>`).join('');
    box.onclick = e => { const b = e.target.closest('button'); if (b) set(b.dataset.lang); };
    (document.getElementById('sideBottom') || document.body).appendChild(box); apply();
  }
  window.I18N = { t, set, apply, mount, get lang() { return lang; }, pose: i => D[lang].poses[i], teamNameAt: i => D[lang].teamNames[i % D[lang].teamNames.length], teamNameCount: () => D[lang].teamNames.length, pick: k => { const a = D[lang][k]; return a[Math.floor(Math.random() * a.length)]; } };
})();
