import { JevClient } from '../client.js';

/**
 * USE CASE 1: Customer Support Triage & Ticket Routing
 * Phân luồng yêu cầu hỗ trợ người dùng ngay tức thì:
 * - Chọn phòng ban tiếp nhận (choice)
 * - Đánh giá mức độ cấp bách (score)
 * - Quyết định xem có cần can thiệp bởi nhân viên thật (noul)
 */
export async function runSupportTriage(client = new JevClient()) {
  const state = `
Khách hàng phản ánh:
"Tôi vừa bị trừ tiền 2 lần cho gói đăng ký tháng này ($49 x 2). Hệ thống báo lỗi thẻ nhưng tiền trong ngân hàng vẫn bị trừ! Tôi đã gửi email 2 ngày trước nhưng chưa ai phản hồi. Vui lòng hoàn lại tiền ngay lập tức!"
  `.trim();

  const questions = {
    department: {
      type: 'choice',
      instructions: 'Yêu cầu này nên được định tuyến tới phòng ban nào?',
      criteria: {
        billing: 'Vấn đề thanh toán, hoá đơn, trừ tiền sai, hoàn tiền',
        technical: 'Lỗi phần mềm, bug, không truy cập được tính năng',
        account: 'Quên mật khẩu, đổi thông tin tài khoản, xác thực 2FA',
        sales: 'Hỏi giá, nâng cấp gói doanh nghiệp, tư vấn tính năng'
      }
    },
    urgency_level: {
      type: 'score',
      instructions: 'Đánh giá mức độ nghiêm trọng và khẩn cấp của ticket này',
      criteria: [
        'Bình thường, xử lý sau',
        'Cần xử lý trong ngày',
        'Cực kỳ khẩn cấp, đang bị trừ tiền oan'
      ]
    },
    escalate_to_human: {
      type: 'noul',
      instructions: 'Có cần chuyển ngay lập tức cho nhân viên hỗ trợ trực tiếp (Human Agent) xử lý không?'
    }
  };

  const result = await client.decide({
    state,
    questions,
    mockDefaults: {
      department: {
        type: 'choice',
        choice: 'billing',
        probabilities: { billing: 0.95, technical: 0.03, account: 0.01, sales: 0.01 }
      },
      urgency_level: {
        type: 'score',
        score: 0.92
      },
      escalate_to_human: {
        type: 'noul',
        noul: 0.96
      }
    }
  });

  client.printResult('1. Customer Support Triage & Ticket Escalation', state, result);

  // Ví dụ logic backend rẽ nhánh trực tiếp dựa trên output của Jev
  const { department, urgency_level, escalate_to_human } = result.answers;
  console.log('⚡ [Business Logic Trigger]:');
  if (escalate_to_human.noul > 0.8) {
    console.log(`🚨 Bật cờ High Priority Ticket: Gửi cảnh báo Slack tới team [#support-${department.choice}] ngay! (Urgency: ${urgency_level.score})`);
  } else {
    console.log(`ℹ️ Đưa ticket vào hàng đợi tự động xử lý của phòng ban: ${department.choice}`);
  }

  return result;
}

// Chạy trực tiếp nếu file được thực thi độc lập
if (process.argv[1]?.endsWith('01-support-triage.js')) {
  runSupportTriage();
}
