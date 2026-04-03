/**
 * Local mock API for development
 * Simulates the Cloudflare Workers AI Summary endpoint
 */

// Mock summary generator - simulates AI processing
function generateMockSummary(text: string): string {
  // Extract key phrases from transcript
  const sentences = text.split(/[。！？\n]/).filter(s => s.trim().length > 0);
  
  // Simple mock logic - in production this calls Workers AI
  if (text.length < 10) {
    return '内容过短，无法生成有意义的摘要';
  }

  // Take first few sentences as "key points"
  const keyPoints = sentences.slice(0, 3).map(s => s.trim()).filter(Boolean);
  
  if (keyPoints.length === 0) {
    return '内容不足以生成有意义的摘要';
  }
  
  const mockSummary = `【摘要】
本次录音主要讨论了以下内容：
${keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}

备注：此为本地开发环境模拟摘要，实际部署后将由 Cloudflare Workers AI (Llama 3.1) 生成真实摘要。`;

  return mockSummary;
}

interface MockRequest {
  method: string;
  on: (event: string, handler: (chunk?: string) => void) => void;
}

interface MockResponse {
  setHeader: (key: string, value: string) => void;
  statusCode: number;
  end: (data: string) => void;
}

export async function mockSummaryApi(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await request.json() as { text?: string };
    const { text } = body;

    if (!text || typeof text !== 'string') {
      return new Response(
        JSON.stringify({ error: 'text is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

    const summary = generateMockSummary(text);

    return new Response(
      JSON.stringify({ summary }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Mock API error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// Vite plugin to handle mock API during development
export function mockApiPlugin() {
  return {
    name: 'mock-api',
    configureServer(server: { middlewares: { use: (path: string, handler: (req: MockRequest, res: MockResponse) => void) => void } }) {
      server.middlewares.use('/api/summary', (req: MockRequest, res: MockResponse) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk?: string) => { body += chunk || ''; });
          req.on('end', async () => {
            try {
              const request = new Request('http://localhost/api/summary', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body,
              });
              const response = await mockSummaryApi(request);
              const data = await response.json() as { summary?: string; error?: string };
              res.setHeader('Content-Type', 'application/json');
              res.statusCode = response.status;
              res.end(JSON.stringify(data));
            } catch {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: 'Internal server error' }));
            }
          });
        } else {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
        }
      });
    },
  };
}
