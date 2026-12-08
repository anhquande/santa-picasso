# santa-picasso
**Santa Picasso** is a fun Christmas drawing game where one player draws Santa Claus without ever seeing the picture, guided only by their teammates' descriptions. Using only those words and their imagination, they create hilarious masterpieces full of unexpected mistakes. Compare drawings, share laughs, and discover who can make the most recognizable Santa!


Game party cho 2 đội: một người vẽ trên laptop/iPad nhưng không được nhìn hình mẫu, đồng đội nhìn hình mẫu trên máy dẫn (C) và mô tả để người đó vẽ theo.
Hết giờ, máy C trình chiếu từng bài, đo tiếng vỗ tay của cả phòng bằng micro, đội được vỗ tay to hơn thắng round.

Chỉ dùng HTML/CSS/JavaScript thuần, host trên GitHub Pages. Firebase Realtime Database dùng để nối các máy với nhau.

## Chơi thử ngay (không cần Firebase)
Mở `index.html` trong Chrome/Edge (hoặc chạy `npx serve .`), rồi mở thêm 2 tab cùng trình duyệt:
tab 1 bấm **Tạo phòng mới**, tab 2 và 3 nhập mã phòng, chọn Đội A / Đội B. Chế độ này chỉ chạy trong một trình duyệt.

## Chơi thật qua mạng: cấu hình Firebase (miễn phí, gói Spark)
1. Vào https://console.firebase.google.com → **Add project** (có thể tắt Google Analytics).
2. Menu **Build → Realtime Database → Create database** → chọn vị trí (vd. Singapore `asia-southeast1`) → *Start in locked mode*.
3. Tab **Rules**: dán nội dung file `database.rules.json` → **Publish**.
4. **Project settings (⚙️) → Your apps → Web (</>)** → đặt tên app → copy object `firebaseConfig`.
5. Mở `js/config.js`, thay `window.FIREBASE_CONFIG = null;` bằng config vừa copy (phải có `databaseURL`).

> Các khoá Firebase web không phải bí mật, đưa lên GitHub được. Rules ở trên cho phép ai biết mã phòng thì ghi vào phòng đó, đủ dùng cho tiệc. Thỉnh thoảng có thể xoá nhánh `rooms` trong console để dọn dữ liệu cũ.

## Link khán giả
Trên máy C có nút **👀 Link khán giả** (ở phòng chờ, lúc vẽ và lúc xem kết quả). Nút này hiện mã QR và link `?watch=MÃPHÒNG`. Máy mở link đó thấy mọi thứ giống máy C (hình mẫu, đồng hồ, bản vẽ, số tiếng vỗ tay trực tiếp, kết quả), nhưng không có nút điều khiển và không dùng micro.

## Trang quản trị
Bấm nút 🔐 ở thanh bên trái, nhập mật khẩu (mặc định `dvf2026`). Trang này liệt kê các phòng, phòng nào đang có người online, và cho xoá từng phòng hoặc xoá hàng loạt.
- Cần Rules có `"rooms": { ".read": true, ... }` (đã có trong `database.rules.json`).
- Mật khẩu chỉ là khoá nhẹ, được kiểm tra trong trình duyệt. Ai biết cách có thể đọc hoặc xoá dữ liệu phòng trực tiếp qua Firebase.
- Đổi mật khẩu: chạy `echo -n 'matkhaumoi' | shasum -a 256` rồi thay giá trị `ADMIN_HASH` trong `js/app.js`.

## Deploy lên GitHub Pages
1. Tạo repo mới trên GitHub, đẩy toàn bộ thư mục này lên nhánh `main`.
2. Repo → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `/ (root)` → Save.
3. Sau ~1 phút có link dạng `https://<tên-github>.github.io/<tên-repo>/`.

Micro chỉ chạy trên HTTPS (GitHub Pages có sẵn) hoặc `localhost`.

## Cách chơi
- **Máy C** (laptop nối TV/máy chiếu): mở link → *Tạo phòng mới* → chỉnh thời gian vẽ (mặc định 3 phút), số round, thời gian đo vỗ tay → *Bắt đầu*. Cho phép micro.
- **Máy A, B**: mở link đội hiện trên máy C (hoặc nhập mã phòng) → chọn đội → *Vào phòng*. Trên iPad bật *Chỉ nhận bút* để lòng bàn tay chạm màn hình không vẽ bậy; nút ⛶ để toàn màn hình.
- Hết giờ, hình tự gửi về C. C hiện từng bài: bấm **Đo vỗ tay** → cả phòng im lặng 1,5 giây để đo tiếng ồn nền → đếm 3‑2‑1 → vỗ tay, hò hét. Con số 👏 là độ to vượt trên nền cộng dồn theo thời gian. Có ô *Sửa tay* nếu micro trục trặc.
- Mỗi round thứ tự trình chiếu đổi lượt A/B cho công bằng. Đội thắng nhiều round nhất vô địch.

## Cấu trúc
- `index.html`, `css/style.css`
- `js/santa.js`: 8 tư thế ông già Noel vẽ bằng SVG
- `js/board.js`: bảng vẽ (Pointer Events, hỗ trợ lực nhấn bút)
- `js/applause.js`: đo âm lượng bằng Web Audio
- `js/net.js`: đồng bộ phòng (Firebase hoặc localStorage)
- `js/app.js`: luồng trò chơi cho máy C và máy A/B
