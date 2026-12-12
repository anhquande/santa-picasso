# Ảnh của bạn (bộ hình tự thêm)

Thư mục này chứa các ảnh người dẫn trò tự thêm vào game, cùng file `manifest.json` liệt kê chúng.
Khi trang game được mở, các ảnh trong `manifest.json` tự được tải thành bộ **⭐ Ảnh của bạn** trong ⚙️ Cài đặt.

- Thêm ảnh: ⚙️ Cài đặt → tab **⭐ Ảnh của bạn** → **🖼️ Chọn ảnh từ máy**, dán link ảnh, hoặc kéo thả ảnh vào.
  Lần đầu trình duyệt (Chrome/Edge) hỏi thư mục: chọn **thư mục này** (`assets/custom`) hoặc thư mục game.
- Chép tay ảnh vào đây cũng được: mở lại ⚙️ Cài đặt trên máy C (đã nối thư mục) là ảnh mới được thêm vào `manifest.json`.
- Đổi tên hiển thị: sửa `"name"` trong `manifest.json`.

Ảnh ở đây không được đưa lên git (xem `.gitignore`). Muốn dùng trên GitHub Pages thì `git add -f assets/custom`.
