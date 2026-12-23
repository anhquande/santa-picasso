# Lộ trình cải tiến theo chuẩn công nghiệp

Lần rà soát ngày 22/12/2026 (commit `b01d860`) tìm ra 20 điểm cần cải tiến. Tài liệu này chia chúng thành 6 tính năng Spec Kit, từ 021 đến 026. Số 020 để dành cho [PR 127](https://github.com/anhquande/santa-picasso/pull/127).

**Trạng thái:** 6 spec đang chờ Quan duyệt. Theo constitution VIII, `plan.md` và `tasks.md` chỉ được viết sau khi spec tương ứng được duyệt.

## Các tính năng

| Thứ tự | Spec | Kết quả mong muốn | Điểm rà soát | Công sức | Cần xong trước |
| --- | --- | --- | --- | --- | --- |
| 1 | [021 Phát hành an toàn](../specs/021-safe-releases/spec.md) | Chỉ bản đã test mới lên mạng, quay lại bản cũ được trong 5 phút | 3, 5, 6, 7, 16, 20 | M | Không |
| 2 | [022 Phòng chơi được bảo vệ](../specs/022-protected-rooms/spec.md) | Người lạ không xem, sửa, xoá được phòng; chỉ Quan có quyền quản trị | 1, 2, 4, 10, 18 | L | 021 |
| 3 | [024 Test nhanh và đáng tin](../specs/024-fast-reliable-tests/spec.md) | Check xong trong 5 phút, đỏ nghĩa là có lỗi thật | 9, 11, 14 (phần kiểm tra) | M | Chọn PR 127 hay 137 (chỉ cho FR-010) |
| 4 | [023 Lỗi được nhìn thấy](../specs/023-visible-errors/spec.md) | Đáp án không mất âm thầm, Quan xem được lỗi của buổi chơi | 8 | M | 022 (phần trang quản trị) |
| 5 | [026 Dễ đọc và nhẹ](../specs/026-accessible-light-pages/spec.md) | Đủ tương phản, phóng to được, tải ít hơn 20% | 17, 19 | M | Nên sau 021 |
| 6 | [025 Code dễ bảo trì](../specs/025-maintainable-code/spec.md) | Tách trọng tài, kiểu dữ liệu và CSS; người chơi không thấy khác | 13, 14 (phần kiểu), 15 | L | 024, và nên sau 022, 023 |

S, M, L là công sức tương đối như trong bản rà soát.

```mermaid
flowchart LR
  S21["021 Phát hành an toàn"] --> S22["022 Phòng được bảo vệ"]
  S22 --> S23["023 Lỗi được nhìn thấy"]
  S24["024 Test nhanh, đáng tin"] --> S25["025 Code dễ bảo trì"]
  S23 --> S25
  S21 -.-> S26["026 Dễ đọc và nhẹ"]
```

Mũi tên liền là phải (hoặc nên) xong trước, mũi tên đứt là chỉ nên xong trước. 021 và 024 bắt đầu song song được.

## Việc không cần spec

- **Điểm 3, cài đặt Pages:** Settings → Pages → Source: **GitHub Actions**. Spec 018 FR-008 đã yêu cầu việc này. Quan làm được ngay.
- **Điểm 12, bảng nối spec với test:** chọn PR 127 hoặc PR 137. Đề nghị giữ cách ghi `covers('005 FR-001')` của PR 137, rồi chuyển phần "yêu cầu mới phải có test" của PR 127 sang.

## Quyết định nằm trong các spec

Duyệt spec cũng là đồng ý với các lựa chọn này:

- **022:** người chơi và người dẫn vẫn không cần tài khoản; chỉ Quan đăng nhập. Ai có mã phòng thì xem được phòng đó và album của nó.
- **022:** không chống gian lận từ người chơi rành kỹ thuật đã ở trong phòng, vì máy nào cũng có thể làm trọng tài.
- **022:** phòng online không 📌 bị xoá trong vòng 48 giờ sau lần dùng cuối, kể cả khi không ai mở app.
- **023:** không dùng dịch vụ báo lỗi bên ngoài; báo cáo không chứa tên, tranh, chữ, giọng nói hay mã phòng, và bị xoá sau 30 ngày.
- **021:** giữ ít nhất 10 bản phát hành gần nhất. Constitution VI cần được mở rộng (bản MINOR), duyệt cùng plan.

## Các bước cho mỗi spec

1. Quan đọc và duyệt spec, hoặc yêu cầu sửa (`/speckit-clarify`).
2. `/speckit-plan`, gồm Constitution Check. Quan duyệt plan.
3. `/speckit-tasks`, rồi `/speckit-analyze` để tìm mâu thuẫn.
4. `/speckit-implement` theo từng PR nhỏ, mỗi PR giữ game chơi được.
5. `/speckit-converge`, cập nhật các spec as-built ghi ở mục "Relation to other work", rồi đổi trạng thái trong bảng trên.
