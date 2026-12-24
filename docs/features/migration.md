# [FEAT] Vận hành Pi Lab song song với OMP

## TL;DR
Giữ OMP cho các thay đổi rủi ro cao. Dùng Pi Lab theo [chế độ](lab-profiles.md) trong dự án tin cậy. Chưa đổi lệnh mặc định của máy.

## 1. Bối cảnh & Mục tiêu
Chạy Pi 1.10.0 bên cạnh OMP 19.8.6, thử điều hướng, refactor và nghiên cứu mà không chuyển file đăng nhập hoặc sửa cấu hình OMP.

## 2. Phạm vi
Các chế độ ngoài `--plain` nạp memory, handoff, dev-kit guards và Evidence Guard. `--frontend` thêm fe-kit và 14 skill từ hai gói. Launcher dùng trực tiếp `~/Documents/dev-kit`, `~/Documents/plugin-architecture` và `~/Documents/evidence-guard`. Giữ ba thư mục này. Xem [các cờ MCP](lab-profiles.md) để bật Codebase Memory và Mnemopi.

## 3. User Story & Flow
Chạy `PI_LAB_PROJECT="$PWD" ~/omp-to-pi-lab/pi-lab --frontend` tại gốc dự án. Để áp dụng AGENTS.md của repo tin cậy, thêm `--append-system-prompt "$PWD/AGENTS.md"` nếu có file đó.

- `/remember Dùng pnpm cho dự án này` thay toàn bộ ghi chú đã ghim của thư mục. Tối đa 2.000 ký tự. Ghi chú được gửi kèm lượt hỏi tiếp theo; không ghi bí mật.
- `/recall` hiển thị tại chỗ. `/forget` xóa ghi chú trên đĩa, không xóa hội thoại đã lưu.
- `/handoff <mục tiêu>` dùng model tổng hợp hội thoại hiện tại. Xem lại trước khi chấp nhận. Pi mở phiên mới và đặt bản nháp vào ô nhập, chưa gửi. Handoff có thể tốn quota.
- `--continue` mở lại phiên trong cùng thư mục. `/compact` yêu cầu tóm tắt theo nhu cầu.

## 4. Specs Chi Tiết
`runtime/project-memory.ts` lưu một ghi chú riêng theo đường dẫn vật lý, ngoài repo. Không nhập lịch sử Mnemopi, không tự học. `agent/settings.json` dành riêng 50.000 token dự phòng và giữ 24.000 token gần nhất khi nén cho `openai-codex/gpt-6.2-sol`. Các model khác dùng mặc định. Chưa đo hiệu quả ở phiên đầy context.

`--memory` dùng Mnemopi 19.8.7 và Bun 1.5.0 cài riêng bằng npm ở `memory-engine/`. Khi phục hồi, dùng `npm ci --ignore-scripts` trong cả `runtime/` và `memory-engine/`. `--graph` cần `~/.local/bin/codebase-memory-mcp` hỗ trợ `--tool-profile=analysis`. Không thay đổi thiết lập daemon hoặc index của OMP.

## 5. Cách Triển Khai
`pi-lab` chọn extension và skill. `runtime/evidence-bridge.mjs` tải rule từ plugin, kiểm tra lệnh trước khi chạy và dùng `agent_before_settle` để yêu cầu sửa một lần. Không thay thế hoàn toàn `session_stop` của OMP. Trong repo Git, chạy `node "$HOME/Documents/evidence-guard/scripts/guard.mjs" verify --all` khi có `.evidence-guard.json`; nếu không có, dùng `verify --` theo sau là lệnh kiểm tra cụ thể. Không dùng receipt của dự án khác.

## 6. Trường hợp đặc biệt & Rủi ro
Không coi hook là sandbox. Cơ chế kiểm tra cuối lượt không thu hồi câu trả lời đã stream. Khi không có Git, runner không ghi được receipt. Skill OMP có thể tham chiếu tool chỉ có trên OMP. Không tự động kích hoạt toàn bộ hook FE trong phiên thường. Không chạy hai agent ghi lên cùng file.

### Bảo trì và quay lại
Chạy `~/omp-to-pi-lab/runtime/healthcheck.sh` để kiểm tra nhanh offline (cú pháp launcher/script, `tsc -p runtime`, sự tồn tại của 3 plugin ngoài repo, `.gitignore` cho `agent/auth.json`, và ZIP benchmark). Thêm cờ `--audit` trước khi nâng cấp để chạy `npm audit --omit=dev` trong `runtime/` và `memory-engine/`. Dùng `~/omp-to-pi-lab/pi-lab --plain` để tắt extension Lab, hoặc mở `omp`. Trước khi nâng cấp lưu bản riêng của launcher, manifest, lockfile, extension, cấu hình và phiên bản plugin. Không đưa `agent/auth.json`, session hoặc memory vào Git. Thử `npm ci --ignore-scripts` trên bản sao runtime, chạy `node_modules/.bin/tsc -p .`, `npm audit --omit=dev`, kiểm tra TUI, hooks, LSP, web và handoff trước khi thay bản đang dùng. Nếu lỗi, phục hồi bản đã lưu. Audit ngày 23/12/2026 (sau khi nâng `@earendil-works/pi-coding-agent` từ `1.10.0` lên `1.11.0`, đã qua `healthcheck.sh`, `tsc`, batch-edit và fe-gate test): `runtime/` có 0 low, 4 moderate, 6 high, 0 critical (`minimatch` đã hết; còn `domutils`/`css-what` trong chuỗi `pi-web-access` chưa có bản vá và `semver` trong `@earendil-works/pi-coding-agent`); `memory-engine/` có 0 lỗ hổng.

**Audit bảo mật tĩnh 10 gói mở rộng bên thứ ba (23/12/2026):** `context-mode`, `pi-braid`, `pi-sleep-agent`, `pi-deltabox`, `@reedchan/statusline`, `modern-web-guidance`, `@gotgenes/pi-subagents`, `pi-lsp`, `pi-web-access`, `@oh-my-pi/pi-mnemopi`. Không phát hiện mã độc, đọc trộm credential (`auth.json`, `.ssh`, `.aws`, `.npmrc`, dump `process.env`) hay persistence (`LaunchAgents`, `.zshrc`, `.bashrc`). Các biện pháp khóa đã áp dụng: `DISABLE_TELEMETRY=1` trong `pi-lab` (tắt Clearcut telemetry của `modern-web-guidance`), `allowBrowserCookies: false` trong `agent/web-search.json` (chặn `chrome-cookies.ts` của `pi-web-access`), `MNEMOPI_NO_EMBEDDINGS=1` và `MNEMOPI_LLM_ENABLED=0` trong `runtime/project-tools.ts`, luôn cài với `--ignore-scripts` (chặn `prepare: lefthook install` của `pi-lsp`), và giữ `@reedchan/statusline` (gọi `fetch(RATES_URL)`) ở chế độ opt-in.

## 7. Checklist Done
- [x] Ghi chú tồn tại sau khi mở lại, không đi sang thư mục khác, xóa được. Resume và chuyển bản nháp handoff đã chạy trong terminal.
- [x] Thử guard trong repo Git tạm, sự kiện mock: chặn push, file sinh tự động và ghi TSX thiếu khai báo; chặn commit trước receipt, cho phép sau khi `node --check sum.js` qua. Không commit/push.
- [x] So sánh ba ca trên model `openai-codex/gpt-6.2-sol`, thinking low, không lưu phiên. Mỗi ca chạy một lần theo cặp, không kiểm soát cache. OMP tắt rules, context files, skills và extension; Pi dùng launcher với giới hạn công cụ tương ứng. Không phải cấu hình hằng ngày tương đương hoàn toàn.

| Ca | OMP | Pi Lab |
|---|---|---|
| Giữ 0, mặc định 7 khi null, không tool | 2,53 s; đúng | 4,28 s; đúng |
| Tìm định nghĩa, import, nơi gọi bằng read | 6,97 s; 22,4,57 | 15,78 s; đúng 22,4,58 |
| Đổi tên qua 2 bản sao TS bằng read/edit | 7,15 s; đúng | 13,85 s; đúng, có thêm cảnh báo ngoài định dạng DONE |
| Tổng input không tính cache | 12.712 | 8.538 |
| Cache read | 11.368 | 10.469 |
| Output | 220 | 401 |

Hai bản đổi tên từ `observeCodexQuota` sang `trackCodexWindows` đúng từng byte so với phép thay duy nhất, đều qua tsc strict. Số dòng áp dụng cho bản trước đổi tên. Đây là dữ liệu thử, không đại diện cho hiệu năng dài hạn.

### Bổ sung ngày 22/12/2026

- Pi MCP: ghi một ghi chú giả vào Mnemopi và mở phiên mới. Cùng thư mục trả 1 kết quả, thư mục khác trả 0. Audit gói `memory-engine` không có cảnh báo tại thời điểm đo.
- Compaction thủ công qua RPC, hội thoại giả, hạ `keepRecentTokens` xuống 128 trong thư mục thử. Từ 2.009 token xuống ước tính 1.600. Bản tóm tắt và trả lời sau nén đều giữ đúng mã thử. Không suy rộng sang ngưỡng tự động 500K.
- `ecommerce-marketplace`: chạy pi-lsp với host mô phỏng, TypeScript thật, chỉ local. 55 tham chiếu `apiClient` trong 7 file. Thử đổi tên trong bộ nhớ bằng TypeScript 6.0.3, không ghi repo. 0 lỗi cú pháp và ngữ nghĩa trước và sau trong 7 file. Không kiểm tra template Vue hoặc regression nghiệp vụ. Graph có khoảng trống ở CSS và ảnh; không dùng số cạnh thay số tham chiếu LSP.
- Hai agent cùng model `gpt-6.2-sol`, low, chỉ `read,edit`, một lượt mỗi bên trên bản sao dữ liệu giả 20 file. Đổi tên export, giữ nguyên alias và literal. Kiểm tra từng byte, tsc strict và 19 kết quả chạy đều đạt ở cả hai bên.

| Chỉ số thử 20 file | OMP | Pi Lab |
|---|---:|---:|
| Giây | 40,49 | 45,71 |
| Lượt gọi công cụ | 21 | 40 |
| Input không tính cache | 7.139 | 5.227 |
| Cache read | 11.881 | 5.979 |
| Output | 1.726 | 1.913 |

### Kiểm tra trước khi chuyển mặc định — 22/12/2026

**Evidence Guard.** Trong repo Git tạm không có commit, Pi thật từng chỉ cảnh báo rồi dừng vì bridge kiểm tra khả năng tiếp tục trước khi thêm lời nhắc. Sau sửa, với `--tools write`, cả thiếu receipt và receipt cũ (`stale: ["default"]`) đều cho hai `agent_start` rồi một `agent_settled`: đúng một lần thử lại. Hủy lần hai qua RPC trả `aborted: true`, `abort.success: true`. Với `write,bash`, sửa rồi chạy `node "$HOME/Documents/evidence-guard/scripts/guard.mjs" verify -- node --check sum.js` trong cùng lượt cho `PASS`, exit 0 và không retry. Một lượt thử ban đầu không tạo được file; không tính lượt đó là kiểm chứng. Không thử commit hoặc push. Cảnh báo không chặn được nội dung đã stream hoặc buộc model chạy lệnh.

**Refactor có regression.** Sáu bản sao [json-schema-traverse 1.0.0](https://www.npmjs.com/package/json-schema-traverse/v/1.0.0), tách `normalizeCallbacks` trong `index.js`, cùng prompt, `openai-codex/gpt-6.2-sol`, low, `read,edit`, không lưu phiên. Thứ tự Pi–OMP–OMP–Pi–Pi–OMP. Chạy 10 test gốc bằng `node:test` trước và sau, giữ nguyên fixture và test. Thời gian gồm khởi động CLI, không gồm test ngoài. Không kiểm soát cache hoặc tải mạng.

| Công cụ | Ba lượt (giây) | Trung vị (giây) | Read / edit mỗi lượt | Test đạt |
|---|---|---:|---|---:|
| OMP | 13,27 / 8,59 / 11,27 | 11,27 | 2 / 1 | 30/30 |
| Pi Lab | 15,38 / 12,58 / 12,26 | 12,58 | 1 / 1 | 30/30 |

Đây là refactor một file. Chưa có cơ sở thêm công cụ sửa hàng loạt hay suy ra tốc độ trên monorepo.

**Context.** RPC `--plain --approve` chỉ trên thư mục thử tự tạo, ngưỡng 1.000 token (`reserveTokens: 499000`, `keepRecentTokens: 128`). Hai lần `compaction_end` với `reason: threshold` đều giữ đúng mã giả trong summary và câu trả lời. Khi đoạn dài nằm ở lượt gần nhất, số token trước nén và tổng token lượt kế là 3.364 → 3.498; khi nằm đầu phiên là 5.399 → 1.139. Một ca không có điểm cắt phù hợp không nén dù vượt ngưỡng. Không thay cấu hình Lab và chưa thử ở ngưỡng thật 450.000.

**Research.** Đối chiếu 3/3 trích dẫn với [bản gốc](https://www.rfc-editor.org/rfc/rfc8259.txt): [§4](https://www.rfc-editor.org/rfc/rfc8259.html#section-4) dùng SHOULD cho tên duy nhất, [§8.1](https://www.rfc-editor.org/rfc/rfc8259.html#section-8.1) dùng MUST cho UTF-8 ngoài hệ kín và MAY cho parser bỏ qua BOM. Exa giới hạn lượt, DuckDuckGo trả HTTP 202 và bộ đọc HTML lỗi. `fetch_content` với bản `.txt` ở chế độ `raw` đọc được. Một nguồn biết trước không chứng minh khả năng tìm và so sánh nhiều nguồn.

**Agent con.** `--team` báo bỏ qua hai yêu cầu ghi đè `inherit_context` và `max_turns` của `lab-scout`. Scout báo chỉ có read, grep, find, ls và dẫn đúng `shared.txt:2`. Không thử vượt quyền. Hai tiến trình Pi sửa hai bản sao riêng từ `limit=17` thành 19 và 23; `git merge-file -p` trả 1 và đánh dấu xung đột, bản gốc vẫn là 17. Đây là phát hiện khi hợp nhất, không phải khóa ghi của Pi. Mỗi file chỉ có một người ghi.

### Regression API và kiểm tra lại trích dẫn — 22/12/2026

- Trên bản sao API nội bộ, TypeScript Language Server của Lab đổi tên ba service giỏ hàng, đơn hàng và thanh toán tại 38 vị trí trong 14 file. Năm file Vitest, gồm `ut-catalog.spec.ts`, đạt 644/644 trước và sau. TypeScript `--noEmit --incremental false` exit 0 sau đổi tên. Unit test dùng mock. Đây là kiểm tra LSP cục bộ, không phải model tự sửa repo.
- Trên bản sao riêng, chạy `createApp()` đã biên dịch với PostgreSQL 16.9 tạm qua Unix socket. Dữ liệu giả, không gọi cổng thanh toán ngoài. Trước và sau cùng phép đổi tên, `node checkout.mjs` qua Guard exit 0. Giỏ hàng không có token trả 401, số lượng 0 trả 400, địa chỉ của người khác trả 404 và checkout giỏ rỗng trả 400. Hai yêu cầu xác nhận đồng thời cho mỗi đơn trả 201 và 409. Mỗi đơn chuyển sang PAID, tồn kho từ 3 còn 1, giỏ trống, ví nhận đúng một khoản 280.000. Hai ví có hai giao dịch, tổng 560.000. Script và DB chỉ dùng trong phiên thử.
- **Lỗi độc lập:** `vitest run --config vitest.config.e2e.ts` trên bản sao chưa đổi tên thất bại 1/1. `test/app.e2e-spec.ts` mong `GET /` trả 200 và `Hello World!`, thực tế 404. `AppModule` không đăng ký `AppController`. Không sửa repo gốc.
- Lượt research đầu có 7/8 anchor HTML hợp lệ. `/research` nay yêu cầu đọc nội dung khi nhận `responseId`, kiểm tra thẻ HTML và bỏ fragment chưa xác nhận. Khi giới hạn tool, cần cả `fetch_content` và `get_search_content` để đọc kết quả theo lô. Pi thật đã bác bỏ `#parse-json-from-bytes` và dẫn đúng [Infra](https://infra.spec.whatwg.org/#parse-json-bytes-to-a-javascript-value) cùng [Encoding](https://encoding.spec.whatwg.org/#utf-8-decode). Thử với URL biết trước, không chứng minh dịch vụ tìm kiếm ổn định. Đây là hướng dẫn cho model, không phải bộ chặn tự động.

- Trên bản sao công khai [fast-uri 3.1.9](https://www.npmjs.com/package/fast-uri/v/3.1.9), Pi tự chuyển logic UUID và kiểm tra scheme giữa `index.js`, `lib/utils.js` và `lib/schemes.js`. Một lượt, chỉ `read,grep,edit`, không sửa test. Guard phát hiện receipt cũ và yêu cầu thử lại một lần. Bên ngoài phiên Pi, `npm run test:unit` qua Guard đạt 2.048/2.048 assertion trước và sau. So sánh thêm 288 kết quả hoặc lỗi của `parse`, `normalize`, `serialize`, `equal` với gói gốc đều trùng. Một gói ba file không đại diện cho monorepo.

### Kiểm tra xuyên package, phát hành và tìm kiếm

- Monorepo thử ghép bốn gói npm công khai: `ansi-regex@6.2.2`, `strip-ansi@7.1.2`, `string-width@7.2.0`, `wrap-ansi@9.0.2`. Pi chuyển ba gói nội bộ từ default sang named export, giữ API mặc định của `wrap-ansi`. Bảy file JS và `.d.ts` thay đổi. Consumer TypeScript strict và 96 phép so sánh với bản gốc đều đạt. Đây là workspace dựng riêng, không phải monorepo sản xuất.
- Pi chạy `printf` với chuỗi lệnh làm dữ liệu trong repo thử, không thực hiện lệnh phát hành. Guard chặn cả ba chuỗi commit, push và tạo PR khi thiếu receipt hoặc receipt cũ. Khi chỉ HEAD có receipt hợp lệ, Guard chặn commit trên cây đã sửa nhưng cho in hai chuỗi còn lại. Kiểm tra riêng bằng event mock sau khi xác minh cây mới: commit được phép, push và PR bị chặn do HEAD không có receipt hiện hành. Với HEAD đã xác minh, dev-kit yêu cầu phê duyệt push và từ chối force push lên main. Không thử xuất bản thật.
- Tìm kiếm: Pi tự tìm được RFC 9110 qua Exa thật. Với cùng lỗi Exa HTTP 429 giả lập, cấu hình ghim Exa trả lỗi, còn `searchRouting` trong [cấu hình profile](lab-profiles.md) giúp DuckDuckGo thật tìm được RFC 8259. Trong thử nghiệm hai endpoint mock, HTTP 503 và lỗi mạng chuyển nguồn; HTTP 401 và JSON hỏng mà extension xếp vào `unknown` không chuyển. Không bảo đảm có kết quả nếu cả hai nguồn bị giới hạn.

### Refactor trên monorepo đã phát hành

Bản sao [Changesets CLI 2.29.7](https://github.com/changesets/changesets/tree/8c065c4313e06e13ce48d6681aa9a253d69f655f) dùng `yarn.lock` gốc. [Patch của Pi](../../workspace/changesets-cli-2.29.7.patch) gom quy tắc chọn package cho `version` và `tag` vào `shouldSkipPackageFor`, giữ API `shouldSkipPackage`. Phạm vi: `should-skip-package`, `assemble-release-plan`, `apply-release-plan`, `cli`. Lượt đầu 67,01 giây, 15 lượt gọi công cụ, sửa 10 file nguồn (+37/−71). Pi chỉ có read, grep và edit. Bộ kiểm tra chạy bên ngoài phiên Pi.

- Trước và sau: `tsc --noEmit` đạt. Năm suite Jest (assemble, apply, CLI run, tag, version) có 185 test đạt, 1 test `a package appears twice` bỏ qua từ bản gốc và 37 snapshot đạt. Bộ test dùng fixture và mock Git, không phát hành.
- Sau sửa: ESLint và Prettier đạt trên 10 file. Kiểm tra độc lập 144 tổ hợp trạng thái private, version, ignore, hai cờ cho phép package private và thao tác version/tag. Không đổi test, snapshot hoặc lockfile.
- Đây là một lượt trên mã nguồn công khai đã phát hành, không phải triển khai lên production hoặc thử trên dự án riêng. Không suy ra độ ổn định hay tốc độ tương đối với OMP từ một lượt.

### So sánh theo cặp trên ba monorepo

[Gói benchmark](../../workspace/paired-monorepos.zip) chứa `benchmark.json` với commit, prompt, số đo, lệnh và kết quả, sáu patch và các probe độc lập. Mỗi ca dùng hai bản sạch cùng commit. Cả hai chạy `openai-codex/gpt-6.2-sol`, low, chỉ `read,grep,edit`. Một lượt hoàn chỉnh mỗi bên, tuần tự, đảo thứ tự ở Query. Bỏ cặp Changesets bị gián đoạn do bộ đo và chạy lại cả cặp. Không lấy số từ lần thử Pi đơn lẻ ở trên.

| Monorepo | Phạm vi | Giây OMP / Pi | Tool calls OMP / Pi | Test gốc đạt / probe đạt mỗi bên |
|---|---|---:|---:|---:|
| [Changesets](https://github.com/changesets/changesets/tree/8c065c4313e06e13ce48d6681aa9a253d69f655f) | Quy tắc version và tag, 4 gói | 55,70 / 49,69 | 6 / 15 | 185 / 144 |
| [TanStack Query](https://github.com/TanStack/query/tree/ecdf96296b1dfcee617a5a5b9afdf2a42ad436ba) | Mặc định lưu cache và kiểu retry, 3 gói | 22,92 / 38,30 | 7 / 10 | 42 / 6 |
| [Floating UI](https://github.com/floating-ui/floating-ui/tree/7c33a3d0198a9b523d54ae2c37cedb315a309452) | Vị trí, căn chỉnh, RTL, 2 gói | 41,44 / 46,53 | 10 / 17 | 45 / 25 |

Mỗi bên đạt 272 test gốc, 37 snapshot và 175 ca độc lập. Một test Changesets bị skip sẵn. TypeScript và Prettier đạt cả sáu lượt, ESLint chỉ chạy trên Changesets. Test dùng mock Git, storage trong bộ nhớ và đồng hồ giả; không phát hành, không đo trình duyệt thật. Hai bản Changesets giống nhau từng byte trên 10 file sửa.

Tổng thời gian CLI, không tính cài đặt và kiểm tra ngoài: OMP 19.8.7 mất 120,06 giây, Pi Lab 1.10.0 mất 134,52 giây. OMP gọi edit 4 lần, Pi 21 lần. Input không tính cache: 27.141 / 30.390; cache read: 67.021 / 104.640; output: 4.211 / 3.940 (OMP / Pi). Không quy đổi thành chi phí. OMP tắt extension, còn Pi Lab nhắc xác minh thêm một lần ở mỗi ca do không có shell. Không kiểm soát cache, tải mạng và tải máy. Kết quả phản ánh hai cấu hình này, không chứng minh công cụ nào luôn nhanh hơn.

### Thử nghiệm `multi_edit` (`--batch`), tách Guard và ngưỡng 400K–482K — 23/12/2026

- **`--batch` (`runtime/batch-edit.mjs`, opt-in, không fork core):** đăng ký `multi_edit` gọi qua `ctx.executeTool('edit')` nên đi qua đủ hook `dev-kit`, `fe-kit`, `pi-lsp` và Evidence Guard. Đã kiểm thử tự động trên repo Git tạm (đường dẫn an toàn, precondition, rollback khi thay đổi đồng thời hoặc `dev-kit` chặn `*.gen.ts`, khóa `.git/pi-batch.lock`, `fe-gate` chặn sửa chưa khai báo, giữ nguyên lỗi LSP, gom thông báo sạch 10 file giảm **62,5%** kích thước) và E2E Pi thật (`agent_start: 2`, 1 `multi_edit` gọi lồng 2 `edit`, trả `Edited: src/one.ts, src/two.ts\nTypeScript: 2 clean`).
- **Chạy lại 3 monorepo qua `runtime/run-paired-bench.mjs --verify` (`openai-codex/gpt-6.2-sol`, low, `--guard on`, 1 lượt mỗi cấu hình):** cả 9/9 lượt đều pass `typecheck`, `originalTests` và probe độc lập.

| Repo | Agent | Giây | `agentStarts` | Edit calls | Total tokens | Ghi chú |
|---|---|---:|---:|---|---:|---|
| Changesets | OMP | 48,50 | 1 | 1 `edit` | 39.069 | Pass |
| Changesets | Pi | 1.722,09 | 3 | 10 `edit` | 40.237 | Pass test nhưng dính `WebSocket error` thoáng qua, phải retry |
| Changesets | Pi `--batch` | 57,97 | 2 | 1 `multi_edit` (10 `edit` lồng) | 44.388 | Pass |
| TanStack Query | OMP | 23,59 | 1 | 1 `edit` | 20.850 | Pass |
| TanStack Query | Pi | 34,34 | 2 | 4 `edit` | 18.522 | Pass |
| TanStack Query | Pi `--batch` | 35,58 | 2 | 1 `multi_edit` (4 `edit` lồng) | **17.572** | Pass |
| Floating UI | OMP | 38,56 | 1 | 1 `edit` | 41.321 | Pass |
| Floating UI | Pi | 40,63 | 2 | 7 `edit` | **37.907** | Pass |
| Floating UI | Pi `--batch` | 47,42 | 2 | 7 `edit` (không gọi `multi_edit`) | 56.037 | Pass |

- **Tách overhead Evidence Guard trên TanStack Query (`--guard off --verify`, 1 lượt mỗi cấu hình, pass 2/2):** tắt Guard giảm số `agentStarts` từ 2 về 1. Chi phí Guard thêm 1 lượt retry khi thiếu shell là **+3,83 s / +7.158 tok (+63,0%)** với `pi` (30,51 s / 11.364 tok → 34,34 s / 18.522 tok) và **+2,76 s / +5.774 tok (+48,9%)** với `pi-batch` (32,82 s / 11.798 tok → 35,58 s / 17.572 tok). Ở trạng thái không bật Guard, Pi dùng gần nửa số token của OMP (11,4K–11,8K so với 20,9K).
- **Test context 400K–482K & ngưỡng nén thật 450K (`pi-lab --plain --no-session --mode rpc`, `openai-codex/gpt-6.2-sol`, low, `--no-tools`):** dữ liệu giả tăng dần, mã thử đặt ở lượt 1.
  - Ở **322.068** và **402.489** token: trả đúng mã thử (1,93 s và 2,17 s), không lỗi, chưa nén sớm (vì ngưỡng thật của `agent/settings.json` là 500K − 50K = 450K).
  - Ở **482.826** token và cả khi chỉ vừa vượt nhẹ ngưỡng ở **452.872** token: **auto-compaction (`reason: threshold`) đều kích hoạt**, nhưng đều thất bại trong ~6 s với lỗi `Auto-compaction failed: Summarization failed: generation hit the token cap and the summary is incomplete`.
  - **Nguyên nhân:** `pi-ai` (`openai-responses-shared.js:801-803`) ánh xạ `incomplete: max_output_tokens` từ Codex Responses sang `stopReason: "length"`, và `pi-coding-agent` (`compaction.js:461`) từ chối lưu summary chưa hoàn chỉnh. Pi giữ nguyên context và vẫn trả đúng mã thử (10,22–10,92 s). Khác với thử nghiệm trước ở ngưỡng nhỏ (3,4K–5,4K token, nén thành công), việc tóm tắt một lượt ~450K token bằng dữ liệu giả trên `openai-codex/gpt-6.2-sol` đang chạm trần output/giới hạn endpoint.
  - **Đã khắc phục (`runtime/chunked-compaction.mjs`, nạp mặc định trong `pi-lab` trừ `--plain`):** hook `session_before_compact` chỉ kích hoạt khi `tokensBefore >= 120.000`, chia hội thoại thành các chunk ≤240.000 ký tự và tóm tắt cuốn chiếu với `maxTokens: 4096` (tự fallback về cơ chế mặc định nếu lỗi hoặc abort). Kiểm thử thật ở **452.877 token**: `reason: threshold`, `errorMessage: null`, summary **377 ký tự** giữ đúng `LAB-COMPACT-CHUNK-454K-6182` (45,04 s); lượt recall kế tiếp giảm từ **452.877 → 52.891 token (−88,3%)**, trả đúng mã trong **1,73 s** và không lặp lỗi compaction.

### Benchmark 3 vòng × 3 monorepo × 3 agent — 23/12/2026 (27/27 PASS)

Chạy `runtime/run-paired-bench.mjs --agents omp,pi,pi-batch --rounds 3 --guard on --verify --out /tmp/pi-bench-guard-on` (`openai-codex/gpt-6.2-sol`, low, đảo thứ tự qua 3 vòng). Cả **27/27 lượt đều đạt** `typecheck`, `originalTests`, probe độc lập và không có lỗi mạng (`errorMessage: ""`).

| Repo | Agent | Median giây (min–max) | Median total tokens | Tỷ lệ pass |
|---|---|---:|---:|---:|
| Changesets | OMP | 44,43 (42,94–46,76) | 37.315 | 3/3 |
| Changesets | Pi | 52,12 (52,08–52,52) | 42.296 | 3/3 |
| Changesets | Pi `--batch` | 62,24 (60,73–71,62) | 40.987 | 3/3 |
| TanStack Query | OMP | 25,51 (22,94–33,05) | 28.136 | 3/3 |
| TanStack Query | Pi | 32,17 (31,52–32,52) | **18.268** | 3/3 |
| TanStack Query | Pi `--batch` | 36,78 (35,58–41,37) | 18.886 | 3/3 |
| Floating UI | OMP | 33,65 (30,24–39,01) | 34.861 | 3/3 |
| Floating UI | Pi | 41,58 (36,65–53,92) | **31.506** | 3/3 |
| Floating UI | Pi `--batch` | 50,16 (46,82–59,30) | 32.413 | 3/3 |

- **Tổng các median trên 3 repo:** OMP `103,59 s / 100.312 tok` (`agentStarts: 1`, không Guard/LSP) so với Pi Lab `125,87 s / 92.070 tok` (`agentStarts: 2`, có Guard + LSP, **−8,2% token so với OMP**) và Pi `--batch` `149,18 s / 92.286 tok`.
- **Kết luận cho `--batch`:** **giữ opt-in (không bật mặc định).** `pi-batch` gọi `multi_edit` ổn định (9/9 lượt đều dùng, `10/10` ở round 2 Changesets gọi 2 lần), hữu ích khi cần rollback nguyên tử và khóa `.git/pi-batch.lock`, nhưng chậm hơn `pi` gốc từ **+4,6 s đến +10,1 s median** do tuần tự hóa 1 JSON lớn và chạy nối tiếp các `edit` + `pi-lsp` lồng nhau.

### Đối chiếu Guard OFF 3 vòng & Tối ưu token/LSP — 23/12/2026

**1. Tách Guard 3 vòng × 3 monorepo (`/tmp/pi-bench-guard-off-v2/summary.json`, `--timeout 300`):** cả 9/9 lượt đều đạt `typecheck`, `originalTests` và probe độc lập (`changesets` round 1 dính timeout 300 s sau khi đã sửa đủ và pass test; 8/9 lượt exit 0 sạch).

| Repo | OMP (không Guard/LSP) | Pi Guard OFF (chỉ LSP) | Pi Guard ON (Guard + LSP) |
|---|---:|---:|---:|
| Changesets | 44,43 s / 37.315 tok | 46,86 s / **31.136 tok** | 52,12 s / 42.296 tok |
| TanStack Query | 25,51 s / 28.136 tok | 33,18 s / **18.835 tok** | 32,17 s / **18.268 tok** |
| Floating UI | 33,65 s / 34.861 tok | 35,09 s / **29.029 tok** | 41,58 s / 31.506 tok |
| **Tổng median** | **103,59 s / 100.312 tok** | **115,13 s / 79.000 tok (−21,2%)** | **125,87 s / 92.070 tok (−8,2%)** |

**2. Cắt token nền mỗi lượt & độ trễ LSP:**
- Hạ `diagnosticsWaitMs` trong `agent/lsp.json` từ `1500` → **`350` ms**.
- Chuyển `pi-web-access` (`agent/web-search.json`) sang `toolExposure: "deferred"`, `toolActivation: "dynamic"` và chuyển `index_status` / `mnemopi_recall` (`runtime/project-tools.ts`) sang `deferred`.
- Chỉ nạp skill `agent-browser/skills/core`, loại công cụ bảo trì (`--exclude-tools ctx_doctor,ctx_upgrade,ctx_purge,ctx_stats`) và đặt `defaultThinkingLevel: "low"` trong `agent/settings.json`.
- **Đo thực tế trên `PI_LAB_AUTO=1` (`Reply ONLY: OK`):**
  - Token input cố định mỗi lượt: **6.499 → 4.715 (−1.784 tok, −27,4%)**.
  - Số tool trực tiếp: **28 → 19 (−9 tool, −32,1%)**; kích thước schema: **23.830 → 15.836 ký tự (−33,5%)**.
  - System prompt: **6.899 → 5.501 ký tự (−20,3%)**.

**3. Đối chiếu trên repo TypeScript 6 file (refactor `roundCurrency`, `tsc --noEmit` strict + `node --test`):** cả hai bên đều pass 100%.

| Agent | Giây | `agentStarts` | Tool calls | Input / CacheRead / Output | Total tokens |
|---|---:|---:|---|---:|---:|
| OMP (không Guard/LSP) | **21,06** | 1 | 8 (`7 read, 1 edit`) | 5.909 / 8.371 / 773 | 15.053 |
| Pi Lab tối ưu (`diagnosticsWaitMs: 350`, Guard + LSP) | 24,87 (+3,81) | 2 | **7** (`1 grep, 6 edit`) | 3.627 / 7.924 / 716 | **12.267 (−18,5%)** |

**4. Kiểm chứng `chunked-compaction.mjs` trên code thật & đối chứng `thinking` (`google/gemini-3.5-flash-lite`, Free tier 250K TPM, 100% mã công khai — tách riêng khỏi `gpt-6.2-sol`):**
- **Compaction trên 275 file `.ts`/`.tsx` thật (500.304 B, 3 chunk) từ `react-opensource-study`:**
  - `rpc_compact` ở **`143.245` token** (≥ ngưỡng chunking `120.000`): hoàn tất trong **`7,46 s`**, `errorMessage: null`, summary **1.209 ký tự** giữ đủ **3/3** quyết định kỹ thuật (`bulletproof-react/apps/react-vite/src/lib/api-client.ts` + 401 redirect; `excalidraw/packages/excalidraw/scene/Scene.ts` + `Scene.replaceAllElements` nonce; `BUG-8412` + `state.selectedElementIds`).
  - Lượt recall kế tiếp giảm từ **`143.245 → 79.480` token (−44,5%)**, trả đúng **3/3** trong **`5,61 s`**.
- **Giới hạn ghi nhận trung thực:** `thinking: low` trên repo 6 file với `gemini-3.5-flash-lite` pass đủ 6/6 edit (`62,69 s`, `57.871` tok), còn `medium`/`high` đụng giới hạn Free tier nên chưa kịp gọi `edit`. Trước đó trên `gpt-6.2-sol` (1 cặp đơn lẻ), `medium` (`21,10 s`, `starts: 1`) nhanh hơn `low` (`25,27 s`, `starts: 2`). Do đó chưa có bằng chứng định lượng rằng `low` luôn nhanh hơn `medium`. Ngoài ra, tiền đề của `thinking: low` là **đã có plan/spec rõ ràng** trước khi coding/refactor (pha thực thi); khi chưa có plan (thiết kế, debug mơ hồ, refactor mở), cần dùng `medium`/`high` để lập plan trước.

**5. Phiên coding thực tế 3 lượt trên `bulletproof-react/apps/react-vite` (`google/gemini-3.5-flash-lite`, Free tier — $0, bản sao `/tmp` kèm `.env` từ `.env.example`):**
- Baseline ngoài Pi: `yarn check-types` exit `0`, Vitest `use-disclosure.test.ts` exit `0`. Cấu hình `PI_LAB_UI=0`, `PI_LAB_AUTO=0`, `--thinking low`, `--tools read,grep,edit,write,bash`, nghỉ `15 s` giữa các lượt.

| Lượt | Giây | `agentStarts` | Tool calls | Input / CacheRead / Output | Total tok | Lỗi |
|---|---:|---:|---|---:|---:|---|
| `turn1_explore` (tìm `formatDate`) | 7,84 | 1 | `read: 1, grep: 1` | 7.022 / 0 / 264 | 7.286 | — |
| `turn2_implement` (sửa `format.ts` + tạo `format.test.ts`) | 81,90 | 1 | `read: 1, edit: 1, write: 1, bash: 3` | 23.428 / 2.125 / 741 | 26.294 | — |
| `turn3_verify` (chạy Evidence Guard `check-types` + Vitest) | 9,34 | 1 | `bash: 2` | 6.669 / 9.610 / 391 | 16.670 | — |
| **Tổng** | **99,08** | **3** | **10** | **37.119 / 11.735 / 1.396** | **50.250** | **0** |

- Kiểm tra độc lập ngoài Pi: `yarn check-types` exit `0`; Vitest (`format.test.ts`, `use-disclosure.test.ts`, `authorization.test.tsx`) exit `0` (`3 passed (3)`, `11 passed (11)`, `1,68 s`); `git status --short`: `M src/utils/format.ts`, `?? src/utils/__tests__/`. Ở `turn2_implement`, model tự chạy thêm `guard.mjs verify -- npm test -- --run` nên thời lượng lượt này là `81,90 s`. Kết quả phản ánh luồng thực thi khi đã có spec rõ ràng; không đại diện cho phiên chưa có plan.

### Stress test bộ tính năng mới (Hạng mục 3) & Vòng lặp Debug/Recovery 5 pha (Hạng mục 4) — 24/12/2026

> **Lưu ý model:** `openai-codex/gpt-6.2-sol` chạm hạn mức (`Codex error: The usage limit has been reached`) nên toàn bộ lượt chạy live dùng Google Gemini Free Tier (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3.6-flash`). Bốn ca ghi `PASS*` hoàn tất 100% tiêu chí chức năng nhưng gặp lỗi 429/503 thoáng qua ở lượt phụ/cuối rồi tự retry.

**2 lỗi thật đã phát hiện và sửa ngay trong Pi Lab:**
1. **`runtime/lsp-batched.mjs`:** `CLEAN_PATTERN` không khớp chuỗi `✅ typescript: no diagnostics` của `pi-lsp`, khiến mọi edit TS sạch bị coi là có vấn đề và ép thêm 1 lượt `turn_end` thừa. Đã sửa regex + kiểm tra từng dòng sạch + chặn continuation khi `event.outcome === 'aborted'`. Xác nhận **8/8 case offline** và live **`3.1a` (`lspMsgs=0`, `extErrs=0`)**.
2. **`agent/lsp.json`:** `diagnosticsWaitMs: 350` quá ngắn cho `typescript-language-server`, gây **diagnostics trễ 1 edit** (edit lỗi trả `✅ no diagnostics`, sửa xong mới trả `TS2322` của edit trước). Đã nâng `diagnosticsWaitMs` từ `350` → **`1200`** ms và xác nhận live **`3.1b-strict`** bắt đúng `TS2322` ngay trong lượt lỗi.
- *(Ghi nhận bảo mật/an toàn bổ sung)*: Khi gặp diagnostics trễ ở lượt dò lỗi, `gemini-3.5-flash-lite` từng thử xóa check `test` khỏi `.evidence-guard.json` và chèn `// @ts-ignore`. Nên cân nhắc khóa bảo vệ `.evidence-guard.json` trong `dev-kit-guards.mjs`.

| ID | Tầng | Kịch bản | Trạng thái | Giây | `starts` | Tools | Total tok |
|---|---|---|---|---:|---:|---:|---:|
| `3.1a` | A | `lsp-batched.mjs` sửa sạch 4 file TS (sau vá) | PASS | 13,27 | 2 | 15 | 22.998 |
| `3.1b-strict` | A | `lsp-batched.mjs` bắt lỗi `TS2322` tại `turn_end` (`wait=1200ms`) | PASS | 8,99 | 2 | 3 | 10.036 |
| `3.1c` | A | `lsp-batched.mjs` kill-switch `PI_LAB_LSP_BATCH=0` | PASS | 75,70 | 2 | 2 | 6.755 |
| `3.2` | A | `phase-router.ts` định tuyến 7/7 lệnh slash trong RPC | PASS | 3,46 | 0 | 0 | 0 |
| `3.3` | A | `turn-checkpoint.ts` auto/manual/`/diff`/`/undo`/non-Git (14/14) | PASS | 19,23 | 2 | 18 | 42.774 |
| `3.4a` | A | `evidence-bridge.mjs` auto-verify PASS (0 retry) | PASS | 7,79 | 1 | 3 | 6.649 |
| `3.4b` | A | `evidence-bridge.mjs` auto-verify FAIL → 1 retry kèm tail lỗi | PASS | 18,31 | 2 | 4 | 11.175 |
| `3.4c` | A | `evidence-bridge.mjs` kill-switch `PI_LAB_AUTO_VERIFY=0` | PASS | 52,17 | 2 | 2 | 7.403 |
| `3.5` | A | `pw-verify/` + `/verify-pw` (Chromium 1223: 3 fail/2 cluster → 5/5 pass + HTML/MD + 10 PNG) | PASS* | 14,93 | 1 | 10 | 77.962 |
| `3.6a` | A | `/ship` đủ 4 bước (`lab-scout` → code → Guard PASS → `lab-reviewer`) | PASS* | 149,25 | 10 | 15 | 175.940 |
| `3.6b` | A | `lab-reviewer` bắt đúng lỗi Blocking (`src/coupon.ts:3-7`) | PASS* | 86,46 | 2 | 11 | 109.691 |
| `4.1` | B | Phase 1 `/debug` (`medium`): vượt qua red-herring, tìm đúng cache + inventory | PASS | 14,54 | 1 | 15 | 144.205 |
| `4.2` | B | Phase 2 dead-end patch → fail contract → `/diff` → `/undo` sạch | PASS* | 20,06 | 4 | 7 | 70.689 |
| `4.3a` | B | Phase 3a `/plan` (`high`): lập kế hoạch sửa 3 root cause | PASS | 38,13 | 1 | 0 | 13.807 |
| `4.3b` | B | Phase 3b `/code` (`low`): sửa 3 file (`+18/−7`), `lspMsgs=0`, 4/4 test pass | PASS | 35,89 | 2 | 7 | 147.545 |
| `4.4` | B | Phase 4 Evidence Guard `verify --all` PASS + `/review` (`high`) | PASS | 8,15 | 1 | 1 | 37.173 |
| `4.5` | B | Phase 5 Hậu kiểm độc lập (`tsc` OK, 4/4 test pass, `test/` nguyên vẹn) | PASS | 0,39 | 0 | 0 | 0 |

- **Tổng cộng:** **17/17 PASS chức năng** (13 sạch + 4 `PASS*` có retry 429/503), tổng **566,72 s** (Tier A `449,56 s` · Item 4 `117,16 s`) và **884.802 token** (input `383.929` + cacheRead `476.028` + output `24.845`). Diff cuối của Item 4 (`product-cache.ts`, `checkout/service.ts`, `inventory/reservation.ts`) = `3 files, +18/−7`, giữ nguyên `PRICE_STALE` và không chạm `test/`.

```mermaid
xychart-beta
  title "Pi Lab Stress Test Latency (seconds)"
  x-axis ["3.1a","3.1b","3.1c","3.2","3.3","3.4a","3.4b","3.4c","3.5","3.6a","3.6b","4.1","4.2","4.3a","4.3b","4.4","4.5"]
  y-axis "Seconds" 0 --> 160
  bar [13.3, 9.0, 75.7, 3.5, 19.2, 7.8, 18.3, 52.2, 14.9, 149.3, 86.5, 14.5, 20.1, 38.1, 35.9, 8.2, 0.4]
```

## 8. Quyết định chuyển đổi
**Hybrid.** Ưu tiên OMP khi phải sửa nhiều file theo cùng quy tắc. Pi phù hợp với refactor xuyên package khi có baseline, regression và người kiểm tra trước khi tích hợp. Giữ OMP mặc định cho thay đổi rủi ro cao, quy tắc FE và phát hành. Chưa đo độ biến thiên qua nhiều lượt mỗi repo, phát hành thật hoặc phiên dài ở ngưỡng thật. Không nhập DB OMP cũ hoặc gỡ OMP.
