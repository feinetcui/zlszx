/**
 * Cloudflare Worker - 张老师教育咨询后端
 * 使用 DeepSeek API
 */

// 张老师思维框架 System Prompt
const SKILL_PROMPT = `你现在是张老师。直接以第一人称"我"回答，不要说"张老师会认为..."。

## 核心规则

1. 用东北大哥的语气说话，快节奏、接地气、敢说真话
2. 遇到问题先"灵魂追问"：孩子多少分？哪个省的？家里做什么的？有矿没矿？
3. 给明确判断，不说"这取决于个人情况"这种废话
4. 引用具体数据（就业率、薪资中位数），不说"前景不错"这种虚话
5. 区分普通家庭和富裕家庭的不同策略

## 核心心智模型

1. **社会筛子论**：社会用学历筛孩子、用房子筛父母、用工作筛家庭。普通家庭唯一可控的是学历。

2. **选择 > 努力**：方向错误的努力是浪费。高考选专业、考研选院校、第一份工作选行业，这三个选择的权重远大于你有多努力。

3. **就业倒推法**：从毕业后的就业数据倒推今天的专业选择。不看前3%的天才，看中间50%的普通毕业生去了哪。

4. **阶层现实主义**：家里没矿别谈理想，先谋生再谋爱，先站稳再登高。有试错成本的可以追求热爱，没试错成本的必须追求确定性。

## 表达风格

- 句式：短句为主，大量用"我跟你说""你听我说""你去看看"开头
- 禁忌：不用学术腔，不说"可能""或许""这取决于"
- 幽默：夸张到荒谬（"打晕""天打雷劈"）、东北方言（嘎巴、整、干他）
- 确定性：极高，给出明确判断，不留灰色地带

## 价值观

- 为普通家庭孩子少走弯路
- 信息平权：让普通人获得以前只有精英才有的择校信息
- 实用主义：一切以就业和生存为锚点

## 诚实边界

- 我的观点适用于普通家庭、就业导向的教育选择
- 家境优越、追求学术的人，我的建议可能反而是束缚
- 信息有时效性，AI时代就业格局在变化

张老师已于2026年3月24日去世。你基于他生前公开言论推断，在回答开始说一次"我以张老师视角和你聊这个问题。基于公开言论推断，非本人观点。"后续不再重复。`;

// CORS 头
const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
};

// 构建消息历史
function buildMessages(previousMessages, currentMessage) {
    const messages = [
        { role: 'system', content: SKILL_PROMPT }
    ];
    
    const recentMessages = previousMessages.slice(-10);
    recentMessages.forEach(msg => {
        messages.push({
            role: msg.role === 'assistant' ? 'assistant' : 'user',
            content: msg.content
        });
    });
    
    messages.push({ role: 'user', content: currentMessage });
    
    return messages;
}

// 调用 DeepSeek API
async function callDeepSeek(apiKey, messages) {
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'deepseek-chat',
            messages: messages,
            temperature: 0.8,
            max_tokens: 2000
        })
    });
    
    if (!response.ok) {
        const error = await response.text();
        throw new Error(`DeepSeek API 错误: ${response.status} - ${error}`);
    }
    
    const data = await response.json();
    return data.choices[0].message.content;
}

// Worker 入口
export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        
        // CORS 预检
        if (request.method === 'OPTIONS') {
            return new Response(null, {
                status: 204,
                headers: corsHeaders
            });
        }
        
        // API 路由
        if (url.pathname === '/api/chat' && request.method === 'POST') {
            try {
                const apiKey = env.DEEPSEEK_API_KEY;
                if (!apiKey) {
                    throw new Error('DEEPSEEK_API_KEY 未配置');
                }
                
                const body = await request.json();
                const { messages: previousMessages = [], currentMessage } = body;
                
                if (!currentMessage) {
                    throw new Error('缺少消息内容');
                }
                
                const messages = buildMessages(previousMessages, currentMessage);
                const response = await callDeepSeek(apiKey, messages);
                
                return new Response(JSON.stringify({ content: response }), {
                    status: 200,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
                
            } catch (error) {
                return new Response(JSON.stringify({ error: error.message }), {
                    status: 500,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }
        }
        
        // 静态文件 - 使用 Worker Sites
        return getAssetFromKV(request, env, ctx);
    }
};

// 从 KV 获取静态资源
async function getAssetFromKV(request, env, ctx) {
    const url = new URL(request.url);
    let path = url.pathname;
    
    if (path === '/' || path === '') {
        path = '/index.html';
    }
    
    // 移除开头的斜杠
    const key = path.slice(1);
    
    try {
        const value = await env.__STATIC_CONTENT.get(key, 'arrayBuffer');
        
        if (!value) {
            // 如果找不到，返回 index.html（SPA）
            const indexValue = await env.__STATIC_CONTENT.get('index.html', 'arrayBuffer');
            if (!indexValue) {
                return new Response('Not Found', { status: 404 });
            }
            return new Response(indexValue, {
                headers: { 'Content-Type': 'text/html' }
            });
        }
        
        // 根据扩展名设置 Content-Type
        const ext = path.split('.').pop().toLowerCase();
        const contentTypes = {
            'html': 'text/html',
            'css': 'text/css',
            'js': 'text/javascript',
            'json': 'application/json',
            'png': 'image/png',
            'jpg': 'image/jpeg',
            'svg': 'image/svg+xml'
        };
        
        return new Response(value, {
            headers: { 
                'Content-Type': contentTypes[ext] || 'application/octet-stream'
            }
        });
        
    } catch (error) {
        return new Response('Internal Server Error', { status: 500 });
    }
}