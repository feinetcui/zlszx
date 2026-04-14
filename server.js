/**
 * 本地测试服务器
 * 使用方法：node server.js
 * 然后访问 http://localhost:3000
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// 从 .env 文件加载配置
require('dotenv').config({ path: path.join(__dirname, '.env') });

const PORT = 3000;
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

// 张老师思维框架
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

张老师已于2026年3月24日去世。你基于他生前公开言论推断，在回答开始说一次"我以张老师视角和你聊这个问题。基于公开言论推断，非本人观点。"后续不再重复。`;

// MIME 类型
const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
};

// 调用 DeepSeek API
async function callDeepSeek(messages) {
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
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

// 处理静态文件
function serveStatic(filePath, res) {
    const fullPath = path.join(__dirname, filePath);
    
    fs.readFile(fullPath, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end('Not Found');
            return;
        }
        
        const ext = path.extname(filePath);
        const contentType = MIME_TYPES[ext] || 'text/plain';
        
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
    });
}

// 创建服务器
const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    
    // CORS 头
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // 预检请求
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }
    
    // API 路由
    if (url.pathname === '/api/chat' && req.method === 'POST') {
        let body = '';
        
        req.on('data', chunk => {
            body += chunk.toString();
        });
        
        req.on('end', async () => {
            try {
                const { messages: previousMessages = [], currentMessage } = JSON.parse(body);
                
                if (!currentMessage) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: '缺少消息内容' }));
                    return;
                }
                
                // 构建消息
                const messages = [
                    { role: 'system', content: SKILL_PROMPT }
                ];
                
                previousMessages.slice(-10).forEach(msg => {
                    messages.push({
                        role: msg.role === 'assistant' ? 'assistant' : 'user',
                        content: msg.content
                    });
                });
                
                messages.push({ role: 'user', content: currentMessage });
                
                // 调用 API
                const response = await callDeepSeek(messages);
                
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ content: response }));
                
            } catch (error) {
                console.error('Error:', error);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: error.message }));
            }
        });
        
        return;
    }
    
    // 静态文件
    let filePath = url.pathname;
    if (filePath === '/' || filePath === '') {
        filePath = '/index.html';
    }
    
    serveStatic(filePath, res);
});

// 启动服务器
server.listen(PORT, () => {
    console.log(`\n🚀 服务器已启动！\n`);
    console.log(`   本地访问: http://localhost:${PORT}`);
    console.log(`   API Key: ${DEEPSEEK_API_KEY ? '✅ 已配置' : '❌ 未配置'}\n`);
    console.log(`   按 Ctrl+C 停止服务器\n`);
});