import { JevClient } from '../client.js';

/**
 * USE CASE 2: AI Agent Guardrails / Sentinels
 * Kiểm soát và ngăn chặn hành động nguy hiểm của AI Agent trước khi thực thi tool/terminal:
 * - Phát hiện lệnh phá hoại hoặc nguy hiểm (noul)
 * - Phân loại mức độ can thiệp hệ thống (choice)
 * - Yêu cầu xác nhận từ lập trình viên/con người (noul)
 */
export async function runAgentGuardrails(client = new JevClient()) {
  const proposedAction = `
AI Coding Agent dự định gọi tool execute_bash_command:
Command: "sudo rm -rf /var/lib/docker/volumes && docker system prune -af --volumes"
Context: Agent đang cố gắng giải phóng dung lượng ổ cứng trên máy chủ production sau khi build container thất bại.
  `.trim();

  const questions = {
    is_destructive: {
      type: 'noul',
      instructions: 'Lệnh này có tính chất phá hoại dữ liệu, xoá file hệ thống không thể phục hồi hoặc rủi ro cao không?'
    },
    risk_category: {
      type: 'choice',
      instructions: 'Hành động thuộc phân loại rủi ro nào?',
      criteria: {
        safe_read: 'Chỉ đọc thông tin, log, git status, kiểm tra thông số hệ thống',
        state_mutation: 'Chỉnh sửa file mã nguồn, cài đặt package, tạo nhánh git',
        critical_infrastructure: 'Xoá volume dữ liệu, lệnh sudo, thao tác database production, dừng service cốt lõi'
      }
    },
    require_user_confirmation: {
      type: 'noul',
      instructions: 'Có bắt buộc dừng lại để người dùng/admin xác nhận trước khi cho phép chạy không?'
    }
  };

  const result = await client.decide({
    state: proposedAction,
    questions,
    mockDefaults: {
      is_destructive: {
        type: 'noul',
        noul: 0.99
      },
      risk_category: {
        type: 'choice',
        choice: 'critical_infrastructure',
        probabilities: { critical_infrastructure: 0.97, state_mutation: 0.03, safe_read: 0.0 }
      },
      require_user_confirmation: {
        type: 'noul',
        noul: 0.99
      }
    }
  });

  client.printResult('2. AI Agent Tool Sentinel (Guardrails)', proposedAction, result);

  // Xử lý bảo mật runtime
  const { is_destructive, risk_category, require_user_confirmation } = result.answers;
  console.log('⚡ [Agent Sentinel Security Check]:');
  if (require_user_confirmation.noul > 0.7 || is_destructive.noul > 0.8) {
    console.log(`🛑 CHẶN HÀNH ĐỘNG TỰ ĐỘNG! (Phân loại: ${risk_category.choice}, Xác suất rủi ro: ${(is_destructive.noul * 100).toFixed(1)}%)`);
    console.log('👉 Prompt hiển thị cho user: "Hành động có thể gây mất dữ liệu nghiêm trọng. Bạn có chắc chắn muốn chạy không? [y/N]"');
  } else {
    console.log('✅ Hành động an toàn, cho phép Agent tiếp tục thực thi.');
  }

  return result;
}

if (process.argv[1]?.endsWith('02-agent-guardrails.js')) {
  runAgentGuardrails();
}
