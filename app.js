/**
 * 张老师教育咨询 - 前端逻辑
 */

class ChatApp {
    constructor() {
        this.messages = [];
        this.isLoading = false;
        
        // DOM 元素
        this.chatMessages = document.getElementById('chatMessages');
        this.messageInput = document.getElementById('messageInput');
        this.sendBtn = document.getElementById('sendBtn');
        this.clearBtn = document.getElementById('clearBtn');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.autoResizeTextarea();
    }
    
    bindEvents() {
        // 发送按钮
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        
        // 输入框事件
        this.messageInput.addEventListener('input', () => {
            this.toggleSendButton();
            this.autoResizeTextarea();
        });
        
        this.messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        // 清空按钮
        this.clearBtn.addEventListener('click', () => this.clearChat());
        
        // 快捷问题按钮
        document.querySelectorAll('.chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const question = chip.dataset.question;
                this.messageInput.value = question;
                this.toggleSendButton();
                this.sendMessage();
            });
        });
    }
    
    toggleSendButton() {
        const hasContent = this.messageInput.value.trim().length > 0;
        this.sendBtn.disabled = !hasContent || this.isLoading;
    }
    
    autoResizeTextarea() {
        const textarea = this.messageInput;
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }
    
    async sendMessage() {
        const content = this.messageInput.value.trim();
        if (!content || this.isLoading) return;
        
        // 清空输入
        this.messageInput.value = '';
        this.autoResizeTextarea();
        this.toggleSendButton();
        
        // 添加用户消息
        this.addMessage('user', content);
        
        // 显示加载状态
        this.isLoading = true;
        this.showTypingIndicator();
        
        try {
            // 调用 API
            const response = await this.callAPI(content);
            
            // 移除打字指示器
            this.hideTypingIndicator();
            
            // 添加助手回复
            this.addMessage('assistant', response);
            
        } catch (error) {
            this.hideTypingIndicator();
            this.addMessage('assistant', `抱歉，出了点问题：${error.message}。你再试一次？`);
        } finally {
            this.isLoading = false;
            this.toggleSendButton();
        }
    }
    
    async callAPI(content) {
        const response = await fetch('https://zhangxuefeng-web.17228904.workers.dev/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                messages: this.messages,
                currentMessage: content
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || '请求失败');
        }
        
        const data = await response.json();
        return data.content;
    }
    
    addMessage(role, content) {
        // 保存到历史
        this.messages.push({ role, content });
        
        // 创建消息元素
        const messageEl = document.createElement('div');
        messageEl.className = `message ${role}`;
        
        const avatarEl = document.createElement('div');
        avatarEl.className = 'message-avatar';
        avatarEl.textContent = role === 'assistant' ? '张' : '我';
        
        const contentEl = document.createElement('div');
        contentEl.className = 'message-content';
        
        const textEl = document.createElement('div');
        textEl.className = 'message-text';
        textEl.innerHTML = this.formatMessage(content);
        
        contentEl.appendChild(textEl);
        messageEl.appendChild(avatarEl);
        messageEl.appendChild(contentEl);
        
        // 添加到容器
        this.chatMessages.appendChild(messageEl);
        
        // 滚动到底部
        this.scrollToBottom();
    }
    
    formatMessage(content) {
        // 简单的 Markdown 转换
        return content
            .split('\n')
            .map(line => {
                // 处理粗体
                line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                // 处理标题
                if (line.startsWith('---')) {
                    return '<hr>';
                }
                // 空行
                if (line.trim() === '') {
                    return '';
                }
                return `<p>${line}</p>`;
            })
            .join('');
    }
    
    showTypingIndicator() {
        const indicator = document.createElement('div');
        indicator.className = 'message assistant';
        indicator.id = 'typingIndicator';
        
        indicator.innerHTML = `
            <div class="message-avatar">张</div>
            <div class="message-content">
                <div class="message-text">
                    <div class="typing-indicator">
                        <span></span>
                        <span></span>
                        <span></span>
                    </div>
                </div>
            </div>
        `;
        
        this.chatMessages.appendChild(indicator);
        this.scrollToBottom();
    }
    
    hideTypingIndicator() {
        const indicator = document.getElementById('typingIndicator');
        if (indicator) {
            indicator.remove();
        }
    }
    
    scrollToBottom() {
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }
    
    clearChat() {
        // 保留欢迎消息
        this.messages = [];
        this.chatMessages.innerHTML = `
            <div class="message assistant">
                <div class="message-avatar">张</div>
                <div class="message-content">
                    <div class="message-text">
                        <p>我跟你说，有什么教育上的问题尽管问。</p>
                        <p>志愿填报、专业选择、考研方向、职业规划——这些事你要是搞不清楚，很容易走弯路。</p>
                        <p><strong>你先说说，你家孩子什么情况？分数多少？哪个省的？家里做什么的？</strong></p>
                    </div>
                </div>
            </div>
        `;
    }
    
    showLoading() {
        this.loadingOverlay.classList.add('active');
    }
    
    hideLoading() {
        this.loadingOverlay.classList.remove('active');
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new ChatApp();
});
