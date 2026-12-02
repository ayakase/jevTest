import { JevClient } from '../client.js';

/**
 * USE CASE 5: Lead Scoring & Sales Qualification
 * Tự động đánh giá và chấm điểm khách hàng tiềm năng gửi từ form liên hệ:
 * - Khách hàng có nhu cầu mua cao và gấp không (noul)
 * - Phân khúc quy mô hợp đồng (choice)
 * - Chấm điểm mức độ sẵn sàng triển khai (score)
 */
export async function runLeadQualification(client = new JevClient()) {
  const leadSubmission = `
Form đăng ký tư vấn giải pháp:
Tên: Trần Hoàng Sơn (VP of Engineering tại TechGlobal Corp - quy mô 1,200 nhân sự)
Email công ty: son.tran@techglobal.com
Nội dung quan tâm:
"Chúng tôi đang xây dựng hệ thống multi-agent nội bộ phục vụ 400 lập trình viên. Đang cần giải pháp Guardrails và Decision router tốc độ cao dưới 20ms, ngân sách dự kiến quý 1 khoảng $80,000 - $120,000. Cần demo kỹ thuật và thảo luận hợp đồng Enterprise trong tuần này."
  `.trim();

  const questions = {
    is_high_intent: {
      type: 'noul',
      instructions: 'Lead này có thể hiện nhu cầu mua sắm rõ ràng, ngân sách cụ thể và tính cấp bách cao không?'
    },
    customer_tier: {
      type: 'choice',
      instructions: 'Xếp hạng khách hàng tiềm năng vào phân khúc phù hợp:',
      criteria: {
        enterprise: 'Doanh nghiệp lớn (>500 nhân sự, ngân sách >$50k/năm, yêu cầu SLA riêng)',
        mid_market: 'Doanh nghiệp vừa (50-500 nhân sự, ngân sách $10k-$50k)',
        smb_startup: 'Startup nhỏ hoặc cá nhân tìm hiểu dùng thử',
        irrelevant_spam: 'Spam, tin nhắn rác hoặc xin việc'
      }
    },
    sales_readiness_score: {
      type: 'score',
      instructions: 'Điểm số mức độ sẵn sàng chốt hợp đồng',
      criteria: [
        'Khảo sát tìm hiểu sơ bộ',
        'Có nhu cầu và ngân sách tiềm năng',
        'Rất khẩn cấp, ngân sách lớn, sẵn sàng ký kết ngay'
      ]
    }
  };

  const result = await client.decide({
    state: leadSubmission,
    questions,
    mockDefaults: {
      is_high_intent: {
        type: 'noul',
        noul: 0.97
      },
      customer_tier: {
        type: 'choice',
        choice: 'enterprise',
        probabilities: { enterprise: 0.94, mid_market: 0.05, smb_startup: 0.01, irrelevant_spam: 0.0 }
      },
      sales_readiness_score: {
        type: 'score',
        score: 0.93
      }
    }
  });

  client.printResult('5. B2B Sales Lead Qualification & Scoring', leadSubmission, result);

  // Xử lý tự động hóa CRM (HubSpot / Salesforce)
  const { is_high_intent, customer_tier, sales_readiness_score } = result.answers;
  console.log('⚡ [CRM & Sales Automation Action]:');
  if (is_high_intent.noul > 0.85 && customer_tier.choice === 'enterprise') {
    console.log(`🎯 VIP LEAD DETECTED! (Điểm sẵn sàng: ${(sales_readiness_score.score * 10).toFixed(1)}/10)`);
    console.log(`📞 Hành động: Tự động gán cho Senior Enterprise Account Executive (AE), đồng thời gửi lịch họp Calendly ưu tiên ngay trong vòng 15 phút!`);
  }

  return result;
}

if (process.argv[1]?.endsWith('05-lead-qualification.js')) {
  runLeadQualification();
}
