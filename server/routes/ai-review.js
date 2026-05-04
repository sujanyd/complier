const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');

router.post('/', async (req, res) => {
    const { language, code } = req.body;

    if (!language || !code) {
        return res.status(400).json({ error: 'Language and code are required' });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') {
        return res.json({ hint: '💡 Pro-tip: Keep your code clean and use descriptive variable names! (AI review unavailable)' });
    }

    try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 150,
                system: 'You are a friendly coding assistant. Review the code snippet and give ONE short, specific, actionable improvement tip in 1-2 sentences. Be encouraging. No preamble, just the tip.',
                messages: [
                    {
                        role: 'user',
                        content: `Language: ${language}\n\nCode:\n${code}`
                    }
                ]
            })
        });

        if (!response.ok) {
            throw new Error(`Anthropic API error: ${response.statusText}`);
        }

        const data = await response.json();
        const hint = data.content[0].text.trim();
        res.json({ hint });

    } catch (error) {
        console.error('AI Review Error:', error);
        res.json({ 
            hint: '💡 Tip: Remember to break complex logic into smaller, reusable functions for better readability!' 
        });
    }
});

module.exports = router;
