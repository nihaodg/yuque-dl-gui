package main

import (
	"context"
	"embed"
	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	appl := NewApp()

	err := wails.Run(&options.App{
		Title:  "语雀下载助手",
		Width:  900,
		Height: 700,
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		Bind: []interface{}{
			appl,
		},
		OnStartup: func(ctx context.Context) {
			appl.startup(ctx)
		},
		OnShutdown: func(ctx context.Context) {
			appl.beforeClose(ctx)
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}
