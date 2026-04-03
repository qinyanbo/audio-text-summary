/**
 * Cloudflare Worker - AI Summary API
 * 
 * POST /api/summary
 * Body: { text: string }
 * Response: { summary: string }
 */

interface Env {
  AI: Ai;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  // Only allow POST
  if (context.request.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await context.request.json();
    const { text } = body;

    if (!text || typeof text !== 'string') {
      return new Response(
        JSON.stringify({ error: 'text is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check if AI binding is configured
    if (!context.env.AI) {
      return new Response(
        JSON.stringify({ error: 'AI service not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Build the prompt for summarization
    const prompt = `你是一个专业的会议记录助手。请根据以下转写文本，生成一段简洁、有条理的摘要，突出关键信息和主要结论。

转写文本：
${text}

要求：
1. 摘要长度控制在 100-200 字
2. 使用简洁的语言
3. 突出关键决策、行动项和重要讨论点
4. 如果是会议记录，请标注参会人讨论的核心话题
5. 如果内容较少或无关，直接返回"内容不足以生成有意义的摘要"

格式：
【摘要】
<你的摘要内容>`;

    // Call Workers AI with Llama 3.1
    const aiResponse = await context.env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
      messages: [
        {
          role: 'system',
          content: '你是一个专业的会议记录助手，擅长生成简洁、准确的摘要。'
        },
        {
          role: 'user', 
          content: prompt
        }
      ],
      max_tokens: 512,
      temperature: 0.3,
    });

    // Extract summary from response
    const summaryText = aiResponse.response?.trim() || '';
    
    // Clean up the summary - remove the 【摘要】 tag if present
    const cleanSummary = summaryText.replace(/^【摘要】\s*/, '').trim();

    return new Response(
      JSON.stringify({ 
        summary: cleanSummary || summaryText || '摘要生成失败，请稍后重试'
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Summary API error:', error);
    
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
