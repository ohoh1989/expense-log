// ================= 設定區 =================
const SHEET_NAME = "記帳明細"; // ⚠️ 請改成你的 Google Sheet 下方分頁名稱
const SECRET_TOKEN = "CHANGE_ME_TOKEN"; // ⚠️ 請修改為自訂驗證密碼，需與網頁右上角 ⚙️ 設定一致
// ==========================================

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    if (data.token !== SECRET_TOKEN) {
      return createJsonResponse({ status: "error", message: "驗證失敗：Token 錯誤" });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      return createJsonResponse({ status: "error", message: "找不到工作表：" + SHEET_NAME });
    }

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

      const records = values.map(row => {
        let dateStr = row[0];
        if (dateStr instanceof Date) {
          dateStr = Utilities.formatDate(dateStr, tz, "yyyy/MM/dd");
        }
        return {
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
