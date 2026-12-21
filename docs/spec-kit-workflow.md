# Quy trình phát triển tính năng bằng Spec Kit

Tài liệu này dành cho developer làm việc trong Santa Picasso. Mục tiêu là đưa một yêu cầu từ ý tưởng đến thay đổi code có thể review, theo thứ tự: spec → plan → tasks → implementation → convergence.

Các lệnh `/speckit-*` là skill chạy trong ô chat Claude Code, không phải lệnh PowerShell. Mở Claude Code từ thư mục gốc của repo để Claude đọc `CLAUDE.md` và nhận các skill trong `.claude/skills/`.

## Khi nào dùng workflow này

- Dùng Spec Kit cho tính năng mới hoặc thay đổi hành vi người dùng.
- Sửa nhỏ, rõ ràng như typo, wording hoặc bug một dòng có thể theo ngoại lệ đã ghi trong constitution.
- Các file `specs/001-...` đến `specs/016-...` là tài liệu as-built: chúng ghi lại hành vi đang có để làm bối cảnh. Đừng coi chúng như yêu cầu đã duyệt cho một thay đổi mới.
- Thay đổi hành vi của tính năng hiện có cần đọc spec as-built liên quan, tạo spec cho thay đổi, rồi cập nhật spec as-built khi code đã triển khai.

## Sơ đồ workflow

```mermaid
flowchart TD
  A["Mở Claude Code tại thư mục repo"] --> B["Kiểm tra git status và branch"]
  B --> C["Đọc CLAUDE.md, constitution và spec liên quan"]
  C --> D["/speckit-specify"]
  D --> E["spec.md và requirements checklist"]
  E --> F{"Còn quyết định quan trọng chưa rõ?"}
  F -- "Có" --> G["/speckit-clarify và trả lời câu hỏi"]
  G --> E
  F -- "Không" --> H{"Spec đã được duyệt?"}
  H -- "Chưa" --> I["Sửa spec hoặc làm rõ thêm"]
  I --> E
  H -- "Rồi" --> J["/speckit-plan"]
  J --> K{"Plan đã được duyệt?"}
  K -- "Chưa" --> L["Sửa plan"]
  L --> J
  K -- "Rồi" --> M["/speckit-tasks"]
  M --> N["/speckit-analyze"]
  N --> O{"Còn mâu thuẫn hoặc thiếu sót?"}
  O -- "Có" --> P["Sửa artifact chịu trách nhiệm rồi analyze lại"]
  P --> N
  O -- "Không" --> Q["/speckit-implement"]
  Q --> R["/speckit-converge"]
  R --> S{"Converged?"}
  S -- "Chưa" --> Q
  S -- "Rồi" --> T["Cập nhật as-built, catalog và mở PR"]
```

## Các bước developer thực hiện

### 0. Chuẩn bị repo và bối cảnh

1. Mở terminal tại thư mục gốc repo và kiểm tra `git status --short` cùng branch hiện tại.
2. Giữ nguyên thay đổi chưa commit của mình hoặc người khác. Tạo/chuyển sang feature branch theo quy ước làm việc của nhóm trước khi sửa file.
3. Đọc:
   - `CLAUDE.md` — quy tắc làm việc với repo.
   - `.specify/memory/constitution.md` — các nguyên tắc dự án.
   - `specs/README.md` — catalog tính năng đã có.
   - Spec as-built liên quan, ví dụ `specs/005-activity/spec.md` khi làm Activity.
4. Trong cấu hình hiện tại, `/speckit-specify` tự tạo thư mục feature đánh số tiếp theo, `spec.md`, checklist yêu cầu và `.specify/feature.json`. Developer không cần tự tạo thư mục trước. Việc tạo branch là tùy chọn qua hook; đừng giả định skill đã tạo branch nếu không thấy hook chạy.

### 1. Mô tả yêu cầu bằng `/speckit-specify`

Dùng prompt để mô tả nhu cầu, kết quả mong muốn và các ràng buộc quan trọng của tính năng. Không cần chép lại hướng dẫn quy trình vào từng prompt: Claude Code đã nạp `CLAUDE.md`, còn skill `/speckit-specify` tự xử lý template và thư mục feature tiếp theo. Skill cũng đọc constitution. Với feature đang có, `CLAUDE.md` đã yêu cầu đọc spec as-built liên quan.

Chỉ thêm chỉ dẫn riêng khi chúng bổ sung thông tin cho tính năng. Nếu còn lựa chọn sản phẩm quan trọng có nhiều cách hiểu, có thể yêu cầu để ngỏ và làm rõ; không cần mặc định cấm mọi giả định, vì skill được hướng dẫn ghi assumptions cho các chi tiết có thể suy ra hợp lý.

Ví dụ cho nhạc nền Activity:

```text
/speckit-specify Thêm nhạc nền cho Activity. Người chơi chọn một bài từ playlist có sẵn khi tạo game và có thể đổi bài trong lúc chơi. Đổi nhạc không được làm thay đổi lượt, timer, từ hoặc điểm.
```

Sau lệnh, kiểm tra thư mục mới dưới `specs/`. Spec cần mô tả user stories có ưu tiên, acceptance scenarios, edge cases, functional requirements, success criteria và assumptions. Đọc cả `checklists/requirements.md` nếu skill đã tạo file đó. Chưa bắt đầu sửa `js/app.js` ở bước này.

### 2. Làm rõ hành vi bằng `/speckit-clarify`

Nếu spec còn quyết định ảnh hưởng lớn đến trải nghiệm, gọi:

```text
/speckit-clarify Tập trung vào thiết bị phát nhạc, ai được đổi bài khi Activity chạy không có máy host, và hành vi khi host không chọn bài.
```

Với ví dụ nhạc, developer và product owner cần chốt ít nhất:

- Nhạc phát ở máy host hay trên thiết bị của từng người chơi?
- Ai được chọn bài lúc chơi, đặc biệt khi Activity tiếp tục mà thiết bị host vắng mặt?
- Không chọn bài trong lobby thì nhạc tắt hay dùng bài mặc định?
- Nhạc phát trong lobby, trong lượt chơi hay cả hai?

Trả lời từng câu trong Claude Code. Sau đó mở lại `spec.md`, kiểm tra câu trả lời đã được ghi đúng và các acceptance scenarios phản ánh lựa chọn đó. Có thể chạy clarify nhiều lần nếu còn vùng mơ hồ quan trọng.

### 3. Review và duyệt spec

Developer kiểm tra:

- User stories mô tả đúng người dùng và giá trị.
- Acceptance scenarios có thể quan sát và kiểm tra được.
- Requirements không lẫn cách triển khai cụ thể vào yêu cầu hành vi.
- Success criteria đo được và không mâu thuẫn với rules hiện tại.
- Spec không vô tình đổi luật Activity ngoài phạm vi nhạc.

Nếu chưa ổn, yêu cầu Claude sửa spec hoặc chạy clarify tiếp. Chỉ khi người phụ trách sản phẩm duyệt mới chuyển sang plan. Có thể ghi rõ trong chat: `Tớ duyệt spec; tiếp tục sang plan.`

### 4. Lập kế hoạch kỹ thuật bằng `/speckit-plan`

Khi spec được duyệt, đưa vào plan các ràng buộc của repo và những chi tiết kỹ thuật cần xử lý. Ví dụ:

```text
/speckit-plan Bám theo constitution: HTML/CSS/JavaScript thuần, không build step, không CDN, phải chạy offline và giữ nội dung UI ở cả bốn ngôn ngữ. Xem xét Activity có thể tiếp tục khi thiết bị host vắng mặt. Lên phương án quản lý playlist và đồng bộ lựa chọn nhạc mà không ảnh hưởng game state.
```

Review `plan.md` và các artifact thiết kế được tạo. Với nhạc nền, kiểm tra plan trả lời được: nguồn/tổ chức file nhạc, ai phát âm thanh, đồng bộ lựa chọn giữa thiết bị, xử lý khi trình duyệt chưa cho phát âm thanh, và giữ cách chơi khi offline. Đây là bước để xem thiết kế có hợp constitution không; nếu sai, yêu cầu sửa plan trước khi sinh tasks.

### 5. Sinh tasks và rà tính nhất quán

Sau khi duyệt plan:

```text
/speckit-tasks
```

Đọc `tasks.md`, xem tasks có phụ thuộc đúng thứ tự không và có task nào vượt phạm vi spec không. Với ví dụ Activity, tasks có thể chia thành playlist catalog, lựa chọn trong lobby, điều khiển đổi bài, đồng bộ trạng thái phát và cập nhật bản dịch.

Sau đó chạy:

```text
/speckit-analyze
```

Analyze là bước rà soát artifact. Nếu tìm thấy requirement chưa có task, hoặc plan không đáp ứng yêu cầu, sửa đúng file sở hữu vấn đề — spec cho yêu cầu, plan cho thiết kế, tasks cho phân rã — rồi chạy analyze lại. Không bắt đầu code khi còn mâu thuẫn quan trọng.

Checklist bổ sung là tùy chọn. Nếu muốn review riêng chất lượng requirement, dùng `/speckit-checklist` rồi tự xem checklist trước khi triển khai.

### 6. Triển khai bằng `/speckit-implement`

Khi spec, plan và tasks đã review:

```text
/speckit-implement
```

Claude thực hiện tasks trong `tasks.md`. Developer theo dõi các thay đổi, xem code diff và xử lý câu hỏi hoặc task bị chặn. Nếu task tạo ra thay đổi yêu cầu, quay lại cập nhật artifact có liên quan trước khi tiếp tục.

#### Nối test với yêu cầu

Một test có thể cover nhiều yêu cầu của nhiều spec. Ghi mã yêu cầu (số spec và số FR) vào tag của test:

```ts
test('Activity: ...', { tag: ['@005-FR-001', '@014-FR-007'] }, async ({ browser }) => { ... });
```

- Chỉ gắn tag khi test sẽ đỏ nếu yêu cầu đó bị làm sai. CI không tự biết điều này, người review phải xem.
- Yêu cầu mới hoặc bị sửa phải có test, hoặc có một dòng lý do trong `specs/checked-by-hand.md`. Thiếu cả hai thì CI đỏ. Yêu cầu cũ chưa có test chỉ được liệt kê.
- Nếu chỉ sửa câu chữ, ghi lý do `wording only (PR 130)`. Dòng này chỉ có tác dụng trong PR đó.
- Spec từ 017 trở đi được tính là dự kiến cho đến khi dòng Status bắt đầu bằng `Implemented`. Hãy đổi Status khi làm xong.
- Không đánh số lại và không dùng lại số FR đã xóa.
- `npm run requirements` in bảng đối chiếu, `npm run requirements -- 005` chỉ in spec 005, `npm run test:spec -- 005` chỉ chạy test của spec 005. Trên pull request, bảng nằm ở trang summary của job **checks**.

### 7. Đối chiếu bằng `/speckit-converge`

Sau implementation:

```text
/speckit-converge
```

Nếu kết quả là `Tasks appended`, đọc các task mới, chạy `/speckit-implement` thêm lần nữa rồi converge lại. Lặp đến khi báo `Converged`.

### 8. Hoàn tất tài liệu và PR

Khi converge xong:

1. Cập nhật spec as-built bị ảnh hưởng. Với ví dụ này, cập nhật `specs/005-activity/spec.md` để mô tả nhạc nền theo đúng code đã triển khai.
2. Thêm một dòng vào `specs/README.md` nếu tính năng có spec riêng mới.
3. Đảm bảo PR có spec, plan, tasks và code; mô tả kết quả converge và những giới hạn còn lại.

## Lệnh thường dùng

| Lệnh | Developer dùng khi nào |
| --- | --- |
| `/speckit-specify` | Bắt đầu feature, tạo spec và feature directory |
| `/speckit-clarify` | Chốt các điểm mơ hồ quan trọng trước plan |
| `/speckit-plan` | Tạo thiết kế kỹ thuật sau khi spec được duyệt |
| `/speckit-checklist` | Tạo checklist review chất lượng spec; tùy chọn |
| `/speckit-tasks` | Chia plan thành tasks triển khai |
| `/speckit-analyze` | Tìm xung đột và thiếu sót giữa spec, plan, tasks |
| `/speckit-implement` | Thực hiện tasks đã review |
| `/speckit-converge` | Đối chiếu code với artifacts và lặp đến khi converged |

## Tài liệu tham khảo

- [Spec Kit: quy trình Agentic SDD](https://github.github.io/spec-kit/reference/agentic-sdd.html)
- [Template spec trong repo](../.specify/templates/spec-template.md)
- [Claude Code: Skills, CLAUDE.md và Hooks](https://code.claude.com/docs/en/features-overview)
