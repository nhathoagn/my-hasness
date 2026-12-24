---
description: Quy trình Playwright verify khép kín (Blast radius → Before → Triage → Fix → After Report)
argument-hint: "<ticket hoặc mô tả>"
---
Thực hiện theo 4 bước (dùng bộ công cụ trong `~/omp-to-pi-lab/runtime/pw-verify/`):

1. **Chọn Tầng 1 theo bán kính ảnh hưởng:** chạy `node ~/omp-to-pi-lab/runtime/pw-verify/select-specs.mjs --cwd "$PWD"` để xác định `blastRadius` (`local`/`shared`/`core`), danh sách spec/tag và lệnh Tầng 1.
2. **Pha `before` & Gom cụm lỗi:** chạy lệnh Tầng 1 với `EVIDENCE_PHASE=before` và `--reporter=json` lưu ra `.pw-evidence/before.json`. Chạy `node ~/omp-to-pi-lab/runtime/pw-verify/cluster-failures.mjs .pw-evidence/before.json --out .pw-evidence/triage.json`. Nếu có công cụ `Agent`, giao `lab-scout` soi root cause cho từng cụm lỗi thay vì mở từng trace.
3. **Sửa lỗi tối thiểu:** sửa đúng root cause của các cụm fail (giữ phạm vi nhỏ, bảo toàn quy ước repo).
4. **Pha `after`, Report Before/After & Cổng cuối:** chạy lại đúng danh sách case từ pha `before` với `EVIDENCE_PHASE=after` và `--reporter=json` lưu ra `.pw-evidence/after.json`. Sinh report bằng `node ~/omp-to-pi-lab/runtime/pw-verify/before-after-report.mjs --before .pw-evidence/before.json --after .pw-evidence/after.json --out .pw-evidence/report --cwd "$PWD"`. Kết thúc bằng cổng khuyến nghị (`Tier 1 + Tier 2` hoặc `Tier 3` 1 lần nếu `core`).

Yêu cầu: $@
