# santa-picasso
**Santa Picasso** is a fun Christmas drawing game where one player draws Santa Claus without ever seeing the picture, guided only by their teammates' descriptions. Using only those words and their imagination, they create hilarious masterpieces full of unexpected mistakes. Compare drawings, share laughs, and discover who can make the most recognizable Santa!


Game party cho 2–4 đội (mỗi đội một iPad, chọn số đội ở phòng chờ): một người vẽ trên laptop/iPad nhưng không được nhìn hình mẫu, đồng đội nhìn hình mẫu trên máy dẫn (C) và mô tả để người đó vẽ theo.
Hết giờ, máy C trình chiếu từng bài, đo tiếng vỗ tay của cả phòng bằng micro, đội được vỗ tay to hơn thắng round.

Mã nguồn dùng HTML, SCSS và TypeScript. Vite chạy dev server và tạo bản build trong `dist/`; GitHub Actions deploy bản build lên Firebase Hosting và GitHub Pages. Firebase Realtime Database dùng để nối các máy với nhau.

## Chơi thử ngay (không cần Firebase)
Mở https://santa-picasso.web.app, hoặc đặt `window.FIREBASE_CONFIG = null` trong `src/config.ts`, chạy Vite theo phần *Phát triển* bên dưới rồi mở `http://localhost:5000`. Chế độ này lưu dữ liệu trong localStorage của trình duyệt; để kết nối nhiều thiết bị, hãy cấu hình Firebase và chạy Database Emulator. Không mở `index.html` trực tiếp từ ổ đĩa.
Mở thêm 2 tab: tab 1 bấm **Tạo phòng mới**, tab 2 và 3 nhập mã phòng, chọn Đội A / Đội B.

## Chơi thật qua mạng: cấu hình Firebase (miễn phí, gói Spark)
1. Vào https://console.firebase.google.com → **Add project** (có thể tắt Google Analytics).
2. Menu **Build → Realtime Database → Create database** → chọn vị trí (vd. Singapore `asia-southeast1`) → *Start in locked mode*.
3. Tab **Rules**: dán nội dung file `database.rules.json` → **Publish**.
4. **Project settings (⚙️) → Your apps → Web (</>)** → đặt tên app → copy object `firebaseConfig`.
5. Mở `src/config.ts`, thay `window.FIREBASE_CONFIG` bằng config vừa copy (phải có `databaseURL`).

> Các khoá Firebase web không phải bí mật, đưa lên GitHub được. Rules ở trên cho phép ai biết mã phòng thì ghi vào phòng đó, đủ dùng cho tiệc. Thỉnh thoảng có thể xoá nhánh `rooms` trong console để dọn dữ liệu cũ.

## Hai chế độ: Firebase thật (online) hoặc Firebase Emulator (offline)
Trang tự chọn chế độ theo địa chỉ đang mở:

| Mở trang từ | Chế độ |
|---|---|
| Tên miền thật (GitHub Pages, ...) | **Online**: Firebase Realtime Database thật, như trước |
| `localhost`, IP nội bộ (`192.168.x.x`, `10.x.x.x`, `172.16–31.x.x`) hoặc `*.local` | **Offline**: Firebase Emulator chạy trên laptop |

Ép chế độ bằng tham số URL: `?mode=online` hoặc `?mode=emulator` (nhớ trong tab đó và được gắn vào link QR cho iPad).
Cạnh tên đội (bảng vẽ) và mã phòng (máy C) có icon nhỏ cho biết chế độ: 🌐 online, 🏠 offline.
Firebase SDK (`js/vendor/`) và font Baloo 2 (`fonts/`) đã nằm sẵn trong repo, nên trang tải được khi không có internet.

### Sơ đồ offline
- **Laptop** chạy Firebase Emulator (Realtime Database + Hosting), nối máy chiếu, làm **máy C**.
- **Router WLAN** (không cần internet) nối laptop và các iPad.
- **iPad** quét QR trên máy C, mở `http://<IP-laptop>:5000/?room=...`.

### Cài đặt trên laptop (làm một lần, LÚC CÒN INTERNET)
1. **Node.js 20 trở lên** (khuyên dùng bản LTS): https://nodejs.org
2. **Java JDK 21 trở lên** (Emulator viết bằng Java; firebase-tools sắp yêu cầu JDK 25, nên cài luôn 25 nếu được), vd. Temurin: https://adoptium.net. Kiểm tra: `java -version`.
3. **Firebase CLI**: `npm install -g firebase-tools` (kiểm tra: `firebase --version`).
4. Tải repo về laptop (hoặc chỉ cần các file `start-local.*`), mở terminal trong thư mục đó và **tải bản build offline**:
   - Windows: `start-local.bat update`
   - macOS / Linux: `./start-local.sh update`

   Lệnh này tải gói `santa-picasso-offline.zip` của lần deploy mới nhất (release `offline-latest` trên GitHub) vào thư mục `offline/`, rồi in ra phiên bản và commit. Laptop **không cần** cài công cụ build hay `npm install`. Muốn có bản mới hơn thì chạy lại `update` lúc có mạng.
5. Chạy thử `start-local` một lần lúc còn mạng: lần đầu, CLI **tải file Emulator (.jar) và Emulator UI từ internet** rồi lưu vào `~/.cache/firebase/emulators`. Các lần sau chạy được không cần mạng. Không cần `firebase login`.

### Cách nhanh: script `start-local`
Sau khi cài xong (phần trên), mỗi lần chơi chỉ cần:
- **Windows**: bấm đúp `start-local.bat`
- **macOS / Linux**: mở Terminal trong thư mục repo, chạy `./start-local.sh`

Script sẽ kiểm tra Node, Java, firebase-tools và bản build trong `offline/` (chưa có thì báo cách chạy `update`), in ra phiên bản build đang dùng, tự tìm IP LAN của laptop, in ra link cho máy C và iPad, chạy Emulator, rồi tự mở trình duyệt ở `http://localhost:5000/?lan=<IP>` (máy C). Mã QR cho iPad tự dùng IP này; cấu hình Emulator nằm trong `src/config.ts`.
Dừng bằng **Ctrl+C**: dữ liệu phòng được lưu vào `emulator-data/` và nạp lại ở lần chạy sau.
Vẫn cần làm bước IP tĩnh và mở cổng tường lửa bên dưới.

### Ngày chơi (không có internet)
1. **IP tĩnh cho laptop**: trong trang quản lý router, đặt *DHCP reservation* cho laptop (hoặc đặt IP tĩnh trong cài đặt mạng của laptop), vd. `192.168.50.10`. Script `start-local` tự gắn IP này vào link (`?lan=`).
2. **Mở cổng tường lửa** trên laptop cho mạng nội bộ: **5000** (trang web) và **9000** (Realtime Database). Cổng 4000 (Emulator UI) chỉ cần nếu muốn xem dữ liệu từ máy khác.
   - Windows (PowerShell chạy Admin):
     `New-NetFirewallRule -DisplayName "Santa Picasso" -Direction Inbound -Protocol TCP -LocalPort 5000,9000 -Action Allow -Profile Private`
     (và đặt mạng WLAN là *Private network*).
   - macOS: *System Settings → Network → Firewall*: khi được hỏi, bấm **Allow** cho `java` và `node`. Lưu ý trên macOS cổng 5000 có thể bị *AirPlay Receiver* chiếm: tắt nó trong *System Settings → General → AirDrop & Handoff*, hoặc đổi `hosting.port` trong `firebase.json`.
   - Linux (ufw): `sudo ufw allow 5000,9000/tcp`
3. Chạy `start-local` (xem trên). Script chạy Emulator với bản build trong `offline/` và tự lưu dữ liệu phòng vào `emulator-data/`.
4. **Máy C (laptop)**: mở **`http://localhost:5000/?lan=<IP>`** trong Chrome/Edge (script tự mở). Phải dùng `localhost` thì trình duyệt mới cho dùng micro (micro chỉ chạy trên HTTPS hoặc localhost). Mã QR cho iPad tự dùng IP trong `?lan=`.
5. **iPad**: kết nối WLAN của router, quét QR (hoặc mở `http://192.168.50.10:5000` rồi nhập mã phòng).
6. Xem/xoá dữ liệu: Emulator UI ở `http://localhost:4000`, hoặc trang quản trị 🔐 của game.

> Kiểm tra nhanh từ iPad: mở `http://192.168.50.10:9000/.json?ns=santa-picasso-default-rtdb` phải thấy chữ `null` hoặc dữ liệu JSON. Nếu không tải được là do tường lửa hoặc sai IP.
> Trang chạy trên localhost sẽ vào chế độ emulator; muốn dùng Firebase thật khi thử tại máy thì thêm `?mode=online`.

## Ảnh của bạn: thêm hình mẫu riêng
Trong **⚙️ Cài đặt** trên máy C có tab **⭐ Ảnh của bạn**. Người dẫn trò thêm ảnh để dùng thay (hoặc cùng) các hình có sẵn:
- **🖼️ Chọn ảnh từ máy** (chọn nhiều ảnh một lúc được), **dán link ảnh** rồi bấm **🔗 Thêm từ link**, hoặc **kéo thả** ảnh vào khung.
- Ảnh được lưu vào thư mục **`assets/custom/`** của game, kèm file `assets/custom/manifest.json` (bản build trong `offline/` đọc thẳng thư mục này qua một liên kết do `start-local` tạo). Lần sau mở trang (khởi động lại server), các ảnh này tự được tải thành bộ **⭐ Ảnh của bạn**.
- Lần đầu, Chrome/Edge hỏi thư mục lưu ảnh: chọn thư mục game (hoặc `assets/custom`) rồi bấm *Cho phép sửa*. Tính năng này cần **Chrome hoặc Edge** trên laptop.
- Ảnh quá lớn (trên 1600 px) được thu nhỏ khi lưu. Ảnh từ trang không cho tải về thì chỉ lưu đường link (cần internet lúc chơi, có dấu 🔗).
- Chép tay ảnh vào `assets/custom/` cũng được: mở lại ⚙️ Cài đặt trên máy C là ảnh được thêm vào danh sách. Đổi tên hiển thị bằng cách sửa `"name"` trong `manifest.json`.
- Bấm 🗑️ trên ảnh để xoá. Bỏ dấu tích ở tab 🟢 Dễ và 🟠 Vừa nếu chỉ muốn chơi bằng ảnh của mình.
- Ảnh trong `assets/custom/` không được đưa lên git. Muốn dùng trên GitHub Pages thì `git add -f assets/custom`.

## Link khán giả
Trên máy C có nút **👀 Khán giả** ở đầu thanh bên trái. Nút này hiện mã QR và link `?watch=MÃPHÒNG`. Máy mở link đó thấy mọi thứ giống máy C (hình mẫu, đồng hồ, bản vẽ, số tiếng vỗ tay trực tiếp, kết quả), nhưng không có nút điều khiển và không dùng micro.

## Trang quản trị
Bấm nút 🔐 ở thanh bên trái, nhập mật khẩu (mặc định `dvf2026`). Trang này liệt kê các phòng, phòng nào đang có người online, và cho xoá từng phòng hoặc xoá hàng loạt.
- Cần Rules có `"rooms": { ".read": true, ... }` (đã có trong `database.rules.json`).
- Mật khẩu chỉ là khoá nhẹ, được kiểm tra trong trình duyệt. Ai biết cách có thể đọc hoặc xoá dữ liệu phòng trực tiếp qua Firebase.
- 📌 **Lưu phòng**: bấm 📌 Lưu ở cột cuối để giữ phòng (và album các ván đã chơi) mãi mãi. Phòng không được lưu sẽ tự xoá 24 giờ sau lần dùng cuối (trừ khi đang có người online). Việc dọn phòng chạy khi mở trang quản trị và khi máy C tạo phòng mới. Các phòng tạo trước khi có tính năng này được tự đánh dấu 📌.
- Đổi mật khẩu: chạy `echo -n 'matkhaumoi' | shasum -a 256` rồi thay giá trị `ADMIN_HASH` trong `src/config.ts`.

## 💡 Trang góp ý & lộ trình

`https://santa-picasso.web.app/feedback` (hoặc `feedback.html`): ai cũng gửi được báo lỗi, ý tưởng, cải tiến hay nhận xét mà không cần vào phòng; xem góp ý của mọi người, tìm, lọc, bình chọn (mỗi trình duyệt 1 phiếu) và xem lộ trình (Mới gửi → Đang xem xét → Đã lên kế hoạch → Đang phát triển → Đang kiểm thử → Đã hoàn thành, hoặc Không triển khai). Bấm 🔐 trên trang, nhập mật khẩu quản trị để đổi trạng thái, trả lời hoặc xoá. Mật khẩu này chỉ khoá trong trình duyệt (như trang quản trị), chưa phải bảo mật thật.

## Phát triển: chạy, build và kiểm tra

Cần Node.js 20+ để chạy Vite và các công cụ build. Java 21+ chỉ cần khi chạy Firebase Emulator.

```sh
npm install
npm run dev
```

Mở `http://localhost:5000` để chơi; trang góp ý chạy tại `http://localhost:5000/feedback.html`. Vite biên dịch SCSS và TypeScript khi cần, phục vụ file nguồn trực tiếp và tự cập nhật trang khi sửa file. `npm run dev` chỉ chạy Vite, không tự khởi động Firebase Emulator.

Để dùng Database Emulator (cần Java 21+), mở terminal thứ hai và chạy:

```sh
npx firebase-tools@15 emulators:start --project santa-picasso --only database
```

Emulator Database dùng cổng `9000`; giữ terminal này mở trong lúc phát triển. Nếu chỉ cần thử cục bộ trong một trình duyệt, có thể đặt `window.FIREBASE_CONFIG = null` trong `src/config.ts`; game sẽ dùng `localStorage`, không cần Emulator.

Các lệnh thường dùng:

```sh
npm run format       # format code bằng Prettier
npm run format:check # kiểm tra format mà không sửa file
npm run lint         # lint JavaScript/TypeScript bằng ESLint
npm run typecheck    # kiểm tra kiểu TypeScript
npm run build        # build production vào dist/
npm run test:smoke   # build rồi chạy smoke test với Firebase Emulator
npm run test:spec -- 005   # chỉ chạy các test của spec 005
npm run requirements       # xem test nào cover yêu cầu nào, yêu cầu nào chưa có test
```

`npm run test:smoke` tự khởi động Emulator cho bài test. Mỗi pull request được GitHub Actions kiểm tra format, lint, type-check, build, smoke test và yêu cầu mới chưa có test. Nên đặt job **checks** là *required status check* cho `main` (Settings → Branches).

## Tự động deploy (GitHub Action)
Workflow `.github/workflows/deploy.yml` chạy mỗi khi có code mới trên `main`: build một lần rồi đưa **cùng bản build** lên ba nơi:
- https://santa-picasso.web.app (Firebase Hosting) và publish luôn `database.rules.json`, nên không cần chạy `firebase deploy` hay dán rules bằng tay nữa;
- GitHub Pages (`https://<tên-github>.github.io/<tên-repo>/`): repo → **Settings → Pages** → Source: **GitHub Actions** (làm một lần);
- gói offline `santa-picasso-offline.zip` trên release **offline-latest** (laptop tải bằng `start-local update`).

Build lỗi thì không nơi nào bị cập nhật. Micro chỉ chạy trên HTTPS (Firebase Hosting, GitHub Pages) hoặc `localhost`.

Thiết lập một lần, bằng khoá service account (không hết hạn, khác với token `firebase login:ci` cũ):
1. Firebase Console → ⚙️ **Project settings** → tab **Service accounts** → mục *Firebase Admin SDK* → nút **Generate new private key** ở cuối khung. Trình duyệt tải về một file `.json`.
2. GitHub repo → **Settings → Secrets and variables → Actions** → **New repository secret**. Tên: `FIREBASE_SERVICE_ACCOUNT`, giá trị: toàn bộ nội dung file `.json`. Sau đó xoá file trên máy.

Cuối cùng: tab **Actions** → *Deploy* → **Run workflow** để deploy lần đầu và kiểm tra.

Khi chưa có secret `FIREBASE_SERVICE_ACCOUNT`, phần Firebase chỉ báo cảnh báo và bỏ qua, không báo lỗi (GitHub Pages và gói offline vẫn được deploy). Secret `FIREBASE_TOKEN` cũ không còn dùng nữa, có thể xoá.

## Cách chơi
- **Máy C** (laptop nối TV/máy chiếu): mở link → trang chủ chọn **🎄 Chơi tại chỗ → 🙈 Vẽ mù** (tạo phòng mới) → chỉnh thời gian vẽ (mặc định 3 phút), số round, thời gian đo vỗ tay → *Bắt đầu*. Cho phép micro.
- **Máy A, B**: mở link đội hiện trên máy C (hoặc nhập mã phòng) → chọn đội → *Vào phòng*. Trên iPad bật *Chỉ nhận bút* để lòng bàn tay chạm màn hình không vẽ bậy; nút ⛶ để toàn màn hình.
- Hết giờ, hình tự gửi về C. C hiện từng bài: bấm **Đo vỗ tay** → cả phòng im lặng 1,5 giây để đo tiếng ồn nền → đếm 3‑2‑1 → vỗ tay, hò hét. Con số 👏 là độ to vượt trên nền cộng dồn theo thời gian. Có ô *Sửa tay* nếu micro trục trặc.
- Mỗi round thứ tự trình chiếu đổi lượt A/B cho công bằng. Đội thắng nhiều round nhất vô địch.

## Các trò chơi
Trang chủ chia trò chơi thành 2 nhóm; bấm vào một trò là tạo phòng với trò đó (ở phòng chờ vẫn đổi được):
- **🎄 Chơi tại chỗ**: **🙈 Vẽ mù** (một màn hình lớn, mỗi đội một iPad, cả phòng vỗ tay chấm điểm).
- **🌐 Chơi online**: **🙈 Vẽ mù online** (mỗi đội máy vẽ + máy gợi ý), **🔁 Tam sao thất bản**, **🃏 Activity**.

## Vẽ mù online (mỗi đội 2 máy)
Ở trang chủ chọn **🌐 Chơi online → 🙈 Vẽ mù online** (hoặc đổi ở phòng chờ). Mỗi thẻ đội có 2 mã QR / link:
- **✏️ Máy vẽ**: bảng vẽ như bình thường, không thấy hình mẫu. Lời gợi ý của đội hiện ở thanh phía trên bảng vẽ; tin nhắn thoại tự phát (bấm ▶ để nghe lại).
- **🗣️ Máy gợi ý**: thấy hình mẫu và bản vẽ trực tiếp của máy vẽ, gửi lời gợi ý bằng chữ, nút gợi ý nhanh (👍 Đúng rồi, 🔍 To hơn…) hoặc 🎤 tin nhắn thoại (tối đa 60 giây). Một đội có thể có nhiều máy gợi ý.

Mời người chơi ở xa: bấm **📤 Mời người chơi** để có một link chung `?join=<mã phòng>` (mỗi người tự chọn đội và vai, máy vẽ đã có người thì nút bị khoá) và nút **📋 Sao chép lời mời** chép sẵn link chung cùng link riêng của từng đội để dán vào Zalo/Messenger. Mỗi thẻ đội còn có nút **📋 Sao chép link đội**.

Nút “Bắt đầu” chỉ bật khi mỗi đội có máy vẽ và ít nhất một máy gợi ý. Chấm điểm vẫn như cũ (micro máy C, khán giả 👏, hoặc nhập tay). Ghi âm cần HTTPS (bản online) hoặc localhost.

## Tam sao thất bản (không chia đội)
Ở phòng chờ, chọn **Chế độ chơi → 🔁 Tam sao thất bản**. Cần từ 3 người chơi, mỗi người một máy: quét mã QR chung (link `?join=MÃ`) và nhập tên.
- Bước 1: ai cũng nghĩ ra một hình và tả nó (gõ chữ hoặc bấm 🎤 để nói).
- Bước 2: lời tả được chuyền cho người kế tiếp trong vòng tròn (A → B → C → A), người đó vẽ theo.
- Bước 3: bức vẽ lại được chuyền tiếp, người nhận tả lại bức vẽ… cứ thế cho đến khi mỗi câu chuyện đi qua đủ mọi người.
- Mỗi bước có thời gian riêng (mặc định 60 giây tả, 60 giây vẽ). Bấm ✅ Xong để gửi sớm; hết giờ thì tự gửi.
- Cuối cùng máy C trình diễn từng câu chuyện dạng đoạn chat (bấm ▶ Tiếp để hiện từng bước, tin thoại tự phát). Câu chuyện được lưu vào 📸 Album (tải từng tranh hoặc .zip có cả tin thoại và `stories.txt`).

## 🃏 Activity (vẽ để đoán từ, không chia đội)
Ở phòng chờ, chọn **Chế độ chơi → 🃏 Activity**. Cần từ 2 người chơi, mỗi người một máy: quét mã QR chung (link `?join=MÃ`) và nhập tên.
- Mỗi lượt một người lật thẻ, chọn một trong 3 từ (danh từ hoặc động từ): từ dễ 1 điểm, vừa 2 điểm, khó 3 điểm. Không chọn trong 30 giây thì tự lấy từ 2 điểm.
- Người đó vẽ từ vừa chọn (mặc định 90 giây). Những người còn lại xem tranh trực tiếp trên máy mình và gõ đáp án.
- Máy tự chấm (không phân biệt hoa thường, dấu, khoảng trắng). Đáp án hợp lệ nhưng máy không nhận ra thì người dẫn bấm ✔ tên người đó ở máy C.
- Ai đoán đúng trước thì đi lên số ô bằng số điểm của từ; người vẽ cũng được đi (tắt được ở phòng chờ). Ai về đích trước (mặc định 15 ô) thì thắng.
- Kho từ có sẵn cho cả 4 ngôn ngữ (`js/words.js`), theo ngôn ngữ của máy C lúc bắt đầu. Các bức vẽ được lưu vào 📸 Album.

### 🧒 Nhóm tuổi
Mỗi từ có ghi nhóm tuổi nhỏ nhất hợp với nó: 4–6, 7–9, 10–12, 13–15 hoặc 16+ (từ hợp với nhóm đó và mọi nhóm lớn hơn). Ở phòng chờ Activity, ô **🧒 Nhóm tuổi** cho chọn một hoặc nhiều nhóm (có **Chọn tất cả**; mặc định chọn tất cả); các nhóm đã chọn hiện thành chip trên ô. Chỉ những thẻ hợp với ít nhất một nhóm đã chọn được chia. Nếu còn quá ít từ thì dùng cả bộ.

### 🎲 Bộ sưu tập (có sẵn)
- 🎲 **Đủ thứ**: [`words/everyday.yaml`](words/everyday.yaml), 120 từ (con vật, đồ vật, cổ tích, nghề nghiệp, khoa học, ý tưởng…), mỗi từ có nhóm tuổi.
- 🤪 **Nhí nhố**: [`words/silly.yaml`](words/silly.yaml), hắt hơi, đánh rắm, ngoáy mũi, gãi mông… cho trẻ con cười.

### 🗂️ Bộ từ theo chủ đề và 🎲 trộn nhiều bộ
Thêm 8 bộ theo chủ đề, mỗi bộ khoảng 25 từ, đủ 4 ngôn ngữ, có chủ đề nhỏ và lời gợi ý:
🐾 Con vật (`words/cat-animals.yaml`), 🍕 Đồ ăn & thức uống (`cat-food`), 🎄 Giáng sinh & mùa đông (`cat-christmas`), 👩‍🚒 Nghề nghiệp (`cat-jobs`), ⚽ Thể thao & trò chơi (`cat-sports`), 🏠 Đồ vật trong nhà (`cat-home`), 🚗 Phương tiện (`cat-vehicles`), 🌳 Thiên nhiên & thời tiết (`cat-nature`).

Chọn **🎲 Trộn nhiều bộ** trong mục 📚 Bộ từ rồi chạm vào các bộ muốn trộn (kho có sẵn, các bộ sưu tập, các bộ theo chủ đề). Các bộ được gộp lại, từ trùng chỉ giữ một lần, rồi xáo ngẫu nhiên; mỗi thẻ vẫn được rút ngẫu nhiên từ phần còn lại. Lựa chọn được nhớ cho lần sau trên máy C.

Các file nằm ngay trong trang web nên chạy được cả online lẫn offline. Muốn sửa thì sửa file YAML trong thư mục `words/`.

### 📚 Bộ từ riêng (file YAML)
Ở phòng chờ Activity, mục **📚 Bộ từ → Bộ từ riêng (YAML)**: dán URL của file rồi bấm **⬇️ Tải** (hoặc **📂 Chọn file** trên máy, dùng được cả khi không có internet). File có thể để trên GitHub (link `github.com/.../blob/...` được tự đổi sang link raw), Gist hoặc GitHub Pages; máy chủ khác phải cho phép CORS. Xem file mẫu [`words/sample.yaml`](words/sample.yaml):

```yaml
name: Từ Giáng sinh          # tên bộ từ (tuỳ chọn)
words:
  snowman:                   # tên nút = mã của từ (thường là từ tiếng Anh)
    level: 1                 # 1 = dễ (1 điểm), 2 = vừa (mặc định), 3 = khó
    en:                      # mỗi ngôn ngữ (en / de / fr / vi) một nút, cùng các trường:
      word: snowman          #   từ cần đoán; "a | b": cách viết nào cũng tính là đúng
      desc: A figure made of snow with a carrot nose   # lời giải thích (gợi ý thứ hai)
      topic: Winter          #   chủ đề (tuỳ chọn, gợi ý đầu tiên)
    de:
      word: Schneemann
      desc: Eine Figur aus Schnee mit einer Karottennase
      topic: Winter
    vi:
      word: người tuyết | ông già tuyết
      desc: Đắp bằng tuyết, mũi là củ cà rốt
      topic: Mùa đông
```
Ngôn ngữ nào, trường nào cũng có thể bỏ trống. File theo định dạng cũ (`topic` chung ở ngoài, `en:` là một câu giải thích) vẫn đọc được.
Thẻ hiện từ theo ngôn ngữ của ván (thiếu thì dùng tiếng Anh); người chơi đoán bằng ngôn ngữ nào có trong file cũng được. Khi bật 💡 Gợi ý dần, lời giải thích (đã che đáp án) là gợi ý thứ hai.

## Kinh nghiệm tổ chức (tiệc Giáng sinh thực tế)
Cũng có trong phần ❓ Hướng dẫn của game (bước cuối).
- **Micro gần khán giả**: máy C đặt trên sân khấu thì ở xa, nghe tiếng vỗ tay kém. Tốt nhất tạo phòng trên một điện thoại (ví dụ iPhone) đặt gần khán giả, còn laptop mở **👀 Khán giả** để chiếu lên máy chiếu. Cách này cần chế độ online, vì điện thoại chỉ được dùng micro trên trang HTTPS.
- **Thời gian vẽ**: 3 phút vừa cho trẻ 8–10 tuổi. Trẻ nhỏ hơn nên để khoảng 5 phút, vì có em vẽ rất cẩn thận và chi tiết.
- **Người dẫn hoạt ngôn**: trong lúc chờ, người dẫn nói chuyện, pha trò để khán đài không im lặng. Hoặc bật nhạc nền lúc các đội vẽ (tắt nhạc khi đo tiếng vỗ tay).
- **Phần thưởng nhỏ**: cuối mỗi lượt, tặng quà nhỏ cho đội thắng và khích lệ các đội còn lại.
- **Ảnh cho bố mẹ**: sau buổi chơi, gửi bố mẹ tranh con mình vẽ, hoặc bấm **📸 Xem lại & tải tranh** ở màn hình chung cuộc để hiện mã QR cho bố mẹ tự tải về.
- **Chọn hình đơn giản**: người vẽ không được nhìn và chỉ dựa vào lời tả, nên hình đơn giản cũng đã đủ khó và đủ vui.

## Phát triển theo Spec Kit

Khi thêm tính năng hoặc thay đổi hành vi hiện có, xem [quy trình Spec Kit dành cho developer](docs/spec-kit-workflow.md). Tài liệu mô tả từng bước làm việc trong Claude Code, các lệnh `/speckit-*`, ví dụ nhạc nền cho Activity và sơ đồ workflow.

## Cấu trúc
- `index.html`, `feedback.html`, `css/style.scss`, `css/feedback.scss`
- Mã nguồn TypeScript nằm trong `src/` (`src/app/` cho luồng trò chơi); `vite.config.js` cấu hình dev server và build vào `dist/`.
- `src/santa.ts`: 8 tư thế ông già Noel vẽ bằng SVG, 8 hình có cảnh nền, và bộ ảnh tự thêm
- `src/custom.ts`: lưu ảnh tự thêm vào `assets/custom/` (File System Access API)
- `src/words.ts`: kho từ cho chế độ Activity (VI/EN/DE/FR, 3 mức điểm)
- `src/wordlist.ts`: đọc bộ từ riêng (YAML/JSON) từ URL hoặc file; `words/sample.yaml`: file mẫu
- `src/board.ts`: bảng vẽ (Pointer Events, hỗ trợ lực nhấn bút)
- `src/applause.ts`: đo âm lượng bằng Web Audio
- `src/net.ts`: đồng bộ phòng (Firebase thật, Firebase Emulator hoặc localStorage)
- `js/vendor/`: Firebase SDK 13.4.0 (compat); `fonts/`: font Baloo 2; chép sẵn để chạy offline
- `firebase.json`, `.firebaserc`: cấu hình Firebase Hosting (phục vụ `dist/`) và Emulator (Database 9000, Hosting 5000, UI 4000, lắng nghe 0.0.0.0)
- `package.json`, `package-lock.json`, `tsconfig.json`, `scripts/package-offline.mjs` (gói offline), `tests/smoke.spec.ts` (smoke test)
- `dist/` (bản build) và `offline/` (bản build tải về laptop) không đưa lên git
- `js/app/`: luồng trò chơi cho máy C và máy A/B, chia thành nhiều file nhỏ (`core.js`, `host.js`, `drawer.js`, `activity.js`, `album.js`, ...); `js/app/loader.js` nạp các file theo đúng thứ tự
