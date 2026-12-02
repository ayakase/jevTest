import { JevClient } from '../client.js';

/**
 * USE CASE 6: Semantic Routing & Workflow Dispatching
 * Điều hướng luồng xử lý API backend dựa trên ngữ nghĩa tự nhiên:
 * - Chọn chính xác quy trình nghiệp vụ cần kích hoạt (choice)
 * - Xác định xem có cần tương tác với payment gateway bảo mật không (noul)
 * - Đánh giá độ phức tạp của workflow (score)
 */
export async function runSemanticRouting(client = new JevClient()) {
  const userRequest = `
Yêu cầu từ người dùng trong ứng dụng:
"Tôi muốn chuyển từ gói Pro hàng tháng sang gói Pro Annual để tiết kiệm 20% chi phí. Dùng luôn thẻ Visa đuôi 1984 đã lưu trong tài khoản của tôi nhé."
  `.trim();

  const questions = {
    workflow_target: {
      type: 'choice',
      instructions: 'Yêu cầu này nên kích hoạt workflow backend nào?',
      criteria: {
        knowledge_base_search: 'Tìm kiếm tài liệu, giải thích tính năng, FAQ',
        subscription_upgrade: 'Nâng cấp hoặc thay đổi chu kỳ thanh toán gói dịch vụ',
        cancellation_flow: 'Huỷ gói, xoá tài khoản hoặc yêu cầu ngưng dịch vụ',
        human_support: 'Yêu cầu gặp nhân viên tư vấn hoặc khiếu nại phức tạp'
      }
    },
    triggers_payment_charge: {
      type: 'noul',
      instructions: 'Workflow này có kích hoạt giao dịch trừ tiền hoặc thay đổi hoá đơn ngay lập tức không?'
    },
    workflow_complexity: {
      type: 'score',
      instructions: 'Độ phức tạp của quy trình cần thực thi',
      criteria: [
        'Tác vụ 1 bước đơn giản',
        'Tác vụ nhiều bước trung bình',
        'Quy trình phức tạp yêu cầu nhiều quyền và kiểm tra an toàn'
      ]
    }
  };

  const result = await client.decide({
    state: userRequest,
    questions,
    mockDefaults: {
      workflow_target: {
        type: 'choice',
        choice: 'subscription_upgrade',
        probabilities: { subscription_upgrade: 0.96, knowledge_base_search: 0.02, cancellation_flow: 0.01, human_support: 0.01 }
      },
      triggers_payment_charge: {
        type: 'noul',
        noul: 0.92
      },
      workflow_complexity: {
        type: 'score',
        score: 0.45
      }
    }
  });

  client.printResult('6. Semantic Routing & Backend Workflow Dispatching', userRequest, result);

  // Điều hướng gọi backend microservices
  const { workflow_target, triggers_payment_charge } = result.answers;
  console.log('⚡ [Microservice Router Dispatch]:');
  console.log(`➡️ Kích hoạt Service: [POST /api/v1/billing/subscriptions/upgrade]`);
  if (triggers_payment_charge.noul > 0.8) {
    console.log(`💳 Xác nhận gọi Stripe Payment Intent với card đã lưu, tính toán mức trừ tiền pro-rata.`);
  }

  return result;
}

if (process.argv[1]?.endsWith('06-semantic-routing.js')) {
  runSemanticRouting();
}
