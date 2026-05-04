// Theme Persistence
(function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
})();

document.addEventListener('DOMContentLoaded', () => {
    const codeArea = document.getElementById('code');
    const runBtn = document.getElementById('run-btn');
    const clearBtn = document.getElementById('clear-btn');
    const copyBtn = document.getElementById('copy-btn');
    const reviewBtn = document.getElementById('review-btn');
    const reviewSpinner = document.getElementById('review-spinner');
    const outputArea = document.getElementById('output');
    const themeToggle = document.getElementById('theme-toggle');
    const languagePills = document.querySelectorAll('.pill');
    const lineNumbers = document.getElementById('line-numbers');
    const filenameLabel = document.getElementById('filename');
    const historyStrip = document.getElementById('history-strip');
    
    // Mascot Elements
    const mascotEmoji = document.getElementById('mascot-emoji');
    const mascotLabel = document.getElementById('mascot-label');
    const mascotMessage = document.getElementById('mascot-message');

    // Animation Containers
    const blastEmojiEl = document.getElementById('blast-emoji');
    const confettiContainer = document.getElementById('confetti-container');

    // Status Bar Elements
    const statusLang = document.getElementById('status-lang');
    const statusLines = document.getElementById('status-lines');
    const statusChars = document.getElementById('status-chars');

    const extensions = {
        python: 'main.py', javascript: 'index.js', cpp: 'main.cpp', java: 'Main.java', go: 'main.go'
    };

    const starterCode = {
        python: 'print("Hello from Python!")',
        javascript: 'console.log("Hello from JavaScript!");',
        cpp: '#include <iostream>\n\nint main() {\n    std::cout << "Hello from C++!" << std::endl;\n    return 0;\n}',
        java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}',
        go: 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello from Go!")\n}'
    };

    const moods = {
        idle: { emoji: '🤔', label: 'thinking...', msg: 'Write some code and hit Run!' },
        typing: { emoji: '😊', label: 'happy!', msg: 'Looking good — keep coding!' },
        running: { emoji: '😮', label: 'excited!', msg: 'Running your code now...' },
        success: { emoji: '🎉', label: 'celebrating!', msg: 'It worked! Amazing code!' },
        error: { emoji: '😢', label: 'sad...', msg: 'Check the output for the error!' },
        tle: { emoji: '⏱️', label: 'too slow!', msg: 'Time Limit Exceeded (Too many operations)!' },
        review: { emoji: '🧐', label: 'reviewing...', msg: 'Analysing your code with AI...' },
        hint: { emoji: '💡', label: 'got a hint!', msg: 'Here is a tip to improve your code!' },
        idle5: { emoji: '😴', label: 'sleepy...', msg: 'You have been idle a while — need a hint?' }
    };

    let currentLanguage = 'python';
    let idleTimer;
    let runHistory = []; // Last 5 runs

    function setMood(mood, animation = null) {
        const state = moods[mood];
        if (!state) return;

        mascotEmoji.textContent = state.emoji;
        mascotLabel.textContent = state.label;
        mascotMessage.textContent = state.msg;

        if (animation) {
            mascotEmoji.classList.remove('bounce', 'shake');
            void mascotEmoji.offsetWidth; // Force reflow
            mascotEmoji.classList.add(animation);
        }

        resetIdleTimer();
    }

    function resetIdleTimer() {
        clearTimeout(idleTimer);
        if (mascotEmoji.textContent === moods.idle5.emoji) {
            setMood('idle');
        }
        idleTimer = setTimeout(() => {
            setMood('idle5', 'bounce');
            showHintPopup(moods.idle5.msg, true);
        }, 300000); // 5 minutes
    }

    function triggerBlast(emoji) {
        blastEmojiEl.textContent = emoji;
        blastEmojiEl.classList.remove('pop');
        void blastEmojiEl.offsetWidth; 
        blastEmojiEl.classList.add('pop');
        setTimeout(() => blastEmojiEl.classList.remove('pop'), 800);
    }

    function triggerConfetti() {
        const colors = ['#8a2be2', '#28a745', '#ffc107', '#dc3545', '#007acc'];
        for (let i = 0; i < 28; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
            confetti.style.animationDelay = Math.random() * 0.5 + 's';
            confetti.style.animationDuration = (0.8 + Math.random() * 0.6) + 's';
            confettiContainer.appendChild(confetti);
        }
        setTimeout(() => {
            confettiContainer.innerHTML = '';
        }, 1500);
    }

    function showHintPopup(text, isIdle) {
        removeHint();
        const popup = document.createElement('div');
        popup.id = 'hint-popup';
        popup.className = 'hint-popup';
        popup.innerHTML = `
            <div class="hint-header">
                <span class="hint-title">${isIdle ? '💡 idle hint' : '✨ AI suggestion'}</span>
                <button class="hint-close" onclick="removeHint()">✕</button>
            </div>
            <div class="hint-body">${text}</div>
        `;
        document.body.appendChild(popup);
    }

    window.removeHint = function() {
        const popup = document.getElementById('hint-popup');
        if (popup) popup.remove();
    };

    function updateHistoryUI() {
        historyStrip.innerHTML = '';
        runHistory.forEach(run => {
            const dot = document.createElement('div');
            dot.className = `run-dot ${run.success ? 'success' : 'error'}`;
            dot.title = `${run.language.toUpperCase()} - ${new Date(run.timestamp).toLocaleTimeString()}`;
            historyStrip.appendChild(dot);
        });
    }

    async function aiReview() {
        const code = codeArea.value;
        if (!code.trim()) return;

        reviewBtn.disabled = true;
        reviewSpinner.className = 'spinner';
        setMood('review');

        try {
            const response = await fetch('/api/ai-review', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ language: currentLanguage, code })
            });
            const data = await response.json();
            setMood('hint', 'bounce');
            showHintPopup(data.hint, false);
        } catch (error) {
            console.error('AI Review Error:', error);
            setMood('idle');
        } finally {
            reviewBtn.disabled = false;
            reviewSpinner.className = '';
        }
    }

    reviewBtn.addEventListener('click', aiReview);

    themeToggle.addEventListener('click', () => {
        const html = document.documentElement;
        const currentTheme = html.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    });

    function switchLang(index) {
        const targetPill = languagePills[index];
        if (!targetPill) return;

        const newLang = targetPill.getAttribute('data-lang');
        const currentCode = codeArea.value.trim();
        const prevStarter = starterCode[currentLanguage].trim();

        if (currentCode !== '' && currentCode !== prevStarter) {
            if (!confirm('Switch language? Your code will be cleared.')) return;
        }

        currentLanguage = newLang;
        codeArea.value = starterCode[currentLanguage];
        filenameLabel.textContent = extensions[currentLanguage];
        statusLang.textContent = currentLanguage.toUpperCase();
        outputArea.innerHTML = '';
        updateLineNumbers();
        updateStatusBar();
        languagePills.forEach(p => p.classList.remove('active'));
        targetPill.classList.add('active');
        setMood('idle');
    }

    languagePills.forEach((pill, index) => {
        pill.addEventListener('click', () => switchLang(index));
    });

    // 1. Tab Key Handling
    codeArea.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = codeArea.selectionStart;
            const end = codeArea.selectionEnd;
            codeArea.value = codeArea.value.substring(0, start) + "  " + codeArea.value.substring(end);
            codeArea.selectionStart = codeArea.selectionEnd = start + 2;
            updateStatusBar();
        }
    });

    codeArea.addEventListener('input', () => {
        updateLineNumbers();
        updateStatusBar();
        setMood('typing');
    });

    codeArea.addEventListener('scroll', () => {
        lineNumbers.scrollTop = codeArea.scrollTop;
    });

    function updateLineNumbers() {
        const lines = codeArea.value.split('\n').length;
        lineNumbers.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('<br>');
    }

    function updateStatusBar() {
        const lines = codeArea.value.split('\n').length;
        const chars = codeArea.value.length;
        statusLines.textContent = `Lines: ${lines}`;
        statusChars.textContent = `Chars: ${chars}`;
    }

    // 4. Clear button refinement
    clearBtn.addEventListener('click', () => {
        codeArea.value = starterCode[currentLanguage];
        updateLineNumbers();
        updateStatusBar();
        outputArea.innerHTML = '';
        setMood('idle');
        removeHint();
    });

    // 3. Improved Copy Output
    copyBtn.addEventListener('click', () => {
        const text = Array.from(outputArea.querySelectorAll('div'))
            .filter(el => !el.classList.contains('exec-badge'))
            .map(el => el.textContent).join('\n');
        
        if (text) {
            navigator.clipboard.writeText(text).then(() => {
                const originalText = copyBtn.textContent;
                copyBtn.textContent = 'Copied!';
                setTimeout(() => copyBtn.textContent = originalText, 2000);
            });
        }
    });

    async function runCode() {
        const code = codeArea.value;
        if (!code.trim()) return;

        // Run Button State
        runBtn.disabled = true;
        const originalContent = runBtn.innerHTML;
        runBtn.innerHTML = `
            <div class="spinner"></div>
            <span>Running...</span>`;
        
        setMood('running');
        removeHint();
        outputArea.innerHTML = '<div class="line-meta">Preparing execution environment...</div>';

        try {
            const response = await fetch('/api/compile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ language: currentLanguage, code })
            });

            if (!response.ok) throw new Error(`Server returned ${response.status}`);
            const data = await response.json();
            outputArea.innerHTML = '';
            
            const lines = [];
            if (data.stdout) {
                data.stdout.split('\n').filter(l => l).forEach(l => lines.push({ text: l, type: 'stdout' }));
            }
            if (data.stderr) {
                data.stderr.split('\n').filter(l => l).forEach(l => lines.push({ text: l, type: 'stderr' }));
            }

            for (let i = 0; i < lines.length; i++) {
                const lineData = lines[i];
                const lineEl = document.createElement('div');
                lineEl.className = `stagger-line line-${lineData.type}`;
                lineEl.textContent = lineData.text;
                lineEl.style.animationDelay = `${i * 60}ms`;
                outputArea.appendChild(lineEl);
                outputArea.scrollTop = outputArea.scrollHeight;
            }

            if (data.executionTime) {
                const badge = document.createElement('div');
                badge.className = 'exec-badge stagger-line';
                badge.textContent = `Finished in ${data.executionTime}ms`;
                badge.style.animationDelay = `${lines.length * 60}ms`;
                outputArea.appendChild(badge);
            }

            const isSuccess = !data.stderr;
            const isTLE = data.stderr && data.stderr.includes('Time Limit Exceeded');
            
            // 6. Run History Update
            runHistory.unshift({ language: currentLanguage, timestamp: Date.now(), success: isSuccess });
            if (runHistory.length > 5) runHistory.pop();
            updateHistoryUI();

            if (isTLE) {
                setMood('tle', 'shake');
                triggerBlast('⏱️');
            } else if (!isSuccess) {
                setMood('error', 'shake');
                triggerBlast('💥');
            } else {
                setMood('success', 'bounce');
                triggerBlast('🎊');
                triggerConfetti();
            }

        } catch (error) {
            outputArea.innerHTML = `<div class="line-stderr">Execution Error: ${error.message}</div>`;
            setMood('error', 'shake');
            triggerBlast('💥');
            
            runHistory.unshift({ language: currentLanguage, timestamp: Date.now(), success: false });
            if (runHistory.length > 5) runHistory.pop();
            updateHistoryUI();
        } finally {
            runBtn.disabled = false;
            runBtn.innerHTML = originalContent;
            // No need to re-init lucide here as we restored original HTML which had it
        }
    }

    runBtn.addEventListener('click', runCode);

    // 2. Shortcuts wired
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            runCode();
        }
    });

    // Initial setup
    codeArea.value = starterCode[currentLanguage];
    filenameLabel.textContent = extensions[currentLanguage];
    statusLang.textContent = currentLanguage.toUpperCase();
    updateLineNumbers();
    updateStatusBar();
    setMood('idle');
    updateHistoryUI();
});
