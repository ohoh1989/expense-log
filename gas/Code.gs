// ================= 設定區 =================
const SHEET_NAME = "記帳明細"; // ⚠️ 請改成你的 Google Sheet 下方分頁名稱
const SECRET_TOKEN = "CHANGE_ME_TOKEN"; // ⚠️ 請修改為自訂驗證密碼，需與網頁右上角 ⚙️ 設定一致
// ==========================================

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    // 1. 驗證 Token
    if (data.token !== SECRET_TOKEN) {
      return createJsonResponse({ status: "error", message: "驗證失敗：Token 錯誤" });
    }

    // 2. 開啟指定工作表
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      return createJsonResponse({ status: "error", message: "找不到工作表：" + SHEET_NAME });
    }

    const action = data.action || "create";

    // 3A. 編輯既有紀錄
    if (action === "update") {
      const rowIndex = Number(data.rowIndex);
      const lastRow = sheet.getLastRow();
      // 標題列在第 2 列，資料列從第 3 列開始
      if (!rowIndex || rowIndex < 3 || rowIndex > lastRow) {
        return createJsonResponse({ status: "error", message: "無效的資料列號，請重新整理歷史紀錄" });
      }

      const amountVal = Number(data.amount);
      sheet.getRange(rowIndex, 1, 1, 4).setValues([[
        data.date || "",
        data.category || "",
        isNaN(amountVal) ? (data.amount || 0) : amountVal,
        data.content || ""
      ]]);

      return createJsonResponse({ status: "success", message: "修改成功" });
    }

    // 3B. 刪除既有紀錄 (整列刪除，下方資料自動上移)
    if (action === "delete") {
      const rowIndex = Number(data.rowIndex);
      const lastRow = sheet.getLastRow();
      if (!rowIndex || rowIndex < 3 || rowIndex > lastRow) {
        return createJsonResponse({ status: "error", message: "無效的資料列號，請重新整理歷史紀錄" });
      }

      sheet.deleteRow(rowIndex);
      return createJsonResponse({ status: "success", message: "刪除成功" });
    }

    // 3C. 新增紀錄 (預設)
    const amountVal = Number(data.amount);
    sheet.appendRow([
      data.date || "",
      data.category || "",
      isNaN(amountVal) ? (data.amount || 0) : amountVal,
      data.content || ""
    ]);

    return createJsonResponse({ status: "success", message: "寫入成功" });

  } catch (err) {
    return createJsonResponse({ status: "error", message: err.toString() });
  }
}

function doGet(e) {
  try {
    // 回傳最新 10 筆資料與 AA2 總餘額
    if (e && e.parameter && e.parameter.action === "history") {
      if (e.parameter.token !== SECRET_TOKEN) {
        return createJsonResponse({ status: "error", message: "驗證失敗：Token 錯誤" });
      }

      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName(SHEET_NAME);
      if (!sheet) {
        return createJsonResponse({ status: "error", message: "找不到工作表：" + SHEET_NAME });
      }

      // 讀取 AA2 總餘額儲存格
      const rawTotal = sheet.getRange("AA2").getValue();
      const totalBalance = rawTotal !== "" && !isNaN(Number(rawTotal)) ? Number(rawTotal) : null;

      const lastRow = sheet.getLastRow();
      // 標題列在第 2 列，故資料從第 3 列開始
      if (lastRow <= 2) {
        return createJsonResponse({
          status: "success",
          totalBalance: totalBalance,
          records: []
        });
      }

      const startRow = Math.max(3, lastRow - 9);
      const numRows = lastRow - startRow + 1;
      const values = sheet.getRange(startRow, 1, numRows, 4).getValues();
      const tz = ss.getSpreadsheetTimeZone();

      const records = values.map((row, idx) => {
        let dateStr = row[0];
        if (dateStr instanceof Date) {
          dateStr = Utilities.formatDate(dateStr, tz, "yyyy/MM/dd");
        }
        return {
          rowIndex: startRow + idx,
          date: String(dateStr || ""),
          category: String(row[1] || ""),
          amount: row[2] !== "" ? Number(row[2]) : 0,
          content: String(row[3] || "")
        };
      }).reverse();

      return createJsonResponse({
        status: "success",
        totalBalance: totalBalance,
        records: records
      });
    }

    return createJsonResponse({ status: "ok", message: "Expense Log API is running" });

  } catch (err) {
    return createJsonResponse({ status: "error", message: err.toString() });
  }
}

function createJsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
