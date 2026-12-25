# 不適用的情況：test1 與 test2 之間，選手的狀態已實際改變
# （例如受傷，或剛完成高強度比賽）。

test1 <- c(35.4, 37.3, 48.2, 44.2, 30.5, 48.0, 32.9, 42.5, 35.1, 45.6, 41.2, 33.1)
test2 <- c(35.8, 38.3, 45.1, 45.4, 28.7, 44.5, 32.9, 41.6, 35.1, 44.9, 40.2, 36.8)
after <- c(36.8, 38.2, 50.0, 47.4, 30.3, 46.5, 36.7, 41.7, 34.1, 46.5, 43.2, 35.9)   # 八週後

# 在本機讀取 CSV 時，將工作目錄設為檔案所在位置，移除下兩行的註解。
# d <- read.csv("jump-retest.csv")
# test1 <- d$test1; test2 <- d$test2; after <- d$after
te    <- sd(test2 - test1) / sqrt(2)    # 典型誤差
limit <- 1.96 * sqrt(2) * te            # 沒有實際改變時，95% 會落在此範圍內
round(c(te = te, limit = limit), 2)

change <- after - test2
data.frame(athlete = seq_along(change), change = round(change, 2), beyond_error = abs(change) > limit)

# 全隊平均（這是另一個問題）
t.test(after, test2, paired = TRUE)$conf.int
