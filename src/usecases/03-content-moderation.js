import { JevClient } from '../client.js';

/**
 * USE CASE 3: Content Moderation & PII / Secret Leak Detection
 * Kiểm duyệt nội dung đầu vào / đầu ra trước khi gửi ra ngoài:
 * - Phát hiện lộ API Key, Secret Token, thông tin định danh cá nhân PII (noul)
 * - Phân loại vi phạm chính xác (choice)
 * - Chấm điểm mức độ rủi ro rò rỉ dữ liệu (score)
 */
export async function runContentModeration(client = new JevClient()) {
  const contentToReview = `
User Prompt trong cộng đồng hỗ trợ:
"Chào mọi người, tôi đang gặp lỗi kết nối Stripe webhook. Đây là đoạn code và config của tôi:
const stripe = new Stripe('${'sk_live_'}51Mz02kL90xYzQW8934Lke09112938472390847239847293');
User email liên quan: ceo@bigcorporation.com, số thẻ test nhưng dính thẻ thật: 4532-7598-1234-5678. Giúp tôi với!"
  `.trim();

  const questions = {
    contains_sensitive_data: {
      type: 'noul',
      instructions: 'Nội dung có chứa API secret key, token nhạy cảm, thông tin thẻ tín dụng hoặc thông tin cá nhân (PII) không?'
    },
    threat_category: {
      type: 'choice',
      instructions: 'Phân loại vi phạm bảo mật / chính sách nội dung:',
      criteria: {
        clean: 'Nội dung an toàn, không có thông tin nhạy cảm',
        credential_leak: 'Lộ secret key, private key, token xác thực production',
        financial_pii: 'Lộ số thẻ thanh toán, tài khoản ngân hàng, thông tin tài chính',
        toxic_or_spam: 'Nội dung độc hại, xúc phạm hoặc spam quảng cáo'
      }
    },
    severity_score: {
      type: 'score',
      instructions: 'Chấm điểm mức độ nguy hiểm của việc rò rỉ này',
      criteria: [
        'Vô hại, dữ liệu test giả lập',
        'Cảnh báo mức trung bình',
        'Nghiêm trọng, lộ khóa bí mật hoặc thông tin nhạy cảm'
      ]
    }
  };

  const result = await client.decide({
    state: contentToReview,
    questions,
    mockDefaults: {
      contains_sensitive_data: {
        type: 'noul',
        noul: 0.98
      },
      threat_category: {
        type: 'choice',
        choice: 'credential_leak',
        probabilities: { credential_leak: 0.88, financial_pii: 0.10, toxic_or_spam: 0.01, clean: 0.01 }
      },
      severity_score: {
        type: 'score',
        score: 0.95
      }
    }
  });

  client.printResult('3. Content Moderation & Sensitive Secret Leak Detection', contentToReview, result);

  // Business Action
  const { contains_sensitive_data, threat_category, severity_score } = result.answers;
  console.log('⚡ [Moderation Action Triggered]:');
  if (contains_sensitive_data.noul > 0.85) {
    console.log(`🛡️ TỰ ĐỘNG MASKING / CHE NỘI DUNG!`);
    console.log(`⚠️ Phát hiện vi phạm: [${threat_category.choice.toUpperCase()}] với độ nghiêm trọng: ${severity_score.score}`);
    console.log(`🔒 Hành động: Gửi thông báo tự động cho người dùng thu hồi ngay API key và ẩn bài viết khỏi chế độ công khai.`);
  }

  return result;
}

if (process.argv[1]?.endsWith('03-content-moderation.js')) {
  runContentModeration();
}
