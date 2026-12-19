# CyberWatch 互動式網路流量分析

[開啟 CyberWatch 網站](https://colinnewmann.github.io/cyberwatch/) · [English](README.md) · [實驗方法](docs/methodology.md) · [資料來源與重建](data/README.md)

本平台用 CIC-IDS2017 的雙向流量紀錄，展示四類 Random Forest 如何分類，以及換一種訓練資料後，模型可能在哪裡失準。

![流量工作區](docs/workspace.png)

## 三分鐘展示

1. 開啟工作區，選「正常流量」，批次改成 10，按重設載入首批。再按「下一批」，核對底部累計為 20。切到混合流量，改成 500 筆後重設。
2. 框選散佈圖上一群點，右側會比較這群樣本與其餘已回放資料的特徵分布。選取一筆 Flow，點右側樹狀色塊查看分支條件。選「模型判斷」看基準模型的 TreeSHAP。
3. 揭露標籤，分別篩選誤報、漏報、攻擊誤分類。若本批為空，推進下一批。切換著色只會改變類別色彩。
4. 點「模型實驗」最下列 SlowHTTP 的 35.1% 格子，篩選「漏報」。右側同時顯示基準模型和留出模型對同筆 Flow 的判斷。
5. 開啟「告警模擬」，將攻擊比例從 1% 拉到 0.01%，觀察告警精確率與每日誤報。再調整漏報成本，套用驗證集建議閾值。

## 如何解讀數據

- 四類為 Normal、DDoS / DoS、Port Scan、Brute Force。暴力破解只收 FTP、SSH 兩個子類。Bot 只用於額外測試。
- 實驗矩陣使用完整抽樣測試集 19,205 筆。工作區用其中 2,860 筆展示。時間軸只顯示回放序號，每條軌道表示該類在各序號區間的數量。
- 基準模型的 Macro F1 約 99.80%。保留 Slowhttptest 不訓練後，整體仍有 97.86%，但同一批 881 筆 Slowhttptest 只有 309 筆被判為 DoS，其餘 572 筆判為正常。
- 實測結果限本次抽樣與切分。同一環境產生的相似連線仍可能分散到不同集合。標籤存在已知問題，無法據此推論真實網路或未知攻擊的防護能力。
- 全程不發送攻擊、不連線到受測主機，也不擷取封包。SHAP 是預先計算的模型解釋，告警模擬為條件式推估。

## 啟動與發布

使用 Node.js 24。依序執行 `npm ci`、`npm run dev` 可本機預覽。執行 `npm run build` 再執行 `npm run offline`，可雙擊 `dist/CyberWatch.html` 離線展示。

GitHub Pages 使用 GitHub Actions。儲存庫啟用 Pages 後，推送 main 會執行測試並部署。公開檔案包括模型、精簡展示向量與標籤。原始 ZIP、Python 比對答案、相依套件及測試暫存已排除。

資料集引用請見 [UNB CIC-IDS2017](https://www.unb.ca/cic/datasets/ids-2017.html) 及 [英文版說明](README.md)。
