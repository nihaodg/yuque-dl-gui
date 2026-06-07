package main

import (
	"bufio"
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	go_runtime "runtime"
	"strconv"
	"strings"
	"sync"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// App 应用结构体
type App struct {
	ctx           context.Context
	currentCmd    *exec.Cmd
	isDownloading bool
	mu            sync.Mutex
	tempDir       string
}

// NewApp create new app instance
func NewApp() *App {
	tempDir := filepath.Join(os.TempDir(), "yuque-helper")
	os.MkdirAll(tempDir, 0755)
	return &App{tempDir: tempDir}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

func (a *App) beforeClose(ctx context.Context) {
	os.RemoveAll(a.tempDir)
}

// SelectDownloadDir 使用 VBScript 打开文件夹选择对话框 (无黑窗口)
func (a *App) SelectDownloadDir() (string, error) {
	tmpFile := filepath.Join(a.tempDir, "select_folder.vbs")
	vbsContent := `Set objShell = CreateObject("Shell.Application")
Set objFolder = objShell.BrowseForFolder(0, "Select Download Folder", 0, 0)
If Not objFolder Is Nothing Then
    Set objFS = CreateObject("Scripting.FileSystemObject")
    selectedPath = objFolder.Self.Path
    WScript.StdOut.Write selectedPath
End If
`
	if err := os.WriteFile(tmpFile, []byte(vbsContent), 0644); err != nil {
		return "", err
	}
	defer os.Remove(tmpFile)

	cmd := exec.Command("wscript", "//Nologo", tmpFile)
	output, err := cmd.Output()
	if err != nil {
		fmt.Printf("VBScript error: %v\n", err)
		return "", err
	}

	dir := strings.TrimSpace(string(output))
	if dir != "" {
		fmt.Printf("Selected dir: %s\n", dir)
		return dir, nil
	}

	return "", fmt.Errorf("用户取消选择")
}

// OpenDownloadDir 打开下载目录
func (a *App) OpenDownloadDir(downloadPath string) error {
	if downloadPath == "" || downloadPath == "null" {
		return fmt.Errorf("目录为空")
	}
	
	downloadPath = filepath.Clean(downloadPath)
	
	if _, err := os.Stat(downloadPath); os.IsNotExist(err) {
		return fmt.Errorf("目录不存在：%s", downloadPath)
	}
	
	if go_runtime.GOOS == "windows" {
		return exec.Command("explorer", downloadPath).Start()
	}
	return exec.Command("open", downloadPath).Start()
}

// PreviewLocalFile 本地预览
func (a *App) PreviewLocalFile(downloadPath string) error {
	return a.OpenDownloadDir(downloadPath)
}

func (a *App) ClearLogs()                                  {}
func (a *App) CopyLogs() error                             { return nil }
func (a *App) GetSystemInfo() map[string]string            { return map[string]string{"os": go_runtime.GOOS, "arch": go_runtime.GOARCH, "version": "1.0.0"} }
func (a *App) GetTempDir() string                          { return a.tempDir }
func (a *App) IsDownloading() bool { a.mu.Lock(); defer a.mu.Unlock(); return a.isDownloading }

// StartDownload 开始下载
func (a *App) StartDownload(url, token, cookieKey, downloadDir string, ignoreImages, generateToc bool) error {
	a.mu.Lock()
	if a.isDownloading {
		a.mu.Unlock()
		return fmt.Errorf("正在下载中")
	}
	a.isDownloading = true
	a.mu.Unlock()

	if url == "" {
		a.isDownloading = false
		return fmt.Errorf("请输入 URL")
	}

	args := []string{url}
	if token != "" {
		args = append(args, "-t", token)
	}
	if cookieKey != "" && cookieKey != "_yuque_session" {
		args = append(args, "-k", cookieKey)
	}
	if downloadDir != "" {
		args = append(args, "-d", downloadDir)
	}
	if ignoreImages {
		args = append(args, "-i")
	}
	if generateToc {
		args = append(args, "--toc")
	}

	fmt.Printf("Running: yuque-dl %s\n", strings.Join(args, " "))

	cmd := exec.Command("yuque-dl", args...)
	if go_runtime.GOOS == "windows" {
		cmd.SysProcAttr = getSysProcAttr()
	}

	stdoutPipe, _ := cmd.StdoutPipe()
	stderrPipe, _ := cmd.StderrPipe()
	a.currentCmd = cmd

	if err := cmd.Start(); err != nil {
		a.isDownloading = false
		return fmt.Errorf("启动失败：%v。请确认已安装 yuque-dl：npm install -g yuque-dl", err)
	}

	go a.captureLogs(stdoutPipe, "info")
	go a.captureLogs(stderrPipe, "error")

	go func() {
		a.mu.Lock()
		cmdRef := a.currentCmd
		a.mu.Unlock()

		if cmdRef != nil {
			cmdRef.Wait()
		}

		a.mu.Lock()
		a.isDownloading = false
		a.currentCmd = nil
		a.mu.Unlock()

		runtime.EventsEmit(a.ctx, "download:complete")
	}()

	return nil
}

func (a *App) StopDownload() error {
	a.mu.Lock()
	defer a.mu.Unlock()

	if a.currentCmd == nil {
		return fmt.Errorf("无正在运行的任务")
	}

	if err := a.currentCmd.Process.Kill(); err != nil {
		return fmt.Errorf("停止失败：%v", err)
	}

	a.isDownloading = false
	a.currentCmd = nil
	runtime.EventsEmit(a.ctx, "download:stopped")
	return nil
}

func (a *App) captureLogs(pipe interface{}, logType string) {
	scanner := bufio.NewScanner(pipe.(interface{ Read([]byte) (int, error) }))
	progressRe := regexp.MustCompile(`Download\s+\[=*]+\s+(\d+)%\s+\|\s+(\d+)/(\d+)`)

	for scanner.Scan() {
		line := scanner.Text()
		runtime.EventsEmit(a.ctx, "log", map[string]string{"message": line, "type": logType})

		if matches := progressRe.FindStringSubmatch(line); matches != nil {
			percent, _ := strconv.Atoi(matches[1])
			current, _ := strconv.Atoi(matches[2])
			total, _ := strconv.Atoi(matches[3])
			runtime.EventsEmit(a.ctx, "progress", map[string]interface{}{
				"percent": percent,
				"current": current,
				"total":   total,
			})
		}

		if strings.Contains(line, "ERROR") {
			runtime.EventsEmit(a.ctx, "error", line)
		}
	}
}
