const express = require('express');
const router = express.Router();
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { performance } = require('perf_hooks');

const TEMP_DIR = path.join(__dirname, '../../temp');

if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
}

const EXEC_TIMEOUT = 2000; // 2 seconds (roughly 10^8 operations in many environments)

router.post('/', (req, res) => {
    const { language, code } = req.body;
    if (!language || !code) {
        return res.status(400).json({ error: 'Language and code are required' });
    }

    const id = crypto.randomBytes(8).toString('hex');
    let fileName, compileCmd, runCmd;

    try {
        switch (language) {
            case 'python':
                fileName = `${id}.py`;
                runCmd = `python3 "${path.join(TEMP_DIR, fileName)}"`;
                break;
            case 'javascript':
                fileName = `${id}.js`;
                runCmd = `node "${path.join(TEMP_DIR, fileName)}"`;
                break;
            case 'cpp':
                fileName = `${id}.cpp`;
                const outName = `${id}.out`;
                compileCmd = `g++ "${path.join(TEMP_DIR, fileName)}" -o "${path.join(TEMP_DIR, outName)}"`;
                runCmd = `"${path.join(TEMP_DIR, outName)}"`;
                break;
            case 'java':
                const javaDir = path.join(TEMP_DIR, id);
                fs.mkdirSync(javaDir, { recursive: true });
                fileName = `Main.java`;
                const javaFilePath = path.join(javaDir, fileName);
                fs.writeFileSync(javaFilePath, code);
                compileCmd = `javac "${javaFilePath}"`;
                runCmd = `java -cp "${javaDir}" Main`;
                
                const startJava = performance.now();
                exec(compileCmd, { timeout: 10000 }, (err, stdout, stderr) => {
                    if (err) {
                        cleanupJava(javaDir);
                        return res.json({ stdout: '', stderr: stderr || err.message, executionTime: (performance.now() - startJava).toFixed(2) });
                    }
                    exec(runCmd, { timeout: EXEC_TIMEOUT }, (err, stdout, stderr) => {
                        const executionTime = (performance.now() - startJava).toFixed(2);
                        cleanupJava(javaDir);
                        if (err && (err.killed || err.signal === 'SIGTERM')) {
                            stderr = 'Time Limit Exceeded (Operation count exceeded ~10^8)';
                        }
                        res.json({ stdout, stderr, executionTime });
                    });
                });
                return;
            case 'go':
                fileName = `${id}.go`;
                runCmd = `go run "${path.join(TEMP_DIR, fileName)}"`;
                break;
            default:
                return res.status(400).json({ error: 'Unsupported language' });
        }

        const filePath = path.join(TEMP_DIR, fileName);
        fs.writeFileSync(filePath, code);

        const startTime = performance.now();
        if (compileCmd) {
            exec(compileCmd, { timeout: 10000 }, (err, stdout, stderr) => {
                if (err) {
                    cleanup(filePath);
                    return res.json({ stdout: '', stderr: stderr || err.message, executionTime: (performance.now() - startTime).toFixed(2) });
                }
                executeRun(runCmd, filePath, res, startTime);
            });
        } else {
            executeRun(runCmd, filePath, res, startTime);
        }
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error', details: err.message });
    }
});

function executeRun(cmd, filePath, res, startTime) {
    exec(cmd, { timeout: EXEC_TIMEOUT }, (err, stdout, stderr) => {
        const executionTime = (performance.now() - startTime).toFixed(2);
        cleanup(filePath);
        if (filePath.endsWith('.cpp')) {
            const outPath = filePath.replace('.cpp', '.out');
            if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
        }
        
        let finalStderr = stderr || (err ? err.message : '');
        if (err && (err.killed || err.signal === 'SIGTERM')) {
            finalStderr = 'Time Limit Exceeded (Operation count exceeded ~10^8)';
        }
        
        res.json({ stdout, stderr: finalStderr, executionTime });
    });
}

function cleanup(filePath) {
    try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch (e) {}
}

function cleanupJava(dirPath) {
    try { if (fs.existsSync(dirPath)) fs.rmSync(dirPath, { recursive: true, force: true }); } catch (e) {}
}

module.exports = router;
