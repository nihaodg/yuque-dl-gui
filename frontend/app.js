// 纯前端实现，不依赖复杂模块
window.addEventListener('DOMContentLoaded', () => {
    console.log('%c✅ App Started', 'color: green; font-weight: bold; font-size: 16px');
    
    // 检查 Wails 是否可用
    if (typeof window.go === 'undefined') {
        document.body.innerHTML = `
            <div style="padding: 50px; font-family: Arial; text-align: center;">
                <h1 style="color: #f56c6c;">⚠️ 应用初始化失败</h1>
                <p>请确保你的 Windows 已安装 WebView2</p>
                <p style="color: #909399; margin-top: 30px;">
                    下载地址：<a href="https://developer.microsoft.com/en-us/microsoft-edge/webview2/">Microsoft WebView2</a>
                </p>
            </div>
        `;
        return;
    }
    
    console.log('%c✅ Wails Runtime OK', 'color: green');
    console.log('%c✅ Go Methods:', 'color: blue', Object.keys(window.go.main.App || {}));
    
    const els = {
        yuqueUrl: document.getElementById('yuqueUrl'),
        downloadDir: document.getElementById('downloadDir'),
        cookieToken: document.getElementById('cookieToken'),
        cookieKey: document.getElementById('cookieKey'),
        ignoreImages: document.getElementById('ignoreImages'),
        generateToc: document.getElementById('generateToc'),
        startBtn: document.getElementById('startBtn'),
        previewBtn: document.getElementById('previewBtn'),
        openDirBtn: document.getElementById('openDirBtn'),
        browseBtn: document.getElementById('browseBtn'),
        progressFill: document.getElementById('progressFill'),
        progressText: document.getElementById('progressText'),
        logContent: document.getElementById('logContent'),
        clearLogsBtn: document.getElementById('clearLogsBtn'),
        copyLogsBtn: document.getElementById('copyLogsBtn'),
        toast: document.getElementById('toast'),
    };
    
    let logs = [];
    let currentDownloadDir = '';
    let progress = { total: 0, current: 0, percent: 0, failed: 0, currentFile: '' };
    
    // 默认下载目录
    const defaultDir = 'C:\\Users\\' + (process.env?.USERNAME || 'User') + '\\Downloads\\yuque-downloads';
    
    // 测试连接
    if (window.go.main.App.GetSystemInfo) {
        window.go.main.App.GetSystemInfo()
            .then(info => {
                console.log('%c✅ Backend Connected:', 'color: green', info);
                appendLog(`✅ 系统就绪 [${info.os} / ${info.version}]`, 'success');
            })
            .catch(err => {
                console.error('%c❌ Backend Error:', 'color: red', err);
                appendLog('❌ 后端连接失败：' + err.message, 'error');
            });
    }
    
    // ============= 浏览按钮 =============
    els.browseBtn?.addEventListener('click', async () => {
        console.log('%c🖱️ Browse Clicked', 'color: cyan');
        
        try {
            // 方法 1: 尝试使用 Wails 对话框
            if (window.go.main.App.SelectDownloadDir) {
                console.log('📂 Calling SelectDownloadDir...');
                const dir = await window.go.main.App.SelectDownloadDir();
                console.log('📁 Selected:', dir);
                
                if (dir) {
                    els.downloadDir.value = dir;
                    currentDownloadDir = dir;
                    appendLog('📁 已选择：' + dir, 'success');
                    return;
                }
            }
            
            // 方法 2: 如果对话框失败，使用默认目录提示
            console.log('⚠️ Dialog failed, using prompt');
            const customDir = prompt(
                '系统文件夹选择器不可用\n\n请输入下载目录路径：',
                currentDownloadDir || 'C:\\Users\\' + (window.promptLastUsername || 'User') + '\\Downloads'
            );
            
            if (customDir) {
                els.downloadDir.value = customDir;
                currentDownloadDir = customDir;
                appendLog('📁 目录已设置：' + customDir, 'success');
            }
        } catch (err) {
            console.error('%c❌ Browse Error:', 'color: red', err);
            
            // 方法 3: 直接弹出输入框
            const customDir = prompt(
                '文件夹选择失败，请手动输入路径：',
                els.downloadDir.value || ''
            );
            
            if (customDir) {
                els.downloadDir.value = customDir;
                currentDownloadDir = customDir;
                appendLog('📁 目录已设置：' + customDir, 'success');
            }
        }
    });
    
    // ============= 开始/停止按钮 =============
    els.startBtn?.addEventListener('click', async () => {
        console.log('%c🖱️ Start/Stop Clicked', 'color: cyan');
        
        try {
            const isDownloading = await window.go.main.App.IsDownloading();
            
            if (isDownloading) {
                console.log('🛑 Stopping...');
                await window.go.main.App.StopDownload();
                els.startBtn.textContent = '开始下载';
                els.startBtn.classList.remove('stopping');
                showToast('已停止', 'success');
            } else {
                console.log('▶️ Starting...');
                
                const url = els.yuqueUrl.value.trim();
                if (!url) {
                    els.yuqueUrl.style.borderColor = '#f56c6c';
                    els.yuqueUrl.focus();
                    showToast('请输入语雀知识库 URL', 'error');
                    setTimeout(() => els.yuqueUrl.style.borderColor = '', 2000);
                    return;
                }
                
                const params = {
                    url: url,
                    token: els.cookieToken.value.trim(),
                    cookieKey: els.cookieKey.value.trim(),
                    downloadDir: els.downloadDir.value.trim(),
                    ignoreImages: els.ignoreImages.checked,
                    generateToc: els.generateToc.checked,
                };
                
                console.log('📋 Download params:', params);
                appendLog('▶️ 开始下载：' + params.url, 'info');
                
                els.startBtn.textContent = '停止下载';
                els.startBtn.classList.add('stopping');
                
                await window.go.main.App.StartDownload(
                    params.url,
                    params.token,
                    params.cookieKey,
                    params.downloadDir,
                    params.ignoreImages,
                    params.generateToc
                );
                
                showToast('下载已开始', 'success');
            }
        } catch (err) {
            console.error('%c❌ Start Error:', 'color: red', err);
            appendLog('❌ ' + err.message, 'error');
            showToast('操作失败：' + err.message, 'error');
            els.startBtn.textContent = '开始下载';
            els.startBtn.classList.remove('stopping');
        }
    });
    
    // ============= 预览按钮 =============
    els.previewBtn?.addEventListener('click', async () => {
        console.log('%c🖱️ Preview Clicked', 'color: cyan');
        
        if (!currentDownloadDir && els.downloadDir.value) {
            currentDownloadDir = els.downloadDir.value;
        }
        
        if (!currentDownloadDir) {
            showToast('请先选择下载目录', 'error');
            return;
        }
        
        try {
            await window.go.main.App.PreviewLocalFile(currentDownloadDir);
        } catch (err) {
            showToast(err.message, 'error');
        }
    });
    
    // ============= 打开目录按钮 =============
    els.openDirBtn?.addEventListener('click', async () => {
        console.log('%c🖱️ OpenDir Clicked', 'color: cyan');
        
        if (!currentDownloadDir && els.downloadDir.value) {
            currentDownloadDir = els.downloadDir.value;
        }
        
        if (!currentDownloadDir) {
            showToast('请先选择下载目录', 'error');
            return;
        }
        
        try {
            await window.go.main.App.OpenDownloadDir(currentDownloadDir);
        } catch (err) {
            showToast(err.message, 'error');
        }
    });
    
    // ============= 清空日志 =============
    els.clearLogsBtn?.addEventListener('click', () => {
        console.log('%c🖱️ ClearLogs Clicked', 'color: cyan');
        logs = [];
        els.logContent.innerHTML = '';
        window.go.main.App?.ClearLogs();
    });
    
    // ============= 复制日志 =============
    els.copyLogsBtn?.addEventListener('click', async () => {
        console.log('%c🖱️ CopyLogs Clicked', 'color: cyan');
        
        try {
            await navigator.clipboard.writeText(logs.join('\n'));
            els.copyLogsBtn.textContent = '✓ 已复制';
            setTimeout(() => els.copyLogsBtn.textContent = '复制日志', 1500);
        } catch (err) {
            console.error('Copy failed:', err);
        }
    });
    
    // ============= Wails 事件监听 =============
    if (window.runtime && window.runtime.EventsOn) {
        // 下载完成
        window.runtime.EventsOn('download:complete', () => {
            console.log('%c✅ Download Complete', 'color: green');
            els.startBtn.textContent = '开始下载';
            els.startBtn.classList.remove('stopping');
            els.progressFill.style.width = '100%';
            els.progressFill.classList.add('complete');
            els.progressText.textContent = '✓ 下载完成';
            appendLog('✅ 下载完成', 'success');
            showToast('下载完成！', 'success');
        });
        
        // 下载停止
        window.runtime.EventsOn('download:stopped', () => {
            console.log('%c⏹️ Download Stopped', 'color: orange');
            els.startBtn.textContent = '开始下载';
            els.startBtn.classList.remove('stopping');
            els.progressFill.style.background = '#909399';
            els.progressText.textContent = '已停止';
            appendLog('⏹️ 已停止', 'error');
        });
        
        // 实时日志
        window.runtime.EventsOn('log', (msg) => {
            console.log('%c[LOG]', 'color: #909399', msg);
            appendLog(typeof msg === 'string' ? msg : (msg.message || JSON.stringify(msg)), 'info');
        });
        
        // 进度更新
        window.runtime.EventsOn('progress', (prog) => {
            console.log('%c[PROGRESS]', 'color: #409eff', prog);
            
            if (prog.total) progress.total = prog.total;
            if (prog.current) progress.current = prog.current;
            if (prog.percent !== undefined) progress.percent = prog.percent;
            if (prog.failed) progress.failed = prog.failed;
            if (prog.currentFile) {
                progress.currentFile = prog.currentFile;
                appendLog('📄 ' + prog.currentFile, 'info');
            }
            
            // 更新进度条
            if (progress.total > 0) {
                const pct = progress.percent || Math.round(progress.current / progress.total * 100);
                els.progressFill.style.width = pct + '%';
                els.progressText.textContent = `${progress.current}/${progress.total} (${pct}%)${progress.failed ? ' 失败:' + progress.failed : ''}`;
            }
        });
        
        // 错误事件
        window.runtime.EventsOn('error', (msg) => {
            console.error('%c[ERROR]', 'color: #f56c6c', msg);
            appendLog('❌ ' + (msg.message || msg), 'error');
            showToast('错误：' + msg, 'error');
        });
    }
    
    // ============= 辅助函数 =============
    
    function appendLog(message, type = 'info') {
        const time = new Date().toLocaleTimeString();
        logs.push(`[${time}] ${message}`);
        
        if (!els.logContent) return;
        
        const div = document.createElement('div');
        div.style.cssText = `margin:2px 0; padding:2px 5px; font-family:Consolas,monospace; font-size:12px; color:${getColor(type)}`;
        div.textContent = `> ${message}`;
        els.logContent.appendChild(div);
        els.logContent.scrollTop = els.logContent.scrollHeight;
    }
    
    function getColor(type) {
        switch(type) {
            case 'error': return '#f56c6c';
            case 'success': return '#67c23a';
            case 'info': default: return '#409eff';
        }
    }
    
    function showToast(message, type = 'error') {
        if (!els.toast) {
            console.log('Toast:', message);
            return;
        }
        
        els.toast.textContent = message;
        els.toast.className = 'toast show';
        els.toast.style.background = type === 'success' 
            ? 'linear-gradient(135deg, #67c23a, #51cf66)' 
            : 'linear-gradient(135deg, #f56c6c, #f093fb)';
        
        setTimeout(() => {
            els.toast.className = 'toast';
            els.toast.style.top = '-60px';
        }, 3000);
    }
    
    console.log('%c✅ App Ready!', 'color: green; font-weight: bold; font-size: 16px');
    appendLog('👋 应用已启动', 'success');
});
