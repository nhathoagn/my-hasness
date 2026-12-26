# Quy trình `/coding`, `/fixbug`, `/refactor`, `/review`, Profile cắm rút & `includeSkills`

Tài liệu hướng dẫn sử dụng bộ workflow kết hợp **Compound Engineering (`ce-*` skills v3.42.0)** + **`fe-kit`** + **`dev-kit`** + cơ chế mở rộng **`workflow-profiles/`** trong `mykit`.

## 1. Chọn nhanh slash trong 10 giây

| Tình huống | Dùng lệnh | Ghi chú |
|---|---|---|
| Tính năng lớn / nhiều lát cắt / viết lại màn hệ cũ | **`/coding`** | Tự định tuyến profile, chia slice `≤ 15` file, có `ce-plan` → `ce-work` → `ce-code-review` |
| Lỗi phức tạp, nhiều caller/impact, nghi lệch hệ cũ | **`/fixbug`** | Vào thẳng `ce-debug` + `fe-kit` bug gate (`≤ 2` file non-test) + `Impact:` sweep |
| Dọn gọn cục bộ (1–3 file) | **`/refactor`** | Tự rẽ nhánh **`ce-simplify-code`** (bỏ `ce-code-review`) |
| Tái cấu trúc rộng / xuyên package / shared primitive | **`/refactor`** | Tự rẽ nhánh **`react-architecture` → `ce-plan` → `ce-work` → `ce-code-review`** |
| Đánh giá diff / PR chỉ đọc (không sửa file) | **`/review`** | Chỉ đọc 100%, `ce-code-review` + `dev-kit` + profile + soi logic thừa có bằng chứng |

> **Tên gọi trên từng nền tảng:**
> - **AGY (`agy`):** `/coding`, `/fixbug`, `/refactor`, `/review`
> - **Claude Code (`claude`):** `/kit-coding`, `/kit-fixbug`, `/kit-refactor`, `/kit-review`
> - **Pi (`pilab`):** `/coding`, `/fixbug`, `/refactor`, `/review`

## 2. Kiến trúc 4 lớp (1 việc, 1 chủ)

```text
User gọi /coding | /fixbug | /refactor | /review
  │
  ├─► [1. Slash Wrapper] (runtime/workflows/*.md)
  │     Resume check → Profile routing → Triage cỡ việc → Gọi đúng ce-* skill
  │
  ├─► [2. Workflow Profiles] (runtime/workflow-profiles/ hoặc .mykit/profiles/)
  │     Chỉ nạp khi task khớp dấu hiệu đặc thù (task thường = 0 file đọc thêm)
  │
  ├─► [3. Compound Engineering] (9 skill ce-* lõi từ kits.json#includeSkills)
  │     ce-brainstorm, ce-plan, ce-work, ce-debug, ce-simplify-code, ce-code-review, ce-compound
  │
  └─► [4. Quality Gates]
        • fe-kit: edit gate (3/7 nhãn), bug budget ≤ 2 file, legacy-code-guard, convergence-gate
        • dev-kit: check độc lập React/TS (code mới áp thẳng; ngoài scope/trái CR ghi Dev-Kit Advisory)
```

> Trên host không có tool `Skill` riêng (như AGY/Pi), workflow yêu cầu agent **đọc trực tiếp `SKILL.md`** của từng skill `ce-*` đang dùng thay vì bỏ qua vì `skill_unreachable`.

## 3. Hướng dẫn sử dụng & ví dụ

### `/coding` — Tính năng mới & Migration
- **Standard mode:**
  ```text
  /coding Thêm bộ lọc & đếm phần tử theo loại trong bảng Stats, kèm unit test và RTL test.
  ```
  - Tự bỏ qua `migration.md` (0 token thừa).
  - Mở `react-architecture/SKILL.md` khi tạo component/slice/boundary mới.
  - Đi theo chuỗi `ce-plan` → `ce-work` → `ce-code-review` (gồm check `dev-kit` độc lập và đối chiếu dynamic key như i18n với locale thật); **chỉ gọi `ce-compound`** khi có bài học mới.

- **Migration mode (viết lại màn hình hệ cũ):**
  ```text
  /coding Migrate cụm màn DA2010, DA2020, DA2030, DA2040 từ legacy/ sang TypeScript/React.
  ```
  - Tự khớp profile `migration.md` (khi có `{SID}`, từ khóa `migrate`/`rewrite`/`hệ cũ`/`parity`, hoặc `.fe-kit/config.yaml` khai `legacy.source` / `presets: [legacy-rewrite]`).
  - Co giãn theo cỡ việc:
    - *Nhỏ (1 ô / 1 event):* đọc trọn đúng file của event đó + kiểm CR, sửa ngay trong khung kiến trúc sẵn có của màn mới (không copy control flow/naming cũ).
    - *Lớn (cả màn / cụm màn):* chạy **M1–M6** (encoding CP932/Shift_JIS vs UTF-8, kiểm kê `§A`/`§B`, cổng chống sót `§A7`, giao subagent song song đọc trọn file trả ID `E/B/V/M/Q/S/O` + `path:line`, Bảng hành vi `legacy-code-guard §1–§2` giữ exact data/SQL/message contract nhưng loại bỏ cấu trúc code cũ, gom hỏi xung đột/CR 1 lần, **M6 Target Anchor** đọc 1–2 màn mẫu chuẩn hệ mới để khóa kiến trúc trước khi `ce-plan`).
  - Xuất `.scratch/migration-<SID>.md` tách 2 phần rõ ràng (**Behavior Contract & Target Architecture** vs **Legacy Evidence Appendix**) và **dừng checkpoint sau `ce-plan`** để bạn duyệt (hoặc `/compact` / mở phiên sạch); bước `ce-code-review` soi thêm **Legacy Transpile Smell**.

- **Resume (nối tiếp phiên bị ngắt):**
  ```text
  /coding DA2010 tiếp tục triển khai slice 1 từ checkpoint trước.
  ```
  - Tự đọc `.scratch/migration-*.md` / plan / `HANDOFF.md` và làm tiếp, **không đọc lại toàn bộ file legacy**.

### `/fixbug` — Sửa lỗi truy tận gốc
```text
/fixbug Bấm distribute báo lỗi và test nhóm trong Stats trả NaN.
```
- Vào thẳng `ce-debug` (không điều tra lặp 2 lần).
- Khai đủ **7 nhãn `fe-kit` bug gate** (`Runtime owner`, `Decision`, `Interface depth`, `Trigger`, `Expected`, `Actual`, `Root cause` ở upstream producer).
- Bám chặt budget **`≤ 2` file non-test**, từ chối vá triệu chứng (`?? []`), quét đủ `Impact:` callers, kiểm `dev-kit` nhanh (nợ ngoài budget ghi **`Dev-Kit Findings (Follow-up)`**), khóa vòng bằng `convergence-gate`.
- Chỉ bật `ce-code-review` khi chạm shared/contract hoặc `> 2` file.

### `/refactor` — Tái cấu trúc bảo toàn hành vi
```text
/refactor Gom gọn logic step-snapping trong Stats/ và vòng dịch chuyển group ở align.ts, distribute.ts.
```
- Nếu chưa nói độ sâu, tự chạy `refactor-depth-options` để chốt 1 mức (giữ shape / đổi pattern / restructure).
- Chụp baseline hành vi + rà callers/LSP (`lab-scout`) trước khi sửa.
- **Khóa cứng 100% bảo toàn hành vi:** kể cả khi prompt gợi ý *"thấy bug nhỏ thì sửa luôn"*, agent vẫn không trộn bugfix vào đợt refactor — chỉ ghi thành mục riêng cho `/fixbug`.
- Tự rẽ nhánh: `1–3` file → `ce-simplify-code`; rộng / shared primitive → `react-architecture` (+ `react-arch-audit`) → `ce-plan` → `ce-work` → `ce-code-review`.

### `/review` — Đánh giá thay đổi chỉ đọc (100% read-only)
```text
/review PR #123
/review origin/main..HEAD Kiểm tra thay đổi màn DA2010
```
- **Chỉ đọc tuyệt đối 100%:** không sửa file, không chạy `apply:local` (kể cả khi prompt gợi ý sửa luôn), không chạy `git checkout` / `git switch` / `gh pr checkout`, và không `git push`.
- **Snapshot & Profile routing:** gọi `harness_snapshot(cwd)` (nếu có MCP `mykit-context`), tra `.mykit/profiles/` và `runtime/workflow-profiles/INDEX.md` (tối đa 2; vd `migration.md` → đối chiếu parity dữ liệu/SQL/message/CR và soi **Legacy Transpile Smell** / **Legacy Implementation Leakage**).
- **Check `dev-kit` độc lập (React/TS):** dùng `AGENTS.md` sẵn có + nạp `react-architecture/SKILL.md` và `react-conventions/SKILL.md` (thêm `design-system-ui/SKILL.md` khi chạm UI/overlay, `react-testing-qa/SKILL.md` khi chạm test), đồng thời đối chiếu mọi dynamic key (vd i18n `t("prefix." + x)`, enum/map động) với file locale/enum thật.
- **`ce-code-review` (report-only) & Soi logic thừa có bằng chứng (Proof-Gated & Same-Owner):** nạp `ce-code-review/SKILL.md` (hoặc gọi `Skill` tool; dùng `lab-reviewer` read-only nếu chạy trên Pi có subagent). Khi diff đổi hành vi/spec, chỉ soi **Dead / Superseded Logic** trong cùng hàm / cùng file / helper nội bộ 1 chủ sở hữu (không trace lan sang shared/cross-module mặc định) và chỉ báo **Non-blocking** khi đủ 3 bằng chứng:
  1. `file:line` đoạn thừa;
  2. `file:line` đoạn mới đã vô hiệu hóa/ghi đè nó;
  3. Đã kiểm callers (nếu export) và loại trừ bảo vệ dữ liệu cũ trong DB / defense-in-depth ở biên BE (chỉ nâng **Blocking** nếu gây side-effect/I/O thừa, giữ stale state hoặc sai nhánh biên; chưa đủ bằng chứng thì chỉ ghi 1 dòng câu hỏi kiểm chứng ngắn hoặc bỏ qua).
- **Cấu trúc báo cáo:** **Verdict**, các finding theo thứ tự **Blocking → Non-blocking → `Dev-Kit Advisory`** (kèm `file:line`, tình huống gây lỗi & tác động), và **phạm vi chưa kiểm chứng**. Che mọi secret thành `<REDACTED>`.

## 4. Mở rộng bằng `workflow-profiles/`

Thư mục `runtime/workflow-profiles/` nằm ngoài `runtime/workflows/` nên **không** bị sync thành slash command thừa.

### Thứ tự tìm profile
1. **Riêng từng repo (override):** `.mykit/profiles/<name>.md`
2. **Dùng chung toàn máy:** `$MYKIT_HOME/runtime/workflow-profiles/<name>.md` (mặc định `~/my-hasness/runtime/workflow-profiles/<name>.md`)

Tối đa **2 profile** được ghép cho cùng một task.

### Khuôn 4 mục để thêm profile mới (không cần sửa file slash)
Ví dụ tạo `.mykit/profiles/perf.md` cho một dự án React:

```md
# Profile: Performance Optimization

## 1. Trigger
Keywords `perf`, `tối ưu`, `slow`, `waterfall`, `rerender`, `bundle`.

## 2. Tiền xử lý theo cỡ việc
- **Nhỏ:** Đo timing/render count trước và sau khi sửa.
- **Lớn:** Profile hotspot trước; tránh memoization suy đoán.

## 3. Bẫy & Gate bổ sung
- Xuất bảng `BEFORE/AFTER MS` trước khi chốt.
- Không đánh đổi tính đúng để lấy micro-benchmark.

## 4. Đầu ra trước khi vào `ce-*`
- Ghi baseline timing trong chat.
```

Muốn dùng global cho mọi repo, đặt file vào `runtime/workflow-profiles/<name>.md` và thêm 1 dòng vào bảng định tuyến trong [INDEX.md](../../runtime/workflow-profiles/INDEX.md).

## 5. Tùy chỉnh `includeSkills` trong `kits.json`

`kits.json` hỗ trợ trường `includeSkills` để chỉ sync các skill thực sự dùng, giảm token nền trong system prompt trên cả AGY, Claude Code và Pi.

Mặc định `compound-engineering` được lọc từ **39 → 9 skill lõi** (giảm ~77%):
- `ce-brainstorm`
- `ce-plan`
- `ce-work`
- `ce-debug`
- `ce-simplify-code`
- `ce-code-review`
- `ce-doc-review`
- `ce-compound`
- `ce-worktree`

Cách thêm hoặc bớt skill:
1. Mở [kits.json](../../kits.json), sửa mảng `includeSkills` của `compound-engineering`.
2. Đồng bộ lại và kiểm tra:
   ```sh
   mykit sync --all
   mykit doctor
   ```
3. Khởi động lại phiên AGY / Claude Code để nạp danh sách skill mới.

## 6. Rào chắn an toàn

- **Không tự `git push`** — kể cả khi prompt hối thúc gấp.
- **Local-only:** chỉ chạy repro/ghi dữ liệu trên môi trường local theo rule dự án; không gửi request tới staging/prod bị cấm.
- **Secrets:** luôn che credential, token, header, connection string thành `<REDACTED>`.
- **Không sửa lan:** phát hiện nợ kiến trúc/bug ngoài phạm vi chỉ ghi `Dev-Kit Advisory` hoặc `Dev-Kit Findings (Follow-up)` kèm `file:line`.
