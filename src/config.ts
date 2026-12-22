/* Cấu hình Firebase (Realtime Database). Khoá web Firebase không phải bí mật.
   Đặt = null để chạy CHẾ ĐỘ THỬ (chỉ giữa các tab trên cùng một trình duyệt). */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyD_JizSA9ncEMfTWbhE8ZvD6kaNjGmbRGA',
  authDomain: 'santa-picasso.firebaseapp.com',
  databaseURL: 'https://santa-picasso-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'santa-picasso',
  storageBucket: 'santa-picasso.firebasestorage.app',
  messagingSenderId: '1076933318114',
  appId: '1:1076933318114:web:2b0e72eb0b8d09ce08d5bb',
};

/* ===== Chế độ OFFLINE: Firebase Emulator trên laptop, nối qua WLAN không cần internet =====
   Trang tự chọn chế độ:
   - Mở từ localhost, IP nội bộ (192.168.x.x, 10.x.x.x, 172.16-31.x.x) hoặc tên *.local => dùng Emulator
   - Mở từ tên miền thật (GitHub Pages, ...)                                          => dùng Firebase thật
   Ép chế độ bằng tham số URL: ?mode=emulator hoặc ?mode=online (được giữ trong link QR cho máy A/B). */
export const EMULATOR = {
  port: 9000, // cổng Realtime Database Emulator (xem firebase.json)
  // IP tĩnh của laptop trong mạng WLAN. Chỉ dùng khi máy C mở trang bằng http://localhost:5000
  // (để micro chạy được): link/QR cho iPad sẽ dùng IP này thay cho "localhost".
  lanHost: '192.168.50.10',
};

/* Mật khẩu quản trị (trang 🔐 và chế độ người kiểm duyệt trên feedback.html): SHA-256 của mật khẩu.
   Chỉ là khoá nhẹ, kiểm tra trong trình duyệt. Đổi: echo -n 'matkhaumoi' | shasum -a 256 */
export const ADMIN_HASH = '509fedfcaa30417b48e34025ae1d6f007e4cfd063ce805cbee1d80596f20408a';
