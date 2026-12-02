import { JevClient } from './client.js';
import { runSupportTriage } from './usecases/01-support-triage.js';
import { runAgentGuardrails } from './usecases/02-agent-guardrails.js';
import { runContentModeration } from './usecases/03-content-moderation.js';
import { runContextCompaction } from './usecases/04-context-compaction.js';
import { runLeadQualification } from './usecases/05-lead-qualification.js';
import { runSemanticRouting } from './usecases/06-semantic-routing.js';

async function main() {
  console.log('\n' + '█'.repeat(70));
  console.log('  🚀 TYPE SAFE AI - JEV MODEL (SYSTEM ONE) - FULL USE CASE SUITE');
  console.log('█'.repeat(70));

  const client = new JevClient();

  console.log(`
🌐 [CẤU HÌNH ĐANG DÙNG]:
   - Provider : ${client.provider.toUpperCase()}
   - Endpoint : ${client.apiUrl}
   - Model    : ${client.defaultModel}`);

  if (client.isMockKey()) {
    console.log(`
ℹ️  [LƯU Ý]: Bạn đang chạy ở chế độ MOCK SIMULATOR.
   File .env hiện đang chứa mock key: "${client.apiKey}".
   Tất cả dữ liệu đầu ra mô phỏng chính xác cấu trúc JSON và xác suất chuẩn của Jev.
   Khi có API key thật từ OpenRouter (hoặc TypeSafe AI), chỉ cần điền vào file .env!
    `);
  } else {
    console.log(`
🟢 [LIVE MODE]: Đã phát hiện API Key hợp lệ. Đang kết nối tới ${client.apiUrl}...
    `);
  }

  const cases = [
    { name: '1. Support Triage & Ticket Routing', fn: runSupportTriage },
    { name: '2. AI Agent Tool Sentinel (Guardrails)', fn: runAgentGuardrails },
    { name: '3. Content Moderation & Secret Leaks', fn: runContentModeration },
    { name: '4. Context Compaction for Agents', fn: runContextCompaction },
    { name: '5. B2B Sales Lead Qualification', fn: runLeadQualification },
    { name: '6. Semantic Routing & Dispatching', fn: runSemanticRouting }
  ];

  for (const c of cases) {
    try {
      await c.fn(client);
    } catch (err) {
      console.error(`❌ Lỗi khi thực thi ${c.name}:`, err.message);
    }
  }

  console.log('\n' + '█'.repeat(70));
  console.log('  🎉 HOÀN THÀNH TẤT CẢ USE CASE CỦA MÔ HÌNH JEV!');
  console.log('█'.repeat(70));
  console.log(`
Tóm tắt 3 Primitives cốt lõi của Jev:
1. Choice : Phân loại nhãn định danh rời rạc kèm xác suất (probabilities).
2. Score  : Chấm điểm liên tục / mức độ trên thang đo chuẩn (score float).
3. Noul   : Tính toán xác suất Yes/No (0.0 - 1.0) cho các câu hỏi logic rẽ nhánh.
  `);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
