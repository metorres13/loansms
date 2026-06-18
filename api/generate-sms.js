// LoanSMS - AI SMS Generation + Reply Analysis
// Vercel Serverless Function using Gemini API

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

function generateSMSPrompt(details) {
  return `你是一位贷款销售短信专家。请根据客户信息生成一条简短、专业的贷款营销短信。

客户信息：
- 姓名：${details.name}
- 电话：${details.phone}
- 贷款类型：${details.loan_type || '未指定'}
- 需求金额：${details.amount ? '¥' + Number(details.amount).toLocaleString() : '未指定'}
- 备注：${details.notes || '无'}

要求：
1. 短信长度不超过 160 字（一条短信）
2. 语气亲切、专业
3. 包含客户姓名
4. 明确说明贷款产品类型
5. 包含清晰的行动号召（回复或来电）
6. 不要像垃圾广告
7. 直接返回短信内容，不要加其他文字`;

}

function analyzeReplyPrompt(reply) {
  return `你是一位贷款销售意向分析专家。请分析以下客户回复，判断其意向程度。

客户回复：${reply}

请从以下角度分析：
1. 客户对该贷款产品是否有兴趣？
2. 意向程度：高 / 中 / 低
3. 下一步建议：继续跟进 / 电话联系 / 放弃

请用一句话给出分析结果。`;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { name, phone, loan_type, amount, notes, analyze_reply, reply } = req.body || {};

  try {
    const prompt = analyze_reply ? analyzeReplyPrompt(reply) : generateSMSPrompt({ name, phone, loan_type, amount, notes });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.8, maxOutputTokens: 500 }
        })
      }
    );

    if (!response.ok) {
      const err = await response.text();
      return res.status(502).json({ error: 'AI 服务暂时不可用' });
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    if (analyze_reply) {
      res.json({ analysis: text });
    } else {
      // Clean up the SMS text - remove quotes if present
      let sms = text.trim();
      if (sms.startsWith('"') && sms.endsWith('"')) sms = sms.slice(1, -1);
      if (sms.startsWith("'") && sms.endsWith("'")) sms = sms.slice(1, -1);
      res.json({ sms });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '生成失败' });
  }
};
