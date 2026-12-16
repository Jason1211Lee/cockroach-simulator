# 2026-12-06：WebGL 啟動診斷與正確的 3D 啟動文件

## 小目標與前置
使玩家遇到無法建立 WebGL 的環境時，能看到具體原因、使用 2D 備用入口，且不把錯誤畫面當成成功；同步修正只描述舊 2D 的 README。

已讀最新 PR #1、開啟 PR 清單（僅 #1）、根目錄與 docs 清單（未列 AGENTS.md）、GAME_PLAN.md、README.md、3d.html、test-page-runtime.mjs、test-boot-watch.mjs。起始 head：385cd8816a06e90ba106480f47c674500a3e45b3；沿用 docs/game-foundation，不新增 PR、不合併。

## 實作
- 將 Three.js renderer 建立包在例外處理中。建立失敗顯示 WebGL 3D 繪圖無法啟動、支援瀏覽器與 2D 備用選擇，再拋回原始例外，保留除錯資訊。
- 全域 error／unhandledrejection 不覆蓋已確定的第一個致命診斷；晚到 ready 也不能隱藏致命錯誤。
- README 以 3D 為主：完整分支及 mjs 相依檔、HTTP 啟動、桌面／手機路徑、正確 3D 按鍵、角色與目標、WebGL／CDN 要求、試飛未接入成長、暫代模型及驗收限制。2D 操作獨立說明，不再混用。
- 新增完整 boot script 加上實際頁面 module 的 renderer constructor 失敗回歸，確認沒有排新幀、錯誤提示不被泛用事件覆蓋，亦不誤顯示就緒。

## 真正瀏覽器與 Site 現況
- 讀取既有私人 Site appgprj_6ae4886e30b08191bab883f88a9823a2：active、owner、version 3。以來源 helper 成功開啟既有來源 commit deca6688fca82ff4936e8008cb3cacb29f506b55，未重建 Site、未改受眾。
- 在本地來源準備最新 3D 頁面及 14 個 helper，保留原 dist/index.html 與 vendor/three.mjs。預覽版使用原站 vendored Three.js，GitHub 原碼仍使用固定 CDN。這些僅本地預覽，未推送 Site source 或建立新 Site 版本。
- 使用支援的 managed preview 與雲端 Chrome 實際開啟 3d.html。Three.js 進入建立 renderer，但日誌明確為 Error creating WebGL context，GL_VENDOR／GL_RENDERER = Disabled、BindToCurrentSequence failed。
- 改善前實際看到泛用啟動失敗；改善後重新預覽，畫面明確顯示 WebGL 無法啟動提示。實際點擊「開啟 2D 備用版」，可到 index.html 並看到遊戲 HUD 與控制項。未測 2D 完整通關。
- 未變更瀏覽器安全設定、網路或替換預覽基礎設施來繞過限制。預覽已停止。
- 這次證據只證實失敗路徑及備用入口，不是 3D 成功載入證據。未完成 WebGL 場景渲染、3D 操作、版面／多指、手機真機、安全區或 FPS 驗收。

## 驗收步驟與完成標準
1. 依 README 下載整個分支，以 HTTP 開啟 3d.html；在可用 WebGL 的桌面與手機上須進入實際場景才算成功，此項未通過本環境驗收。
2. 在 WebGL 建立失敗環境，提示需指出 WebGL 問題，保留重載及 2D 入口；已以真正瀏覽器確認。
3. 確認後續泛用 error／rejection 和晚到 ready 不會覆蓋或隱藏最初致命訊息；VM 回歸通過。
4. 點 2D 備用連結可載入原版遊戲入口；真正瀏覽器通過入口檢查，完整玩法未測。
5. 支援 WebGL 裝置須另跑桌面／手機操作與完整通關，才能宣稱可玩與部署驗收完成。

## 執行結果
- node test-page-runtime.mjs：PASS，既有完整回歸及新 renderer 建立失敗案例。
- node test-boot-watch.mjs：PASS。
- node --check test-page-runtime.mjs：PASS。
- VM 使用替身；constructor 失敗是刻意模擬，不算成功 WebGL。真瀏覽器失敗與新提示結果另如上。
- 已知舊片段測試 test-input-reset.cjs、test-damage-cooldown.cjs 本次未重跑，不宣稱全套全綠。

## 交付
提交既有 PR #1，未合併。因「先驗證 3D 能載入」前提未達成，未發布私人 Site；原站與 2D 備用維持現況。README 和失敗處理的改善完成，整體 3D 遊戲仍未完成，未停止後續推進。
