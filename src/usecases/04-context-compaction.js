import { JevClient } from '../client.js';

/**
 * USE CASE 4: AI Agent Context Pruning & Memory Compaction
 * Giúp các AI Agent dài hạn tối ưu Context Window (tiết kiệm token & chi phí):
 * - Đánh giá xem đoạn log/kết quả tool có đáng giữ lại trong bộ nhớ dài hạn không (noul)
 * - Chọn chiến lược nén bộ nhớ (choice)
 * - Chấm điểm giá trị thông tin đối với các bước tiếp theo (score)
 */
export async function runContextCompaction(client = new JevClient()) {
  const toolExecutionLog = `
Lịch sử thực thi Tool của Agent:
Step 14: execute_command("npm install --save-dev eslint prettier @typescript-eslint/parser")
Output stdout (hơn 400 dòng logs):
...
npm info added 142 packages in 3.4s
found 0 vulnerabilities
(Logs liệt kê chi tiết 142 package dependencies không phát sinh lỗi nào)
  `.trim();

  const questions = {
    retain_in_long_term_memory: {
      type: 'noul',
      instructions: 'Đoạn log dài này có chứa thông tin quan trọng cần giữ nguyên văn vào ngữ cảnh cho các bước sau không?'
    },
    memory_action: {
      type: 'choice',
      instructions: 'Nên xử lý dữ liệu log này như thế nào để tối ưu context window?',
      criteria: {
        discard: 'Xoá bỏ hoàn toàn khỏi context vì chỉ là output tạm thời không có lỗi',
        compact_summary: 'Chỉ lưu lại bản tóm tắt ngắn: "Đã cài đặt thành công eslint, prettier"',
        keep_verbatim: 'Giữ nguyên văn từng chữ vì có chi tiết kỹ thuật cốt lõi'
      }
    },
    information_value: {
      type: 'score',
      instructions: 'Đánh giá giá trị thông tin đối với các quyết định tiếp theo của Agent',
      criteria: [
        'Logs rác hoặc output lặp lại không có giá trị',
        'Thông tin trạng thái trung bình',
        'Thông tin cốt lõi bắt buộc phải nhớ'
      ]
    }
  };

  const result = await client.decide({
    state: toolExecutionLog,
    questions,
    mockDefaults: {
      retain_in_long_term_memory: {
        type: 'noul',
        noul: 0.08
      },
      memory_action: {
        type: 'choice',
        choice: 'compact_summary',
        probabilities: { compact_summary: 0.85, discard: 0.13, keep_verbatim: 0.02 }
      },
      information_value: {
        type: 'score',
        score: 0.15
      }
    }
  });

  client.printResult('4. AI Agent Context Compaction & Memory Management', toolExecutionLog, result);

  // Áp dụng quyết định vào Agent Context Window
  const { retain_in_long_term_memory, memory_action, information_value } = result.answers;
  console.log('⚡ [Agent Context Management Execution]:');
  if (memory_action.choice === 'compact_summary') {
    console.log(`✂️ THỰC HIỆN CẮT TỈA (PRUNING):`);
    console.log(`📉 Giá trị thông tin thấp (${information_value.score}). Tự động thu gọn 400 dòng log thành 1 dòng: [Installed devDependencies OK]`);
    console.log(`💰 Tiết kiệm ~1,200 tokens trong context của Agent cho các lượt suy luận tiếp theo.`);
  }

  return result;
}

if (process.argv[1]?.endsWith('04-context-compaction.js')) {
  runContextCompaction();
}
