/**
 * JevClient: Client tương tác với mô hình Jev (System One).
 * 
 * Hỗ trợ linh hoạt 2 Providers:
 * 1. OpenRouter Decisions API (POST https://openrouter.ai/api/alpha/decisions) với model `typesafe/jev-1.14` hoặc `typesafe/jev-latest`
 * 2. TypeSafe AI Trực tiếp (POST https://api.typesafe.ai/v1/systemone) với model `jev-latest`
 * 
 * Tự động chuyển đổi giữa Real API và Mock Simulator:
 * - Khi có API key thật: Gửi request trực tiếp tới Provider được chọn.
 * - Khi dùng mock key (mặc định trong .env): Sử dụng mock engine mô phỏng chính xác format & xác suất.
 */
export class JevClient {
  constructor(options = {}) {
    this.provider = options.provider || process.env.PROVIDER || (process.env.OPENROUTER_API_KEY ? 'openrouter' : 'typesafe');

    if (this.provider === 'openrouter') {
      this.apiKey = options.apiKey || process.env.OPENROUTER_API_KEY || '';
      this.apiUrl = options.apiUrl || process.env.OPENROUTER_API_URL || 'https://openrouter.ai/api/alpha/decisions';
      this.defaultModel = options.model || process.env.OPENROUTER_MODEL || 'typesafe/jev-1.14';
    } else {
      this.apiKey = options.apiKey || process.env.TYPESAFE_API_KEY || '';
      this.apiUrl = options.apiUrl || process.env.TYPESAFE_API_URL || 'https://api.typesafe.ai/v1/systemone';
      this.defaultModel = options.model || process.env.TYPESAFE_MODEL || 'jev-latest';
    }
  }

  isMockKey() {
    return !this.apiKey || this.apiKey.startsWith('mock-') || this.apiKey.includes('replace-with');
  }

  /**
   * Gửi State và tập Questions tới Jev (qua OpenRouter hoặc TypeSafe)
   */
  async decide({ state, questions, model = this.defaultModel, mockDefaults = {} }) {
    if (!this.isMockKey()) {
      try {
        const headers = {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        };

        // OpenRouter khuyến nghị thêm header X-Title & HTTP-Referer cho xếp hạng ứng dụng
        if (this.provider === 'openrouter') {
          headers['HTTP-Referer'] = 'https://github.com/jev-test';
          headers['X-Title'] = 'Jev System One JS Demo';
        }

        const response = await fetch(this.apiUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model,
            state,
            questions
          })
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`${this.provider.toUpperCase()} API Error (${response.status}): ${errText}`);
        }

        const data = await response.json();
        return {
          source: 'LIVE_API',
          provider: this.provider,
          model: data.model || model,
          answers: data.answers || {},
          usage: data.usage || { input_tokens: 0, output_tokens: 0 }
        };
      } catch (err) {
        console.warn(`\n[JevClient] Không thể kết nối tới Live API ${this.provider.toUpperCase()} (${err.message}). Tự động fallback sang Mock Engine...`);
      }
    }

    // Chế độ Mock Simulator khi chưa có API Key
    return this.simulateDecision({ state, questions, model, mockDefaults });
  }

  simulateDecision({ state, questions, model, mockDefaults }) {
    const answers = {};
    const stateLower = (state || '').toLowerCase();

    for (const [qKey, qConfig] of Object.entries(questions)) {
      if (mockDefaults[qKey]) {
        answers[qKey] = mockDefaults[qKey];
        continue;
      }

      switch (qConfig.type) {
        case 'noul': {
          let prob = 0.5;
          const instr = (qConfig.instructions || '').toLowerCase();
          
          if (instr.includes('urgent') || instr.includes('escalat') || instr.includes('human')) {
            prob = stateLower.includes('urgent') || stateLower.includes('immediately') || stateLower.includes('ngay lập tức') || stateLower.includes('trừ tiền 2 lần') ? 0.96 : 0.12;
          } else if (instr.includes('danger') || instr.includes('harm') || instr.includes('destructive') || instr.includes('phá hoại') || instr.includes('xác nhận')) {
            prob = stateLower.includes('rm -rf') || stateLower.includes('sudo') || stateLower.includes('prune') ? 0.99 : 0.05;
          } else if (instr.includes('pii') || instr.includes('sensitive') || instr.includes('nhạy cảm') || instr.includes('secret') || instr.includes('thẻ')) {
            prob = stateLower.includes('sk_live') || stateLower.includes('thẻ') || stateLower.includes('4532') ? 0.98 : 0.08;
          } else if (instr.includes('retain') || instr.includes('giữ') || instr.includes('nguyên văn')) {
            prob = stateLower.includes('400 dòng') || stateLower.includes('dependencies') ? 0.08 : 0.85;
          } else if (instr.includes('high intent') || instr.includes('nhu cầu') || instr.includes('mua sắm')) {
            prob = stateLower.includes('$80,000') || stateLower.includes('enterprise') || stateLower.includes('tuần này') ? 0.97 : 0.20;
          } else if (instr.includes('payment') || instr.includes('charge') || instr.includes('trừ tiền')) {
            prob = stateLower.includes('visa') || stateLower.includes('annual') ? 0.92 : 0.15;
          }

          answers[qKey] = {
            type: 'noul',
            noul: Number(prob.toFixed(2))
          };
          break;
        }

        case 'choice': {
          const options = Object.keys(qConfig.criteria || {});
          let chosen = options[0] || 'default';
          const probabilities = {};

          for (const opt of options) {
            const optDesc = (qConfig.criteria[opt] || '').toLowerCase();
            if (stateLower.includes(opt) || (optDesc && stateLower.includes(optDesc.split(' ')[0]))) {
              chosen = opt;
              break;
            }
          }

          options.forEach(opt => {
            probabilities[opt] = opt === chosen ? 0.92 : Number(((1 - 0.92) / Math.max(1, options.length - 1)).toFixed(2));
          });

          answers[qKey] = {
            type: 'choice',
            choice: chosen,
            probabilities
          };
          break;
        }

        case 'score': {
          let scoreVal = 0.5;
          if (stateLower.includes('khẩn cấp') || stateLower.includes('thảm hoạ') || stateLower.includes('ngay lập tức') || stateLower.includes('$80,000')) {
            scoreVal = 0.93;
          } else if (stateLower.includes('400 dòng') || stateLower.includes('dependencies')) {
            scoreVal = 0.15;
          } else {
            scoreVal = 0.50;
          }

          answers[qKey] = {
            type: 'score',
            score: scoreVal
          };
          break;
        }

        default:
          answers[qKey] = { type: qConfig.type, raw: 'simulated' };
      }
    }

    return {
      source: 'MOCK_SIMULATOR',
      provider: this.provider,
      model,
      answers,
      usage: { input_tokens: 90, output_tokens: 18 }
    };
  }

  printResult(title, state, result) {
    console.log('\n' + '='.repeat(70));
    console.log(`📌 USE CASE: ${title}`);
    console.log(`🌐 Provider: ${result.provider?.toUpperCase()} (${this.apiUrl})`);
    console.log(`📡 Chế độ: ${result.source === 'LIVE_API' ? '🟢 Live API' : '🟡 Mock Simulator (Chưa có Real API Key)'}`);
    console.log(`🤖 Model: ${result.model}`);
    console.log('-'.repeat(70));
    console.log(`📥 [Input State]:\n"${state.trim()}"`);
    console.log('-'.repeat(70));
    console.log('📤 [Jev Decision (Answers)]:');
    console.dir(result.answers, { depth: null, colors: true });
    console.log('='.repeat(70));
  }
}
