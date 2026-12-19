# CyberWatch 互動式網路流量分析

[開啟 CyberWatch 網站](https://colinnewmann.github.io/cyberwatch/) · [English](README.md) · [實驗方法](docs/methodology.md) · [資料來源與重建](data/README.md)

CyberWatch 使用 CIC-IDS2017 的雙向流量紀錄。你可以沿著決策樹查看單筆流量的分類過程，再切換模型，比較訓練資料與特徵選擇如何影響預測。

![流量工作區](docs/workspace.png)

## 三分鐘展示

1. 開啟工作區，選「正常流量」，批次改成 10，按重設載入首批。再按「下一批」，核對底部累計為 20。切到混合流量，改成 500 筆後重設。
2. 框選散佈圖上一群點，右側會比較這群樣本與其餘已回放資料的特徵分布。選取一筆 Flow，點右側樹狀色塊查看分支條件。選「模型判斷」看基準模型的 TreeSHAP。
3. 揭露標籤，分別篩選誤報、漏報、攻擊誤分類。切換「預測著色」和「標籤著色」，觀察哪些點改變顏色。
4. 點「模型實驗」最下列 SlowHTTP 的 35.1% 格子，篩選「漏報」。右側同時顯示基準模型和留出模型對同筆 Flow 的判斷。
5. 開啟「告警模擬」，將攻擊比例從 1% 拉到 0.01%，觀察告警精確率與每日誤報。再調整漏報成本，套用驗證集建議閾值。

## Slowhttptest 留出實驗

從訓練集移除 Slowhttptest 後，模型在同一批 881 筆 Slowhttptest 流量中多漏報了 **568 筆**。

| 訓練設定 | 四類 Macro F1 | 判為 DDoS / DoS | 判為正常（漏報） | Slowhttptest 召回率 |
|---|---:|---:|---:|---:|
| 基準模型 | 99.80% | 877 | 4 | 99.55% |
| 留出 Slowhttptest | 97.86% | 309 | 572 | 35.07% |

Macro F1 取四類 F1 的平均值，計算範圍為全部 19,205 筆測試紀錄。Slowhttptest 召回率等於判為 DDoS / DoS 的筆數除以 881。

## 資料與模型

- 四類為 Normal、DDoS / DoS、Port Scan、Brute Force。Brute Force 包含 FTP 與 SSH。另以 1,966 筆 Bot 流量測試模型對類別外樣本的判斷。
- 工作區從測試集分層抽取 2,860 筆，依固定亂數順序回放。橫軸是回放序號，每條軌道顯示各區間的分類筆數。
- 瀏覽器逐筆執行推論。Python 預先計算基準模型的 TreeSHAP 特徵貢獻。告警模擬器依測試集的偵測率、誤報率與使用者設定的攻擊比例推估每日告警數。

## 啟動與發布

使用 Node.js 24。依序執行 `npm ci`、`npm run dev` 可本機預覽。執行 `npm run build` 再執行 `npm run offline`，可雙擊 `dist/CyberWatch.html` 離線展示。

GitHub Pages 使用 GitHub Actions。儲存庫啟用 Pages 後，推送 main 會執行測試並部署。公開檔案包括模型、精簡展示向量與標籤。原始 ZIP、Python 比對答案、相依套件及測試暫存已排除。

資料集引用請見 [UNB CIC-IDS2017](https://www.unb.ca/cic/datasets/ids-2017.html) 及 [英文版說明](README.md)。
