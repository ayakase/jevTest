# TypeSafe AI - Jev (System One) Demo Suite

Dự án JavaScript (Node.js ES Modules, Zero-dependency) minh hoạ **tất cả các use-case thực tế** của mô hình **Jev (TypeSafe AI)**, hỗ trợ linh hoạt cả **OpenRouter Decisions API** và **TypeSafe AI Direct Endpoint**.

---

## 💡 Jev trên OpenRouter hoạt động thế nào?

Trên OpenRouter, Jev là dòng mô hình ra quyết định (**Decisions API / System One**) chứ không dùng endpoint sinh text chat thông thường:
* **Endpoint OpenRouter**: `POST https://openrouter.ai/api/alpha/decisions`
* **Model ID**: `typesafe/jev-1.14`, `typesafe/jev-latest` hoặc `typesafe/jev-router`
* **Cơ chế**: Nhận vào `state` và danh sách `questions` (`choice`, `score`, `noul`), trả về trực tiếp kết quả phân loại và xác suất hiệu chuẩn (calibrated probabilities).

---

## 📂 Cấu trúc dự án

```text
jevTest/
├── .env                  # Chứa cấu hình Provider (OpenRouter hoặc TypeSafe) & API Key
├── .env.example          # Mẫu cấu hình môi trường
├── package.json          # Cấu hình scripts thực thi
├── README.md             # Hướng dẫn chi tiết
└── src/
    ├── client.js         # JevClient hỗ trợ OpenRouter Decisions API & TypeSafe AI
    ├── run-all.js        # Script chạy toàn bộ 6 use-case
    └── usecases/
        ├── 01-support-triage.js      # Use case 1: Phân luồng ticket & hỗ trợ khách hàng
        ├── 02-agent-guardrails.js     # Use case 2: Sentinel bảo vệ hành động nguy hiểm của AI Agent
        ├── 03-content-moderation.js   # Use case 3: Kiểm duyệt PII & rò rỉ API Secret Key
        ├── 04-context-compaction.js   # Use case 4: Tối ưu bộ nhớ & cắt tỉa Context Window của Agent
        ├── 05-lead-qualification.js   # Use case 5: Chấm điểm & phân loại khách hàng tiềm năng (B2B)
        └── 06-semantic-routing.js     # Use case 6: Điều hướng vi dịch vụ (Microservices) theo ngữ nghĩa
```

---

## 🔑 Cấu hình .env (OpenRouter vs TypeSafe AI)

Mở file [.env](file:///home/lunaprism/Documents/personal/jevTest/.env):

### Sử dụng OpenRouter (Mặc định được bật):
```env
PROVIDER=openrouter
OPENROUTER_API_KEY=sk-or-v1-your-actual-openrouter-key
OPENROUTER_API_URL=https://openrouter.ai/api/alpha/decisions
OPENROUTER_MODEL=typesafe/jev-1.14
```

### Sử dụng TypeSafe AI Trực tiếp:
```env
PROVIDER=typesafe
TYPESAFE_API_KEY=your-actual-typesafe-key
TYPESAFE_API_URL=https://api.typesafe.ai/v1/systemone
TYPESAFE_MODEL=jev-latest
```

> **Chế độ Mock:** Khi key bắt đầu bằng `mock-` hoặc để trống, Client tự động kích hoạt Mock Simulator phản hồi đầy đủ cấu trúc câu trả lời của Jev mà không cần gọi mạng!

---

## 🚀 Cách chạy dự án

Dự án không cần `npm install`, chạy trực tiếp bằng Node.js:

```bash
# Chạy toàn bộ 6 use case:
npm start

# Hoặc chạy từng use case riêng biệt:
npm run usecase:1   # Support Triage & Ticket Escalation
npm run usecase:2   # AI Agent Tool Sentinel (Guardrails)
npm run usecase:3   # Content Moderation & Secret Leaks
npm run usecase:4   # AI Agent Context Compaction
npm run usecase:5   # Lead Qualification & Scoring
npm run usecase:6   # Semantic Workflow Routing
```
