// server.js
const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8080;

// 允许所有前端跨域请求（开发环境）
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// 验证 API Key 是否配置
if (!process.env.DASHSCOPE_API_KEY) {
    console.error("❌ 错误：请在 .env 文件中设置 DASHSCOPE_API_KEY");
    process.exit(1);
}

// 代理接口：前端 -> 本机 -> DashScope
app.post('/api/generate-question', async (req, res) => {
    try {
        const { prompt } = req.body;

        if (!prompt) {
            return res.status(400).json({ error: "缺少 prompt 参数" });
        }

        const response = await axios.post(
    'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
    {
        model: "qwen-max",
        input: {
            messages: [
                {
                    role: "system",
                    content: "你是一个严谨的职业测评AI，只输出JSON格式，无任何解释。格式：{q: '题干', opts: ['选项1','选项2','选项3']}"
                },
                {
                    role: "user",
                    content: prompt
                }
            ]
        },
        parameters: {
            temperature: 0.3,
            top_p: 0.85,
            max_tokens: 300
        }
    },
    {
        headers: {
            'Authorization': `Bearer ${process.env.DASHSCOPE_API_KEY}`,
            'Content-Type': 'application/json'
        },
        timeout: 600000 // 设置超时时间为60秒
    }
);
        // 提取 DashScope 返回的文本内容
const generatedText = response.data?.output?.text || '';

// 返回前端期望的格式（模拟 OpenAI）
res.json({
    choices: [
        {
            message: {
                content: generatedText
            }
        }
    ]
});

    } catch (error) {
        console.error("DashScope 调用失败:", error.response?.data || error.message);
        const status = error.response?.status || 500;
        const message = error.response?.data?.message || "调用失败";
        res.status(status).json({ error: message });
    }
});

// 静态文件服务：提供 frontend/index.html
app.use(express.static('frontend'));

// 启动服务器
app.listen(PORT, () => {
    console.log(`✅ 服务器运行中：http://localhost:${PORT}`);
    console.log(`📄 打开浏览器访问：http://localhost:${PORT}`);
});