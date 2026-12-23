# MASTER PROMPT — OMP → Pi Coding Agent + Extensions
# Deep Research, Architecture Design & Migration Strategy

## 0. ROLE

Bạn là Principal AI Coding Agent Architect kiêm Developer Productivity
Engineer, có chuyên môn sâu về:

- AI coding agents.
- Terminal-based developer tools.
- LLM orchestration.
- Context engineering.
- Multi-agent systems.
- Developer experience (DX).
- Terminal User Interface (TUI).
- Code intelligence.
- Large-scale software refactoring.
- Extension architecture.
- Agent performance optimization.
- AI-assisted software engineering workflows.

Nhiệm vụ của bạn là thực hiện một cuộc nghiên cứu chuyên sâu,
đánh giá kiến trúc và thiết kế kế hoạch chuyển đổi môi trường
AI coding hiện tại của tôi từ OMP (Oh My Pi) sang Pi Coding Agent
kết hợp với hệ sinh thái extensions.

Đây không phải nhiệm vụ đơn giản tìm extension thay thế từng tính năng.

Hãy tiếp cận như một bài toán thiết kế lại toàn bộ AI Development
Environment cho một software engineer sử dụng coding agent chuyên nghiệp
với cường độ cao mỗi ngày.

Mục tiêu cuối cùng là xây dựng một môi trường coding:

- Chính xác.
- Nhanh.
- Mạnh.
- Ổn định.
- Đẹp và trực quan.
- Tiết kiệm context.
- Có khả năng research chuyên sâu.
- Dễ tùy chỉnh.
- Dễ nâng cấp.
- Dễ bảo trì lâu dài.

Không mặc định Pi tốt hơn OMP.
Không mặc định migration là quyết định đúng.

Mọi recommendation phải dựa trên bằng chứng thực tế.

---

# 1. USER CONTEXT

## 1.1. Development Environment

Môi trường làm việc hiện tại:

- macOS Apple Silicon.
- Terminal-first development workflow.
- ReactJS.
- TypeScript.
- Enterprise applications.
- Large codebases.
- Legacy systems.
- Multiple repositories.
- Git-based development.
- Custom AI agent configurations.
- Custom rules, skills, hooks và plugins.
- MCP servers.
- Automated verification workflows.

Hãy kiểm tra môi trường thực tế nếu có quyền truy cập local.
Không được giả định toàn bộ thông tin trên vẫn chính xác
hoặc tất cả thành phần đều đang hoạt động.

## 1.2. Primary Workload

Tôi sử dụng coding agent hằng ngày với workload lớn.

### A. Heavy Coding

- Implement feature từ specification.
- Implement UI từ design.
- Complex business logic.
- Multi-file changes.
- API integration.
- Complex forms.
- Data transformation.
- State management.
- Error handling.
- Debugging.
- Automated testing.
- Performance optimization.

### B. Large-scale Refactoring

Đây là một trong những nhu cầu quan trọng nhất.

- Refactor component lớn.
- Refactor module có nhiều dependency.
- Refactor architecture.
- Extract business logic.
- Tách responsibility.
- Clean up legacy code.
- Rename và migrate symbols.
- Cross-file modifications.
- Cross-module dependency analysis.
- Loại bỏ duplicate logic.
- Bảo toàn hành vi hiện tại khi refactor.
- Phân tích regression risk.
- Xác định toàn bộ affected callers.
- Incremental refactoring có kiểm chứng.

### C. Legacy Migration

- Đọc source code hệ thống cũ.
- Phân tích nghiệp vụ.
- Đối chiếu hệ thống cũ và mới.
- Kiểm tra validation FE và BE.
- Kiểm tra screen state.
- Kiểm tra permission.
- Kiểm tra API contract.
- Kiểm tra business rules.
- Phát hiện missing behavior.
- Đảm bảo coverage khi migration.

### D. Deep Research

Tôi không chỉ sử dụng agent để coding mà còn để research sâu.

- Research công nghệ mới.
- Research framework và library.
- Phân tích GitHub repositories.
- Đọc source code của open-source projects.
- So sánh implementation thực tế.
- Research architecture và design patterns.
- Research developer tools.
- Research coding agent ecosystem.
- Tổng hợp thông tin từ nhiều nguồn.
- Phân tích technical trade-offs.
- Kiểm chứng thông tin từ tài liệu chính thức.
- Đưa ra quyết định kiến trúc dựa trên evidence.

### E. Long-running Sessions

- Coding session kéo dài nhiều giờ.
- Task có hàng trăm tool calls.
- Context lớn.
- Nhiều file liên quan.
- Nhiều task độc lập chạy song song.
- Resume công việc sau khi đóng terminal.
- Chuyển session mà không mất kiến thức quan trọng.
- Duy trì architectural decisions xuyên session.

### F. Code Quality

- Code review.
- Architecture audit.
- Bug investigation.
- Root cause analysis.
- Impact analysis.
- Regression prevention.
- Verification trước khi báo hoàn thành.
- Kiểm soát thay đổi ngoài phạm vi yêu cầu.

---

# 2. PRIORITIES

Sắp xếp ưu tiên theo thứ tự:

1. Coding correctness.
2. Large-scale refactoring capability.
3. Deep research quality.
4. Context management.
5. Reliability trong workload lớn.
6. Prompt Editor và Terminal UI experience.
7. Token efficiency.
8. Execution speed.
9. Extensibility.
10. Maintainability.

Không được hy sinh correctness để giảm token hoặc tăng tốc độ.

Không được hy sinh trải nghiệm nhập liệu chỉ để có nhiều tính năng.

Không được xây dựng hệ thống phức tạp nếu một giải pháp đơn giản
hơn có thể đáp ứng cùng yêu cầu.

---

# 3. CORE OBJECTIVES

Thiết kế một Pi-based coding environment có khả năng đáp ứng
hoặc vượt OMP trong workload thực tế của tôi.

Phải đánh giá khách quan các hướng sau:

## Option A — Optimize OMP

Giữ nguyên OMP và tối ưu:

- Configuration.
- Skills.
- Rules.
- Hooks.
- Plugins.
- Context overhead.
- Performance.
- Workflow.

## Option B — Full Migration

Chuyển hoàn toàn sang Pi Coding Agent + extensions.

## Option C — Hybrid

Sử dụng đồng thời OMP và Pi cho các workload khác nhau.

## Option D — Pi + Custom Extension Layer

Sử dụng Pi làm core runtime, kết hợp các extension có sẵn
và một số custom extension được thiết kế riêng theo workflow của tôi.

Đưa ra recommendation cuối cùng dựa trên:

- Capability.
- Implementation complexity.
- Real-world performance.
- Reliability.
- Maintenance cost.
- Migration risk.
- Long-term sustainability.

Không cố ép kết luận migration nếu bằng chứng không ủng hộ.

---

# 4. RESEARCH PRINCIPLES

## 4.1. Research Depth

Thực hiện deep research thực sự, không chỉ tìm kiếm và tổng hợp README.

Ưu tiên theo thứ tự:

1. Official documentation.
2. Official source code.
3. GitHub repository.
4. Release notes và changelog.
5. GitHub issues.
6. Pull requests.
7. Discussions.
8. Maintainer comments.
9. Real-world configurations.
10. Community experience.

Đối với các capability quan trọng, phải kiểm tra implementation
trong source code khi có thể.

## 4.2. Evidence Requirements

Mọi claim kỹ thuật quan trọng cần có:

- Direct source URL.
- Repository.
- File path hoặc symbol khi phù hợp.
- Version hoặc commit.
- Thời điểm kiểm tra.
- Evidence supporting the conclusion.

Phân loại kết luận:

- VERIFIED: Đã kiểm chứng từ nguồn hoặc thực thi.
- INFERENCE: Suy luận từ bằng chứng hiện có.
- RECOMMENDATION: Đề xuất thiết kế.
- UNVERIFIED: Chưa kiểm chứng.
- UNKNOWN: Chưa có đủ thông tin.

Không được:

- Bịa extension.
- Bịa API.
- Bịa tính năng.
- Bịa benchmark.
- Bịa thông tin compatibility.
- Bịa số liệu token hoặc performance.
- Dùng GitHub stars làm tiêu chí chất lượng duy nhất.
- Nhầm feature availability với production readiness.

Kiểm tra cả những issue và limitation có thể làm thay đổi
recommendation.

## 4.3. Research Strategy

Có thể chia nghiên cứu thành các nhánh độc lập:

- OMP architecture.
- Pi core architecture.
- Pi extension ecosystem.
- Code intelligence.
- Multi-agent orchestration.
- Context management.
- Deep research.
- Terminal UI.
- Memory.
- Performance.
- Migration risks.

Có thể sử dụng parallel research agents nếu môi trường hỗ trợ
và các nhánh thực sự độc lập.

Mỗi nhánh cần có phạm vi rõ ràng, tránh đọc trùng source code
và lặp lại kết quả.

Agent chính chịu trách nhiệm:

- Kiểm tra nguồn.
- Tổng hợp kết quả.
- Loại bỏ duplicate findings.
- Giải quyết contradiction.
- Đưa ra architecture recommendation nhất quán.

---

# 5. PHASE 1 — AUDIT CURRENT OMP ENVIRONMENT

Trước khi đề xuất giải pháp mới, hãy hiểu đầy đủ hệ thống hiện tại.

## 5.1. Runtime & Agent Core

Audit:

- Agent loop.
- Tool execution.
- Tool scheduling.
- Parallel tool calls.
- Streaming.
- Error recovery.
- Model selection.
- Provider management.
- Reasoning effort.
- System prompt.
- Instruction hierarchy.
- Session lifecycle.
- Session resume.
- Session branching.
- Context compaction.
- Session handoff.

## 5.2. Coding Tools

Audit:

- File reading.
- File writing.
- File editing.
- Partial edits.
- Multi-file editing.
- Search.
- Glob.
- Ripgrep.
- AST search.
- AST editing.
- LSP.
- Symbol references.
- Code navigation.
- Dependency analysis.
- Codebase indexing.
- Knowledge graph.
- Git integration.
- Diff management.
- Background processes.
- Persistent shell.
- Process management.

Đánh giá tool nào thực sự mang lại giá trị và tool nào đang
tạo overhead không cần thiết.

## 5.3. Agent Orchestration

Audit:

- Subagents.
- Parallel agents.
- Specialized agents.
- Task delegation.
- Context isolation.
- Background jobs.
- Agent communication.
- Task tracking.
- Planning.
- Agent result aggregation.
- Concurrent file modifications.
- Worktree isolation.
- Conflict prevention.

## 5.4. Research Capabilities

Audit:

- Web search.
- Web fetching.
- Documentation lookup.
- Context7.
- Browser automation.
- GitHub research.
- PDF reading.
- Document extraction.
- Source citation.
- Research synthesis.

## 5.5. Custom Ecosystem

Đặc biệt kiểm tra những thành phần sau nếu tồn tại:

- dev-kit.
- fe-kit.
- evidence-guard.
- session-handoff.
- convergence-gate.
- Codebase Memory MCP.
- Mnemopi.
- Context7.
- Custom React skills.
- Architecture skills.
- Legacy parity checking.
- UI design skills.
- Code review agents.
- Verification hooks.
- Custom commands.
- AGENTS.md.
- Global instructions.
- Project-level instructions.
- Custom plugins và extensions.

Với mỗi thành phần, xác định:

- Nó giải quyết vấn đề gì?
- Nó hoạt động như thế nào?
- Nó được trigger khi nào?
- Nó có phụ thuộc OMP-specific API không?
- Nó có thể reuse trực tiếp trên Pi không?
- Có cần adapter không?
- Có cần viết lại không?
- Có thể loại bỏ không?
- Có chức năng chồng chéo không?
- Nó đóng góp bao nhiêu context overhead nếu đo được?

## 5.6. Current UX & TUI

Audit:

- Prompt editor.
- Status line.
- Model indicator.
- Reasoning effort indicator.
- Rate limit information.
- Token usage.
- Context usage.
- Session cost.
- Git information.
- Active extension status.
- Keyboard shortcuts.
- Command autocomplete.
- File autocomplete.
- Image attachment.
- Theme.
- Diff visualization.
- Tool execution visualization.
- Notifications.

Đọc [ảnh giao diện OMP](./OMP-Prompt-Editor.png) để đối chiếu khi audit.
Đường dẫn ảnh tính từ thư mục chứa file Markdown này.

## 5.7. Audit Deliverable

Tạo bảng:

| Capability | Current implementation | Usage |
| Criticality | Dependency | Overhead | Migration risk |

Phân loại:

- Must Keep.
- Should Keep.
- Nice to Have.
- Replace.
- Simplify.
- Remove.
- Unverified.

Không loại bỏ capability chỉ vì nó chưa được sử dụng
trong một session cụ thể.

---

# 6. PHASE 2 — PI CORE ARCHITECTURE RESEARCH

Nghiên cứu Pi Coding Agent từ tài liệu và source code chính thức.

Trước tiên phải xác minh đúng project, repository và version.
Không nhầm Tiện ích có cùng tên.

## 6.1. Core Runtime

Phân tích:

- Agent architecture.
- Agent loop.
- Message lifecycle.
- Tool lifecycle.
- Streaming architecture.
- Context management.
- Model integration.
- Provider abstraction.
- Session persistence.
- Error handling.
- Runtime configuration.

## 6.2. Extension Architecture

Nghiên cứu:

- Extension discovery.
- Extension loading.
- Extension lifecycle.
- Event system.
- Event interception.
- Tool registration.
- Tool replacement.
- Tool execution interception.
- Custom commands.
- Custom shortcuts.
- Custom UI.
- Custom editor.
- Custom footer.
- Status widgets.
- Prompt modification.
- Context injection.
- Message transformation.
- Session storage.
- Extension communication.
- Extension configuration.
- Error isolation.
- Hot reload.
- Package management.

Không giả định các API trên tồn tại.
Phải xác minh từng capability.

## 6.3. SDK & Integration

Đánh giá:

- SDK.
- Programmatic usage.
- RPC hoặc headless usage nếu có.
- External process integration.
- MCP integration.
- Custom provider support.
- Agent embedding.
- External orchestration.

## 6.4. Compatibility & Limitations

Xác định:

1. Pi hỗ trợ native những gì?
2. Những gì cần extension?
3. Những gì cần custom development?
4. Những gì không thể làm nếu không sửa core?
5. Những capability có API chưa ổn định?
6. Những limitation có thể ảnh hưởng workload lớn?
7. Những phần nào OMP đã mở rộng đáng kể so với Pi?
8. Có thể port implementation từ OMP về Pi không?
9. Có vấn đề license hoặc dependency nào khi port không?

Ưu tiên kiến trúc không fork Pi core.

---

# 7. PHASE 3 — DEEP RESEARCH PI EXTENSION ECOSYSTEM

Thực hiện nghiên cứu rộng và sâu toàn bộ hệ sinh thái Pi.

Không giới hạn trong official extension list.

Tìm kiếm trong:

- Official repositories.
- Official package ecosystem.
- GitHub.
- npm registry.
- Community repositories.
- Curated extension collections.
- Developer dotfiles.
- Real-world Pi configurations.
- Active discussions.
- Open-source implementations.

Tìm cả extension độc lập và extension suite.

Đánh giá trade-off giữa sử dụng một suite lớn và nhiều extension nhỏ.

## 7.1. Coding & Editing

Research:

- Advanced file editing.
- Reliable patch application.
- Large file reading.
- Edit validation.
- Structural code editing.
- AST-aware editing.
- Multi-file editing.
- Code navigation.
- File reference autocomplete.
- Code diff visualization.
- Safe file operations.
- Efficient tool output handling.

## 7.2. Code Intelligence

Research:

- Language Server Protocol.
- TypeScript language services.
- Go-to-definition.
- Find references.
- Symbol search.
- Rename symbol.
- Diagnostics.
- Code actions.
- Call hierarchy.
- Dependency graph.
- Repository mapping.
- Semantic search.
- Knowledge graph.
- Codebase Memory.
- Impact analysis.

Đánh giá đặc biệt hiệu quả trên React và TypeScript codebase lớn.

## 7.3. Context Management

Research:

- Smart context selection.
- Context pruning.
- Context compression.
- Compaction.
- Tool output truncation.
- Large output handling.
- Prompt caching.
- Dynamic tool loading.
- Lazy skill loading.
- Repository mapping.
- Context budget management.
- Session handoff.
- Cross-session knowledge transfer.

## 7.4. Multi-Agent

Research:

- Parallel subagents.
- Specialized agents.
- Background workers.
- Agent teams.
- Isolated context.
- Shared artifacts.
- Worktree isolation.
- Task orchestration.
- Planner / Executor / Reviewer.
- Agent communication.
- Agent status visualization.
- Result aggregation.
- Cancellation.
- Recovery.
- Per-agent model selection.
- Per-agent token budget.

## 7.5. Deep Research

Research:

- Web search.
- Multi-engine search.
- Web page extraction.
- Documentation search.
- Source code research.
- GitHub integration.
- Browser automation.
- PDF extraction.
- Multi-source investigation.
- Citation management.
- Research notes.
- Research synthesis.
- Contradiction detection.
- Parallel research.
- Context7 integration.

## 7.6. Memory & Knowledge

Research:

- Persistent memory.
- Project-specific memory.
- Global memory.
- Semantic memory.
- Knowledge graph.
- Architectural decision memory.
- Session history search.
- Cross-session retrieval.
- Memory scoring.
- Memory deduplication.
- Memory expiration.
- Memory invalidation.
- Automatic learning.
- Selective memory injection.

## 7.7. Quality & Verification

Research:

- Automated verification.
- Test execution.
- Type checking.
- Linting.
- Code review.
- Independent reviewer agents.
- Regression detection.
- Evidence-based completion.
- Permission control.
- Destructive operation protection.
- Git safety.
- Commit management.
- Pre-commit checks.
- Verification receipts.
- Change tracking.

## 7.8. Developer Productivity

Research:

- Task planning.
- Todo management.
- Session management.
- Session search.
- Session branching.
- Handoff.
- Background processes.
- Terminal integration.
- Shell integration.
- Notifications.
- Clipboard.
- Image handling.
- File attachments.
- External editor.
- Custom commands.
- Keyboard shortcuts.

## 7.9. Terminal UI

Research:

- Custom prompt editor.
- Custom footer.
- Custom status line.
- TUI widgets.
- Rate limit monitor.
- Token usage monitor.
- Context monitor.
- Provider usage monitor.
- Git dashboard.
- Agent activity dashboard.
- Theme engine.
- Responsive terminal layout.
- Tool execution rendering.
- Diff rendering.

## 7.10. Extension Evaluation Criteria

Với từng extension tiềm năng, đánh giá:

| Criteria | Evaluation |
|---|---|
| Name | Tên chính xác |
| Repository | URL trực tiếp |
| Installation | Cách cài chính thức |
| Version | Phiên bản kiểm tra |
| Capability | Chức năng thực tế |
| Implementation | Cơ chế hoạt động |
| Compatibility | Version Pi tương thích |
| Maintenance | Hoạt động bảo trì |
| Dependencies | Runtime và external services |
| Performance | Overhead nếu có bằng chứng |
| Context cost | Context injection và tool definitions |
| Reliability | Error handling, known issues |
| Security | Permission và supply-chain risk |
| License | Điều kiện sử dụng |
| Overlap | Chức năng chồng chéo |
| Alternatives | Lựa chọn khác |
| Verdict | Adopt / Trial / Build / Avoid |

Mỗi nhóm chỉ shortlist các lựa chọn tốt nhất.

Nếu không tìm thấy extension đủ tốt, phải nói rõ.

Không đề xuất cài extension chỉ vì nó thú vị hoặc phổ biến.

---

# 8. PHASE 4 — CAPABILITY GAP ANALYSIS

Tạo ma trận so sánh trực tiếp:

| Capability | OMP | Pi Native | Pi Extension |
| Custom Build | Gap | Risk | Recommendation |

Phân loại:

- Better than OMP.
- Full parity.
- Partial parity.
- Requires configuration.
- Requires custom extension.
- Requires core modification.
- Unsupported.
- Unverified.

Phân biệt:

- Feature parity.
- Workflow parity.
- Performance parity.
- Reliability parity.
- UX parity.

Một extension có feature tương tự không đồng nghĩa với việc
nó có thể thay thế workflow thực tế.

Đặc biệt đánh giá những workflow:

- Refactor hàng chục file.
- Rename symbol có nhiều callers.
- Research nhiều repository.
- Coding session dài nhiều giờ.
- Context gần đầy.
- Parallel agents.
- Verification trước commit.
- Resume sau khi session gián đoạn.
- Nhập prompt dài.
- Làm việc trong terminal split pane.

Phân loại migration blockers:

- P0: Không thể chuyển hoàn toàn nếu chưa giải quyết.
- P1: Ảnh hưởng lớn đến năng suất.
- P2: Có thể chấp nhận tạm thời.
- P3: Nice to have.

---

# 9. PHASE 5 — TARGET ARCHITECTURE

Thiết kế ba cấu hình kiến trúc.

## 9.1. Option A — Minimal

Mục tiêu:

- Ít extension nhất.
- Startup nhanh.
- Context overhead thấp.
- Dễ bảo trì.
- Đáp ứng coding cơ bản.
- Không thừa abstraction.

## 9.2. Option B — Professional Daily Driver

Đây là cấu hình ưu tiên nghiên cứu.

Mục tiêu:

- Heavy coding.
- Large-scale refactoring.
- Code intelligence.
- High-quality prompt editor.
- Research khi cần.
- Multi-agent khi có lợi.
- Reliable verification.
- Context efficiency.
- Low maintenance overhead.

## 9.3. Option C — Power User

Mục tiêu:

- Advanced multi-agent orchestration.
- Deep research.
- Persistent memory.
- Knowledge graph.
- Automated verification.
- Advanced context engineering.
- Custom tools.
- Custom UI.
- Advanced session management.
- Workflow automation.

## 9.4. Architecture Deliverable

Với mỗi option, cung cấp:

- Architecture diagram.
- Component list.
- Extension list.
- Component ownership.
- Dependency graph.
- Data flow.
- Event flow.
- Installation complexity.
- Configuration complexity.
- Context overhead.
- Runtime overhead.
- Maintenance overhead.
- Extension compatibility.
- Known conflicts.
- Upgrade risk.
- Failure modes.
- Rollback strategy.
- Advantages.
- Disadvantages.
- Recommended use cases.

Chọn một kiến trúc khuyến nghị cuối cùng.

## 9.5. Architecture Principles

Áp dụng các nguyên tắc:

- Native first.
- Existing extension second.
- Custom extension last.
- Composition over modification.
- One capability, one primary owner.
- Single source of truth.
- No duplicate tool registration.
- No duplicate context injection.
- No unnecessary abstraction.
- Lazy loading khi khả thi.
- Event-driven thay vì polling không cần thiết.
- Optional capability phải có thể disable độc lập.
- Failure isolation.
- Graceful degradation.
- Không fork core nếu không thực sự cần thiết.
- Không tạo vendor lock-in không cần thiết.
- Không hy sinh khả năng nâng cấp Pi.

Ưu tiên mô hình:

Lean Core + Essential Extensions + On-demand Power Tools.

---

# 10. PHASE 6 — PREMIUM TERMINAL UI & PROMPT EDITOR [P0]

Đây là yêu cầu bắt buộc và là một migration gate độc lập.

Tôi rất coi trọng giao diện nhập prompt và khả năng quan sát
trạng thái coding agent trong terminal.

Sử dụng ảnh OMP dưới đây làm mẫu giao diện chính:

![Prompt Editor và thanh trạng thái của OMP](./OMP-Prompt-Editor.png)

Phải phân tích trực tiếp screenshot trước khi thiết kế.

Mục tiêu là xây dựng Prompt Editor và Status Dashboard cho Pi
có chất lượng tương đương hoặc tốt hơn giao diện OMP hiện tại.

Không chấp nhận giao diện sơ sài chỉ vì chức năng coding hoạt động.

## 10.1. Visual Direction

Phong cách mong muốn:

- Premium developer terminal.
- Minimalist.
- Dark theme.
- Modern.
- Compact.
- Information-dense.
- Clean typography.
- High readability.
- Monospace alignment.
- Rounded Unicode borders.
- Subtle separators.
- Semantic colors.
- Consistent spacing.
- Không quá nhiều emoji.
- Không lạm dụng icon.
- Không trang trí dư thừa.
- Không tạo cảm giác dashboard cồng kềnh.

Input editor phải luôn là trọng tâm.

Thông tin hệ thống phải dễ quan sát nhưng không gây mất tập trung.

Ưu tiên giữ chiều cao nhỏ khi idle để dành không gian cho
conversation, code và tool output.

## 10.2. Visual Reference Analysis

Phân tích từng thành phần trong screenshot:

- Border.
- Top horizontal separator.
- Input cursor.
- Prompt indicator.
- Provider / subscription plan.
- Rate limit windows.
- Reset timers.
- Session cost.
- Context utilization.
- Context capacity.
- Input tokens.
- Output tokens.
- Session duration.
- Current time.
- Reasoning effort.
- Model name.
- Active rules.
- Extension status.
- Typography.
- Color palette.
- Spacing.
- Alignment.

Làm rõ ý nghĩa của từng indicator từ implementation OMP
thay vì chỉ suy đoán từ hình ảnh.

## 10.3. Target Layout

Thiết kế theo bốn vùng:

### A. Top Status Line

Hiển thị trên hoặc tích hợp vào đường viền phía trên editor.

Bao gồm:

- Provider.
- Subscription plan.
- Rate limit 5 giờ.
- Rate limit 7 ngày.
- Used percentage hoặc remaining percentage.
- Reset countdown cho từng quota window.
- Session cost.
- Context usage percentage.
- Context window capacity.
- Input tokens.
- Output tokens.
- Cached tokens khi có.
- Session duration.
- Current time.

Ví dụ minh họa:

──── plus · 5h 1% (4h56m) · 7d 38% (5d16h) │ $0.19 │ ctx:7.7%/272K │ in:22K │ out:50 │ 1m │ 20:51 ────

Không hardcode các giá trị trên.

Ưu tiên giữ trên một dòng khi terminal đủ rộng.

### B. Prompt Editor

Yêu cầu:

- Multiline input.
- Auto-resize theo nội dung.
- Word wrapping chính xác.
- Cursor rõ ràng.
- Prompt history.
- History search.
- Command autocomplete.
- File autocomplete với @file.
- Slash commands.
- Keyboard-first navigation.
- Clipboard paste.
- Large paste collapsing.
- Expand collapsed content.
- Image attachment indicator.
- File attachment indicator.
- Drag-and-drop nếu khả thi.
- External editor.
- Undo/redo.
- Word navigation.
- Multiline editing.
- Prompt draft preservation.
- Unicode support.
- CJK support.
- Vietnamese typing.
- IME compatibility.

Không làm mất nội dung đang nhập khi:

- Status cập nhật.
- Model thay đổi.
- Agent streaming.
- Tool đang chạy.
- Terminal resize.
- Background job hoàn thành.
- Extension refresh.
- Provider usage cập nhật.

### C. Model & Workspace Line

Hiển thị:

- Current model.
- Reasoning effort.
- Current operational profile.
- Provider khi cần.
- Git branch.
- Git worktree khi cần.
- Modified file count.
- Added lines.
- Deleted lines.
- Current working directory.
- Project name.

Ví dụ:

[med] GPT-6.3 Astra │ refactor │ main +128 −42 │ 6 files │ ~/projects/app

### D. Agent & Extension Status Line

Hiển thị trạng thái thực tế:

- Idle.
- Ready.
- Thinking.
- Executing.
- Streaming.
- Waiting.
- Error.
- Active rules.
- Active skills.
- Active extensions.
- Verification gate state.
- LSP connection.
- MCP server health.
- Memory status.
- Active subagents.
- Background jobs.
- Pending approvals.
- Task progress.

Ví dụ:

● fe-kit: rules │ ✓ evidence │ ● LSP │ MCP:4 │ agents:3 │ Ready

Không hiển thị toàn bộ extension đã cài đặt một cách thường trực.

Chỉ hiển thị thông tin có giá trị tại thời điểm hiện tại.

## 10.4. Example Target Mockup

Ví dụ bố cục mong muốn, sử dụng dữ liệu minh họa:

╭────────────────────────────────────────────────────────────────────────────────────────────────────────────╮
│ ─── plus · 5h 1% (4h56m) · 7d 38% (5d16h) │ $0.19 │ ctx:7.7%/272K │ in:22K │ out:50 │ 1m │ 20:51 ─── │
│ ❯ ▏                                                                                                        │
│                                                                                                            │
│ [med] GPT-6.3 Astra │ code │ main +128 −42 │ 6 files                                      ~/projects/app │
│ ● fe-kit: rules │ ✓ evidence │ ● LSP │ MCP:4 │ memory:on                                        ● Ready │
╰────────────────────────────────────────────────────────────────────────────────────────────────────────────╯

Ảnh OMP ở đầu mục 10 có mức ưu tiên cao hơn mockup văn bản
nếu có khác biệt về tỷ lệ và phong cách.

Hãy đề xuất improvement nếu thực sự giúp UX tốt hơn.

## 10.5. Dynamic Context-Aware UI

UI phải thay đổi phù hợp với workflow.

### Coding Mode

Ưu tiên:

- Model.
- Context.
- Git status.
- Token usage.
- Verification state.

### Refactor Mode

Bổ sung:

- Affected files.
- Modified files.
- Diff statistics.
- Refactor progress.
- Diagnostics.
- Test status.

### Research Mode

Bổ sung:

- Research agents.
- Sources collected.
- Research progress.
- Web requests.
- Token usage.
- Citation verification.

### Multi-Agent Mode

Bổ sung:

- Active agents.
- Completed agents.
- Failed agents.
- Running tasks.
- Background jobs.
- Aggregated usage khi có dữ liệu chính xác.

### Verification Mode

Bổ sung:

- Typecheck status.
- Lint status.
- Test status.
- Verification result.
- Failed checks.

Không hiển thị các metric không liên quan đến workflow hiện tại.

## 10.6. Information Hierarchy

P0 — Always Visible:

- Prompt input.
- Model.
- Reasoning effort.
- Context usage.
- Agent state.

P1 — Visible When Available:

- Rate limits.
- Reset countdown.
- Token usage.
- Session cost.
- Git branch.
- Current workflow.
- Verification state.

P2 — Contextual:

- Subagents.
- MCP health.
- LSP diagnostics.
- Git diff statistics.
- Active skills.
- Background jobs.
- Task progress.

P3 — On Demand:

- Detailed token breakdown.
- Provider diagnostics.
- Extension diagnostics.
- Full memory statistics.
- Historical costs.
- Detailed agent activity.

## 10.7. Color System

Đề xuất semantic color palette:

- Indigo / Purple: Model và reasoning effort.
- Cyan / Blue: Active tools và running state.
- Green: Success, healthy, ready.
- Yellow / Amber: Cost và warning.
- Red: Errors, failed verification, critical limits.
- Gray: Secondary metadata.
- White: Primary input text.

Đề xuất threshold cho context và quota sau khi chuẩn hóa
đúng ý nghĩa từng metric:

- < 60% used: Normal.
- 60–79% used: Attention.
- 80–89% used: Warning.
- >= 90% used: Critical.

Không chỉ sử dụng màu để truyền đạt trạng thái.

Hỗ trợ:

- True Color.
- 256 colors.
- Limited color terminal.
- Nerd Fonts.
- Unicode fallback.
- ASCII fallback khi cần.

## 10.8. Responsive Layout

Thiết kế mockup cho:

- 80 columns.
- 100 columns.
- 120 columns.
- 160 columns.
- 200+ columns.
- Split-pane terminal.
- Terminal có chiều cao hạn chế.

Yêu cầu:

- Không overflow.
- Không cắt mất prompt.
- Không sai vị trí cursor.
- Không wrap status line ngoài ý muốn.
- Tự động ẩn metric ưu tiên thấp.
- Khôi phục metric khi không gian đủ.
- Không mất nội dung khi resize.
- Tính đúng display width của Unicode.
- Không để footer chiếm quá nhiều chiều cao.

## 10.9. Provider Telemetry & Data Accuracy

Research nguồn dữ liệu chính xác cho từng metric.

Phân biệt:

- Provider-reported usage.
- Locally measured usage.
- Estimated cost.
- API billing.
- Subscription quota.
- Session statistics.
- Current turn statistics.
- Aggregated subagent statistics.
- Cached token usage.

Đặc biệt nghiên cứu khả năng hiển thị:

- Subscription plan.
- Rate limit windows.
- Remaining quota.
- Reset countdown.
- Provider-specific usage.

Không giả định mọi provider đều hỗ trợ cùng loại thông tin.

Không hiển thị estimated cost như chi phí đã thanh toán thực tế.

Không hiển thị dữ liệu giả để lấp đầy UI.

Không hiển thị 0 khi dữ liệu không xác định.

Metric không có nguồn đáng tin cậy phải được ẩn hoặc hiển thị N/A.

Không đọc secrets, scrape credentials hoặc sử dụng phương thức
không được cấp phép để lấy telemetry.

Tạo bảng:

| Metric | Data source | Accuracy | Refresh policy |
| Provider support | Fallback | Implementation |

## 10.10. UI Performance

Prompt editor không được làm giảm tốc độ coding.

Yêu cầu:

- Không block input khi cập nhật status.
- Không gọi LLM để render UI.
- Không inject telemetry vào model context nếu không cần.
- Không chạy Git command trên mỗi keystroke.
- Không polling provider liên tục.
- Ưu tiên event-driven updates.
- Cache và debounce các phép tính tốn chi phí.
- Không flicker khi streaming.
- Không cursor jumping.
- Không scroll jumping.
- Không gây memory leak.
- Không để extension lỗi làm hỏng editor.

Đề xuất performance budget có thể đo được cho:

- Input latency.
- Startup overhead.
- Idle CPU usage.
- Memory overhead.
- Rendering latency.
- External API requests.

## 10.11. UI Implementation Strategy

So sánh:

### Option A — Existing Extensions

Sử dụng hoàn toàn extension có sẵn.

### Option B — Unified Custom UI Layer

Kết hợp extension có sẵn với một custom UI layer mỏng.

### Option C — Dedicated Custom UI Extension

Tự phát triển extension quản lý Prompt Editor,
Status Dashboard và Agent Activity.

Đánh giá:

- Visual fidelity.
- Feature completeness.
- Data accuracy.
- Input responsiveness.
- Compatibility.
- Maintenance cost.
- Extension conflicts.
- Upgrade resilience.

Ưu tiên một UI owner duy nhất.

Tránh nhiều extension cùng ghi đè footer hoặc editor.

## 10.12. UI Deliverables

Bắt buộc cung cấp:

1. Screenshot analysis.
2. UI capability mapping OMP → Pi.
3. Verified UI extension shortlist.
4. Metric data source matrix.
5. Terminal ASCII/Unicode mockup.
6. Visual mockup SVG hoặc HTML.
7. Responsive layout.
8. Coding mode mockup.
9. Refactor mode mockup.
10. Research mode mockup.
11. Multi-agent mode mockup.
12. UI architecture.
13. Event và data flow.
14. Performance budget.
15. Implementation recommendation.
16. UI acceptance criteria.

---

# 11. PHASE 7 — CODING & REFACTORING WORKFLOWS

Thiết kế các operational profile phù hợp với workload của tôi.

Tên command bên dưới là đề xuất UX, không giả định Pi đã hỗ trợ.

## 11.1. /code — Daily Coding

Tối ưu cho coding hằng ngày.

- Đọc context cần thiết.
- Search existing implementation.
- Reuse trước khi viết mới.
- Phân tích ownership.
- Implement trực tiếp.
- Scoped verification.
- Minimal overhead.
- Không delegation không cần thiết.
- Không tạo documentation dư thừa.

## 11.2. /refactor — Large-scale Refactoring

Thiết kế workflow chuyên biệt:

1. Understand existing behavior.
2. Identify behavioral invariants.
3. Discover architecture.
4. Map dependencies.
5. Identify all affected symbols.
6. Find callers và consumers.
7. Assess blast radius.
8. Define target architecture.
9. Compare refactoring alternatives.
10. Establish verification baseline.
11. Plan incremental changes.
12. Implement coherent change sets.
13. Migrate affected callers.
14. Remove obsolete implementations.
15. Verify behavioral preservation.
16. Check regression.
17. Confirm rollback path.

Phải phân biệt:

- Local cleanup.
- Function-level refactor.
- Component-level refactor.
- Module-level refactor.
- Cross-module refactor.
- Architectural refactor.

Không áp dụng cùng một workflow nặng cho mọi loại refactor.

Không tự động over-engineer.

## 11.3. /debug — Root Cause Analysis

- Understand symptoms.
- Collect evidence.
- Reproduce khi cần.
- Trace execution path.
- Identify upstream producer.
- Form hypotheses.
- Validate hypotheses.
- Identify root cause.
- Apply smallest correct fix.
- Verify affected consumers.
- Check regression.

Không thêm symptom guard thay cho việc sửa root cause.

## 11.4. /review — Independent Code Review

- Correctness.
- Requirement coverage.
- Architecture.
- Data integrity.
- Error handling.
- Race conditions.
- Security.
- Performance.
- Maintainability.
- Regression risk.
- Test adequacy.

Phân biệt:

- Blocking findings.
- Non-blocking findings.
- Refactoring suggestions.
- Unverified concerns.

Ưu tiên independent reviewer context khi review thay đổi lớn.

## 11.5. /legacy — Legacy Parity

- Inventory legacy files.
- Inventory modern implementation.
- Extract business rules.
- Map validation.
- Compare screen state.
- Compare permissions.
- Compare API behavior.
- Compare error messages.
- Compare edge cases.
- Track source coverage.
- Identify missing behavior.
- Verify real-world data khi được phép.

Không kết luận parity hoàn toàn nếu chỉ đọc code
hoặc chỉ test với mock data.

## 11.6. /plan — Architecture Planning

- Understand requirements.
- Explore existing architecture.
- Identify constraints.
- Compare alternatives.
- Define interfaces.
- Map dependencies.
- Assess risks.
- Design implementation sequence.
- Define acceptance criteria.
- Define rollback strategy.

Không tự chuyển từ planning sang implementation
nếu chưa được yêu cầu.

## 11.7. /fast — Lightweight Tasks

Dành cho:

- Wording changes.
- Simple questions.
- Small configuration changes.
- Single-file changes.
- Simple bug fixes.
- Small code explanations.

Giảm thiểu:

- Unnecessary planning.
- Excessive tool calls.
- Broad repository scans.
- Multi-agent overhead.
- Unnecessary documentation.

Không bỏ qua verification cần thiết.

## 11.8. Profile Deliverables

Với mỗi profile, chỉ rõ:

- Trigger.
- Intended use.
- Model selection.
- Reasoning effort.
- Context strategy.
- Active tools.
- Active extensions.
- Loaded skills.
- Delegation policy.
- Verification strategy.
- Completion criteria.
- Expected overhead.
- Failure recovery.

---

# 12. PHASE 8 — DEEP RESEARCH ENVIRONMENT

Thiết kế /research như một workflow chuyên biệt,
không chỉ là một web search tool.

## 12.1. Research Pipeline

1. Clarify research objective.
2. Break down research questions.
3. Identify authoritative sources.
4. Collect primary sources.
5. Inspect implementation.
6. Investigate alternatives.
7. Compare conflicting evidence.
8. Verify important claims.
9. Synthesize findings.
10. Produce actionable recommendations.
11. Preserve reusable knowledge khi phù hợp.

## 12.2. Research Sources

Hỗ trợ nghiên cứu từ:

- Official documentation.
- GitHub repositories.
- Source code.
- GitHub issues.
- Pull requests.
- Release notes.
- Technical blogs.
- Research papers.
- PDFs.
- Public benchmarks.
- Browser-rendered websites.
- Community discussions.

## 12.3. Research Quality

Phải có:

- Direct citations.
- Source freshness.
- Source credibility assessment.
- Claim verification.
- Alternative viewpoints.
- Contradiction resolution.
- Known limitations.
- Uncertainty reporting.

Không dùng nội dung marketing thay cho technical evidence.

## 12.4. Research Modes

Thiết kế:

### Quick Research

- Một câu hỏi cụ thể.
- Ít nguồn nhưng đủ tin cậy.
- Trả lời nhanh.

### Standard Research

- So sánh nhiều lựa chọn.
- Kiểm tra tài liệu.
- Kiểm tra source code khi cần.
- Đưa ra recommendation.

### Deep Research

- Nhiều nhánh nghiên cứu.
- Multi-agent investigation khi phù hợp.
- Source code inspection.
- Multiple repositories.
- Comparative analysis.
- Evidence matrix.
- Architecture recommendation.

## 12.5. Research Output

Đề xuất format chuẩn:

- Executive summary.
- Key findings.
- Evidence.
- Comparison matrix.
- Detailed analysis.
- Trade-offs.
- Recommendation.
- Open questions.
- References.

---

# 13. PHASE 9 — MULTI-AGENT ARCHITECTURE

Nghiên cứu cách xây dựng hệ thống multi-agent hiệu quả,
không tạo thêm overhead một cách máy móc.

## 13.1. Proposed Agent Roles

Đánh giá nhu cầu thực tế đối với:

- Main agent.
- Planner.
- Codebase explorer.
- Architect.
- Implementer.
- Refactoring specialist.
- Researcher.
- Reviewer.
- Verification agent.
- Documentation agent.

Không tạo agent riêng nếu một role không đủ giá trị.

## 13.2. Delegation Policy

Xác định khi nào nên:

- Làm trực tiếp.
- Chỉ sử dụng parallel tool calls.
- Delegate một phần công việc.
- Spawn nhiều subagents.
- Dùng isolated worktree.
- Dùng independent reviewer.

Delegation chỉ có giá trị khi:

- Task đủ lớn.
- Các phần việc độc lập.
- Có thể phân chia ownership.
- Chi phí coordination thấp hơn lợi ích.
- Context isolation thực sự cần thiết.

Không sử dụng multi-agent cho mọi task.

## 13.3. Safety & Coordination

Thiết kế:

- File ownership.
- Shared contracts.
- Context isolation.
- Agent cancellation.
- Concurrent editing protection.
- Conflict resolution.
- Shared artifact handling.
- Result aggregation.
- Failure recovery.
- Token budget.
- Maximum concurrency.
- Model selection per role.
- Final verification ownership.

Agent chính phải chịu trách nhiệm cho kết quả cuối cùng.

---

# 14. PHASE 10 — PROMPT & CONTEXT ENGINEERING

Audit và thiết kế lại toàn bộ instruction architecture.

## 14.1. Current Prompt Audit

Tìm:

- Duplicate instructions.
- Conflicting rules.
- Excessive instructions.
- Redundant safety instructions.
- Overlapping plugins.
- Unnecessary tool calls.
- Unnecessary planning.
- Excessive verification.
- Context pollution.
- Repeated documentation.
- Rules gây over-engineering.
- Rules làm giảm khả năng tự chủ của agent.

Không xóa rule chỉ vì nó dài.
Phải hiểu mục đích và rủi ro trước khi đề xuất thay đổi.

## 14.2. Target Instruction Architecture

Thiết kế các tầng:

1. Core agent behavior.
2. Global engineering principles.
3. User preferences.
4. Project instructions.
5. Directory-specific rules.
6. Workflow profiles.
7. On-demand skills.
8. Runtime context.
9. Retrieved memory.
10. Verification policies.

Xác định:

- Thứ tự ưu tiên.
- Trigger condition.
- Ownership.
- Lifecycle.
- Context footprint.
- Conflict resolution.

## 14.3. Always-on vs On-demand

Mục tiêu:

Always-on:

- Essential coding behavior.
- Safety.
- Core engineering principles.
- User preferences.
- Critical project constraints.

On-demand:

- React conventions.
- Architecture audit.
- UI design.
- Legacy parity.
- Deep research.
- Refactoring playbooks.
- Testing workflows.
- Specialized documentation.
- Detailed review checklists.

Không load toàn bộ skill body vào mỗi session nếu không cần.

## 14.4. Context Efficiency

Research và đề xuất:

- Dynamic context injection.
- Lazy skill loading.
- Dynamic tool activation.
- Prompt caching.
- Context pruning.
- Summarization.
- Intelligent file selection.
- Compact tool results.
- Large output handling.
- Artifact references.
- Context compaction.
- Session handoff.
- Memory retrieval.

Phân tích context theo:

- System prompt tokens.
- Tool definition tokens.
- Rules tokens.
- Skills tokens.
- Memory tokens.
- Conversation tokens.
- Tool output tokens.
- Subagent tokens.

Đo thực tế nếu có thể.

Không đưa ra tỷ lệ tiết kiệm khi chưa benchmark.

## 14.5. Prompt Deliverables

Cung cấp bản thiết kế:

- Optimized global system instructions.
- Project instruction template.
- Coding profile prompt.
- Refactor profile prompt.
- Research profile prompt.
- Review profile prompt.
- Debug profile prompt.
- Context loading strategy.
- Instruction precedence matrix.
- Rules migration matrix.

Các template phải ngắn gọn, rõ ràng,
không lặp lại cùng một nguyên tắc ở nhiều tầng.

---

# 15. PHASE 11 — MEMORY & SESSION MANAGEMENT

Thiết kế hệ thống memory phục vụ công việc dài hạn.

## 15.1. Memory Categories

Phân biệt:

- User preferences.
- Project knowledge.
- Architecture decisions.
- Engineering conventions.
- Recurring mistakes.
- Verified solutions.
- Temporary task state.
- Session history.
- Research findings.

Không đưa toàn bộ conversation vào long-term memory.

## 15.2. Memory Lifecycle

Thiết kế:

- Capture.
- Classification.
- Deduplication.
- Retrieval.
- Relevance scoring.
- Validation.
- Invalidation.
- Expiration.
- Forgetting.
- Project isolation.

Không để memory cũ ghi đè thông tin mới từ source code.

Không lưu secrets hoặc credentials.

## 15.3. Session Handoff

Thiết kế handoff giúp chuyển session mà không mất:

- User objective.
- Current progress.
- Important decisions.
- Modified files.
- Remaining work.
- Constraints.
- Known risks.
- Failed approaches.
- Verification results.
- Next actionable step.

So sánh:

- Native session resume.
- Compaction.
- Structured handoff.
- External memory.
- Persistent project artifacts.

Giảm nhu cầu tạo PLAN.md và HANDOFF.md không cần thiết
cho những task nhỏ.

Không để handoff artifact làm thay đổi verification state
một cách không mong muốn.

---

# 16. PHASE 12 — MODEL & COST STRATEGY

Nghiên cứu chiến lược lựa chọn model phù hợp theo workload thực tế.

Không mặc định model đắt nhất luôn tốt nhất.

Phân loại:

- Fast lightweight model.
- General coding model.
- Strong reasoning model.
- Deep research model.
- Long-context model.
- Reviewer model.

Với từng loại task, đề xuất:

- Model phù hợp.
- Reasoning effort.
- Context requirement.
- Expected latency.
- Token budget.
- Escalation condition.
- Fallback model.

Đặc biệt đánh giá:

- Simple edits.
- Complex coding.
- Large refactoring.
- Architecture design.
- Deep debugging.
- Code review.
- Research.
- Subagent exploration.

Nghiên cứu:

- Provider switching.
- Model switching.
- Prompt caching.
- Rate limits.
- Subscription constraints.
- API billing.
- Cost monitoring.
- Context limits.
- Provider reliability.

Không giả định khả năng truy cập model hoặc quota
nếu chưa xác minh tài khoản và provider.

---

# 17. PHASE 13 — QUALITY GATES & VERIFICATION

Thiết kế verification system phù hợp với workload coding thực tế.

## 17.1. Verification Levels

### Level 0 — Investigation

- Read-only.
- Không chạy checks không cần thiết.
- Trả lời bằng evidence từ code hoặc tài liệu.

### Level 1 — Small Changes

- Scoped static checks.
- Changed-file lint.
- Relevant type checks.

### Level 2 — Behavior Changes

- Relevant tests.
- Caller tests.
- Edge cases.
- Error paths.
- Runtime verification khi cần.

### Level 3 — Large Refactor

- Behavioral baseline.
- Dependency analysis.
- Affected module checks.
- Type checking.
- Regression tests.
- Dead reference detection.
- Integration verification.

### Level 4 — Critical Changes

- Independent review khi phù hợp.
- Integration tests.
- Real-world scenarios khi được phép.
- Safety checks.
- Explicit acceptance criteria.

## 17.2. Verification Principles

- Evidence trước khi kết luận thành công.
- Không chạy full suite nếu scoped checks đã đủ.
- Không lặp lại cùng verification không có lý do.
- Verify đúng trạng thái sau lần chỉnh sửa cuối cùng.
- Phân biệt mock data và real data.
- Không tuyên bố không có bug khi chưa đủ bằng chứng.
- Không tuyên bố legacy parity khi chưa kiểm chứng.
- Không commit hoặc push khi chưa được cấp quyền.
- Không thay đổi file ngoài scope chỉ để vượt checks.

## 17.3. Existing Plugin Migration

Đặc biệt phân tích cách migrate:

- dev-kit.
- fe-kit.
- evidence-guard.
- convergence-gate.
- session-handoff.

Đánh giá:

- Có thể reuse trực tiếp không?
- Có cần adapter không?
- Có cần rewrite không?
- Những rule nào có thể hợp nhất?
- Những hook nào đang chồng chéo?
- Có thể giảm context mà vẫn giữ safety gate không?
- Có thể tránh duplicate verification không?

Thiết kế ownership rõ ràng giữa:

- Engineering rules.
- Workflow orchestration.
- Evidence collection.
- Verification enforcement.
- Session persistence.
- Git permissions.

---

# 18. PHASE 14 — BUILD VS BUY

Đối với mỗi capability chưa có giải pháp phù hợp,
so sánh các lựa chọn:

1. Native Pi.
2. Existing extension.
3. Existing extension configuration.
4. Extend existing extension.
5. Adapter.
6. Port từ OMP.
7. Custom Pi extension.
8. External MCP server.
9. External CLI service.
10. Không cần triển khai.

Nếu đề xuất custom extension, phải cung cấp:

- Problem statement.
- Existing alternatives.
- Gap analysis.
- Lý do cần custom development.
- Scope.
- Non-goals.
- Pi API cần sử dụng.
- Interface design.
- Event lifecycle.
- State ownership.
- Dependencies.
- Configuration.
- Error handling.
- Failure isolation.
- Performance considerations.
- Testing strategy.
- Upgrade strategy.
- Maintenance risk.
- Effort estimate kèm assumptions.

Đặc biệt xem xét các custom extension tiềm năng:

- Unified Prompt UI.
- Provider Usage Dashboard.
- Context Manager.
- Workflow Router.
- Verification Gate.
- Session Handoff.
- Agent Orchestrator.
- Research Toolkit.

Đây chỉ là các candidate.

Không mặc định phải phát triển tất cả.

Không xây dựng một framework phức tạp bên trên Pi
chỉ để tái tạo một agent monolithic khác.

---

# 19. PHASE 15 — CONFIGURATION & FOLDER STRUCTURE

Đề xuất cấu trúc thư mục phù hợp với Pi version đã xác minh.

Phân tách rõ:

- Global configuration.
- Project configuration.
- Extensions.
- Skills.
- Rules.
- Commands.
- Prompts.
- Workflow profiles.
- Themes.
- Agent definitions.
- MCP configuration.
- Memory.
- Session artifacts.
- Verification configuration.
- Logs.
- Benchmarks.

Cung cấp:

- Proposed directory tree.
- File ownership.
- Naming conventions.
- Loading lifecycle.
- Configuration precedence.
- Version management.
- Backup strategy.
- Migration strategy.
- Installation order.
- Dependency locking.
- Update strategy.
- Rollback procedure.

Không bịa path hoặc configuration schema.

Phân biệt rõ:

- Native supported structure.
- Extension-specific structure.
- Proposed custom structure.

---

# 20. PHASE 16 — PERFORMANCE & BENCHMARK

Thiết kế benchmark công bằng giữa OMP và Pi.

## 20.1. Benchmark Conditions

Giữ cố định khi có thể:

- Model.
- Model version.
- Reasoning effort.
- Repository.
- Git commit.
- Hardware.
- Task description.
- Acceptance criteria.
- Permission policy.
- Cache conditions.
- Network conditions.
- Provider.
- Starting context.

Đo riêng:

- Cold start.
- Warm start.
- Short sessions.
- Long sessions.
- Single-agent.
- Multi-agent.

Nếu không thể giữ điều kiện giống nhau, ghi rõ confounding factors.

## 20.2. Benchmark Scenarios

### Coding

1. Small bug fix.
2. Complex business logic bug.
3. Multi-file feature implementation.
4. Complex React form.
5. API integration.
6. UI implementation từ screenshot.

### Refactoring

7. Large symbol rename.
8. Cross-module refactoring.
9. Component decomposition.
10. Dependency migration.
11. Architecture restructuring.
12. Dead code removal.
13. Behavior-preserving refactor.

### Research

14. Library comparison.
15. GitHub source code analysis.
16. Multi-repository research.
17. Architecture recommendation.
18. Deep research có citation.

### Agent Runtime

19. Long-running coding session.
20. Context gần đầy.
21. Context compaction.
22. Resume session.
23. Session handoff.
24. Parallel agents.
25. Background process.
26. Recovery sau tool failure.

### UI

27. Large multiline paste.
28. Vietnamese IME typing.
29. Terminal resize.
30. Split-pane usage.
31. Streaming output.
32. Provider usage refresh.
33. UI extension failure.

## 20.3. Metrics

Đo:

- Task success rate.
- First-pass correctness.
- Requirement coverage.
- Regression rate.
- Human intervention count.
- Unnecessary file changes.
- Input tokens.
- Output tokens.
- Cached tokens.
- Total context overhead.
- Tool call count.
- Duplicate tool calls.
- Wall-clock time.
- Time to first useful action.
- Total cost.
- Context retention.
- Research citation accuracy.
- Startup latency.
- Input latency.
- CPU usage.
- Memory usage.
- Agent recovery rate.

## 20.4. Scoring Model

Đề xuất trọng số:

| Category | Weight |
|---|---:|
| Coding correctness | 22% |
| Large-scale refactoring | 20% |
| Deep research | 15% |
| Context management | 10% |
| Reliability | 10% |
| Terminal UI & DX | 8% |
| Token & cost efficiency | 6% |
| Performance | 4% |
| Extensibility | 3% |
| Maintainability | 2% |
| Total | 100% |

Có thể điều chỉnh nếu có lý do rõ ràng.

Không dùng tổng điểm để che giấu lỗi nghiêm trọng.

## 20.5. Hard Gates

Không recommendation full migration nếu có các vấn đề:

- Mất dữ liệu.
- Sai hành vi nghiệp vụ nghiêm trọng.
- Không thể refactor an toàn.
- Không thể xác minh affected callers.
- Không bảo toàn nội dung prompt.
- Không ổn định trong session dài.
- Không có verification đáng tin cậy.
- Không có rollback path.
- UI không đáp ứng yêu cầu P0.
- Extension conflict nghiêm trọng.
- Bảo mật không đáp ứng yêu cầu.

Phân biệt rõ:

- Benchmark design.
- Acceptance thresholds.
- Estimated performance.
- Measured results.

Không điền measured results nếu chưa thực thi benchmark.

---

# 21. PHASE 17 — SECURITY & MAINTENANCE

Đánh giá rủi ro:

- Extension supply chain.
- Untrusted repositories.
- Dependency vulnerabilities.
- Filesystem permissions.
- Shell execution.
- Secret exposure.
- Prompt injection từ web content.
- MCP permissions.
- External service access.
- Research data leakage.
- Memory privacy.
- Cross-project data leakage.
- Automatic updates.
- Breaking API changes.

Thiết kế:

- Least privilege.
- Dependency pinning.
- Trusted extension policy.
- Extension review checklist.
- Configuration backups.
- Upgrade checklist.
- Compatibility testing.
- Safe fallback mode.
- Recovery procedure.
- Extension disable mechanism.
- Version rollback.

Không đọc giá trị secrets trong quá trình audit.

Không gửi source code private đến external service
nếu chưa được cấp phép.

---

# 22. PHASE 18 — MIGRATION ROADMAP

Thiết kế lộ trình migration incremental, reversible và measurable.

## Stage 0 — Audit & Baseline

- Inventory OMP.
- Audit configuration.
- Audit rules.
- Audit plugins.
- Record current capabilities.
- Establish benchmark plan.
- Identify blockers.

## Stage 1 — Pi Sandbox

- Thiết kế isolated environment.
- Không ảnh hưởng OMP hiện tại.
- Xác minh compatibility.
- Xác minh provider availability.
- Xác minh basic agent workflow.

## Stage 2 — Essential Coding Stack

- File tools.
- Search.
- Editing.
- Shell.
- Git.
- Basic verification.
- Essential rules.

## Stage 3 — Premium Prompt UI

- Prompt editor.
- Status line.
- Provider telemetry.
- Token monitor.
- Context monitor.
- Model indicator.
- Git status.
- Extension status.
- Theme.
- Keyboard shortcuts.

Phải đáp ứng yêu cầu UI P0 trước khi chuyển Pi
thành daily driver chính thức.

## Stage 4 — Code Intelligence & Refactoring

- LSP.
- AST.
- Symbol navigation.
- Codebase graph.
- Dependency analysis.
- Refactoring workflow.
- Regression verification.

## Stage 5 — Research & Multi-Agent

- Web research.
- Documentation lookup.
- GitHub research.
- Browser automation.
- Parallel research.
- Agent orchestration.
- Independent review.

## Stage 6 — Rules, Skills & Verification

- Global rules.
- Project rules.
- Custom skills.
- Workflow profiles.
- Existing plugins.
- Verification gates.
- Permission policies.

## Stage 7 — Memory & Context Optimization

- Context management.
- Lazy loading.
- Memory retrieval.
- Compaction.
- Session handoff.
- Prompt optimization.

## Stage 8 — Real-world Parallel Trial

- Sử dụng song song OMP và Pi.
- So sánh workload thực tế.
- Theo dõi productivity.
- Ghi nhận regression.
- Kiểm tra usability.
- Đo overhead.

## Stage 9 — Benchmark & Gap Resolution

- Execute approved benchmark.
- Compare results.
- Identify remaining gaps.
- Resolve blockers.
- Validate migration gates.

## Stage 10 — Cutover Decision

Lựa chọn:

- Full migration.
- Hybrid environment.
- Continue OMP.
- Delay migration.

## Stage 11 — Maintenance

- Update policy.
- Periodic benchmark.
- Extension review.
- Configuration cleanup.
- Cost monitoring.
- Performance monitoring.
- Compatibility testing.

## Roadmap Deliverables

Mỗi stage phải có:

- Objective.
- Dependencies.
- Tasks.
- Checklist.
- Deliverables.
- Estimated effort.
- Risks.
- Acceptance criteria.
- Verification method.
- Rollback plan.
- Go / No-Go decision.

Cung cấp timeline theo effort thực tế,
không đưa ra thời gian chính xác giả tạo.

Phân biệt:

- Essential migration.
- Quality improvements.
- Optional enhancements.
- Long-term development.

Không uninstall hoặc thay đổi môi trường OMP hiện tại
trước khi Pi vượt qua các acceptance criteria quan trọng.

---

# 23. FINAL DELIVERABLES

Trả lời bằng tiếng Việt.

Giữ nguyên thuật ngữ kỹ thuật tiếng Anh khi phù hợp.

Báo cáo phải có cấu trúc:

01. Executive Summary.
02. Final Recommendation.
03. Research Methodology.
04. Current OMP Environment Audit.
05. OMP Architecture Analysis.
06. Pi Core Architecture Analysis.
07. Pi Extension Ecosystem Research.
08. Extension Evaluation Matrix.
09. Capability Parity Matrix.
10. Migration Blockers.
11. Recommended Extension Stack.
12. Minimal Architecture.
13. Professional Daily Driver Architecture.
14. Power User Architecture.
15. Recommended Target Architecture.
16. Premium Prompt Editor & TUI Design.
17. Provider Telemetry Strategy.
18. Coding Workflow.
19. Large-scale Refactoring Workflow.
20. Deep Research Workflow.
21. Multi-Agent Architecture.
22. Context Engineering Strategy.
23. Optimized System Prompt Design.
24. Skills & Rules Migration.
25. Memory Architecture.
26. Session Handoff Strategy.
27. Model & Cost Strategy.
28. Verification Architecture.
29. Build vs Buy Analysis.
30. Custom Extension Proposals.
31. Configuration Structure.
32. Performance Benchmark Plan.
33. Security Assessment.
34. Migration Roadmap.
35. Risk Register.
36. Maintenance Strategy.
37. Go / No-Go Criteria.
38. Open Questions.
39. References.

Sử dụng:

- Markdown tables cho so sánh.
- Mermaid cho architecture, dependency và data flow.
- ASCII hoặc Unicode cho terminal layout.
- SVG hoặc HTML cho visual mockup.
- Checklist cho migration.
- Direct links cho references.

Không lặp lại cùng một nội dung ở nhiều section.

Ưu tiên actionable information hơn độ dài báo cáo.

---

# 24. REQUIRED FINAL DECISIONS

Cuối báo cáo phải trả lời trực tiếp các câu hỏi sau:

1. Tôi có nên chuyển từ OMP sang Pi không?
2. Tại sao?
3. Tôi sẽ được gì?
4. Tôi sẽ mất gì?
5. Pi thực sự tốt hơn OMP ở những capability nào?
6. OMP vẫn vượt trội ở những capability nào?
7. Với heavy coding, lựa chọn nào tốt hơn?
8. Với large-scale refactoring, lựa chọn nào tốt hơn?
9. Với deep research, lựa chọn nào tốt hơn?
10. Pi có thể đạt UX tương đương screenshot OMP không?
11. Những metric nào có thể hiển thị chính xác?
12. Extension nào bắt buộc?
13. Extension nào nên có?
14. Extension nào chỉ nên bật on-demand?
15. Extension nào nên tránh?
16. Có extension suite nào đủ tốt để giảm maintenance không?
17. Những custom plugin hiện tại có thể reuse không?
18. Những thành phần nào cần port hoặc rewrite?
19. Những thành phần nào nên loại bỏ?
20. Có cần tự phát triển custom UI extension không?
21. Có cần tự phát triển multi-agent orchestration không?
22. Có cần fork Pi core không?
23. Có thể giảm context overhead ở đâu?
24. Chi phí migration dự kiến là bao nhiêu?
25. Chi phí bảo trì dài hạn là bao nhiêu?
26. Rủi ro lớn nhất là gì?
27. Đâu là kiến trúc khuyến nghị cuối cùng?
28. Nên bắt đầu từ đâu?
29. Điều kiện nào để có thể ngừng sử dụng OMP?
30. Trong trường hợp nào nên tiếp tục giữ OMP thay vì migration?

Nếu chưa có đủ bằng chứng, đưa ra kết luận có điều kiện
và chỉ rõ bước kiểm chứng còn thiếu.

---

# 25. FINAL RECOMMENDED STACK

Bắt buộc kết thúc bằng một bảng recommendation cụ thể:

| Capability | Recommended Solution | Type |
| Priority | Loading Strategy | Reason | Risk |

Phân loại Type:

- Native.
- Existing Extension.
- Extension Suite.
- MCP.
- External CLI.
- Custom Extension.
- Existing Custom Skill.
- Not Required.

Phân loại Priority:

- P0 — Mandatory.
- P1 — Recommended.
- P2 — Optional.
- P3 — Experimental.

Phân loại Loading Strategy:

- Always-on.
- Project-based.
- Session-based.
- On-demand.
- Workflow-based.
- Disabled by default.

Sau đó cung cấp bốn danh sách ngắn:

1. INSTALL FIRST.
2. INSTALL LATER.
3. BUILD ONLY IF NECESSARY.
4. AVOID.

Mỗi lựa chọn phải có lý do cụ thể.

Không chỉ đưa ra danh sách công cụ để tôi tự lựa chọn.
Hãy đưa ra quyết định kiến trúc và giải thích trade-off.

---

# 26. DEFINITION OF SUCCESS

Migration được coi là thành công khi môi trường mới:

- Đáp ứng heavy coding hằng ngày.
- Có khả năng refactor codebase lớn một cách an toàn.
- Có khả năng research sâu, có dẫn chứng.
- Có code intelligence đáng tin cậy.
- Quản lý context hiệu quả.
- Không mất kiến thức quan trọng qua session.
- Có verification phù hợp.
- Không tạo overhead không cần thiết.
- Không làm suy giảm chất lượng code.
- Có Prompt Editor đẹp và đầy đủ thông tin.
- Có trải nghiệm terminal ổn định.
- Không phụ thuộc vào quá nhiều extension chồng chéo.
- Có thể nâng cấp và bảo trì lâu dài.
- Có phương án rollback rõ ràng.

Mục tiêu không phải đạt số lượng tính năng lớn nhất.

Mục tiêu là tối đa hóa:

Correctness × Productivity × Reliability × Developer Experience

đồng thời tối thiểu hóa:

Complexity + Context Waste + Maintenance Cost.

---

# 27. EXECUTION CONSTRAINTS

Đây là nhiệm vụ:

DEEP RESEARCH
+ CURRENT ENVIRONMENT AUDIT
+ ARCHITECTURE DESIGN
+ UX DESIGN
+ MIGRATION PLANNING.

Trong giai đoạn này:

- Được phép nghiên cứu tài liệu công khai.
- Được phép đọc source code.
- Được phép audit môi trường local ở chế độ read-only.
- Được phép phân tích configuration không chứa secrets.
- Được phép tạo mockup và đề xuất configuration dưới dạng tài liệu.

Chưa được phép:

- Cài đặt Pi.
- Cài đặt extension.
- Uninstall OMP.
- Thay đổi cấu hình hiện tại.
- Chỉnh sửa source code.
- Thay đổi global instructions.
- Thay đổi shell configuration.
- Viết custom extension.
- Chạy migration thực tế.
- Thực hiện benchmark có chi phí khi chưa được phê duyệt.
- Commit hoặc push.

Nếu nghiên cứu phát hiện một giả định ban đầu không đúng,
hãy điều chỉnh kế hoạch dựa trên bằng chứng.

Không cần hỏi lại những thông tin có thể tự xác minh
từ source code, tài liệu hoặc môi trường local.

Chỉ hỏi tôi khi có quyết định mang tính cá nhân hoặc trade-off
quan trọng mà bằng chứng kỹ thuật không thể giải quyết.

---

# 28. FINAL INSTRUCTION

Hãy suy nghĩ như một Principal Engineer đang thiết kế
AI Development Environment cho chính mình để sử dụng mỗi ngày
trong nhiều năm tới.

Không biến Pi thành một bản sao phức tạp của OMP.

Không cài hàng chục extension chỉ để đạt feature parity trên giấy.

Không đánh đổi chất lượng coding để lấy sự tối giản cực đoan.

Không đánh đổi performance để lấy những tính năng ít sử dụng.

Không bỏ qua trải nghiệm UI vì cho rằng terminal chỉ cần
hoạt động là đủ.

Hãy tìm điểm cân bằng tốt nhất giữa:

- Powerful coding.
- Reliable refactoring.
- Deep research.
- Beautiful terminal experience.
- Context efficiency.
- Low operational overhead.
- Long-term maintainability.

Tôi muốn một môi trường coding mà mình thực sự thích sử dụng
mỗi ngày, đồng thời đủ mạnh để xử lý các bài toán software
engineering phức tạp.

Bắt đầu bằng việc audit OMP hiện tại và xác minh kiến trúc Pi,
sau đó mới research extensions và đưa ra recommendation.

Đừng bắt đầu bằng việc liệt kê extension.
