# 构建说明

## 预打包 yuque-dl CLI

在 Windows 开发机上执行：

```bash
# 1. 安装 yuque-dl (如果尚未安装)
npm install -g yuque-dl

# 2. 找到安装目录
# 通常在：C:\Users\<用户>\AppData\Roaming\npm\node_modules\yuque-dl

# 3. 使用 ncc 打包成单文件
cd <yuque-dl 安装目录>
npx ncc build bin/index.js -o dist/ncc -m --target es2022

# 4. 创建可执行包装器
# 创建 wrapper.js 文件指向打包后的代码
echo "require('./dist/ncc/index.js')" > wrapper.js
npx pkg wrapper.js --target node20-win-x64 --output ../build/embedded/yuque-dl-cli.exe

# 5. 验证打包结果
.\build\embedded\yuque-dl-cli.exe --version
```

## 构建 Wails 应用

```bash
# 1. 初始化 wails (首次)
wails init -n yuque-helper -t vanilla

# 2. 复制预打包的 CLI (如果上面的步骤已完成)
copy yuque-dl-cli.exe build\embedded\

# 3. 构建最终应用
wails build
```

## 输出文件

- `build\bin\yuque-helper.exe` - 最终的可执行文件（Windows）
- 体积：约 40-50 MB
