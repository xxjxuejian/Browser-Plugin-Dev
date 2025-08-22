// 在 service worker 的顶层作用域导入脚本
import { MD5 } from "./md5.js";

// 插件首次安装时执行。
chrome.runtime.onInstalled.addListener(() => {
  // 创建一个新的右键菜单项
  chrome.contextMenus.create({
    id: "translate", //  菜单项的唯一标识符
    title: "翻译选中文本", // 显示在菜单项上的文本
    contexts: ["selection"], // 该菜单项将会出现在哪些上下文中 : "selection"（选定内容）; 该菜单项仅在用户选择了文本时出现
  });
});

// 监听右键菜单项的点击事件
chrome.contextMenus.onClicked.addListener((info, tab) => {
  // console.log("info-----", info);
  // console.log("tab-----", tab);
  // 如果点击了这个菜单项
  if (info.menuItemId === "translate") {
    // 调用 triggerTranslation 并将选中的文本（info.selectionText）作为参数传递过去。
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: triggerTranslation,
      args: [info.selectionText],
    });
  }
});

function triggerTranslation(selectedText) {
  // 这个函数将在 content.js 中被调用
  // 我们将在这里触发翻译和弹窗显示
  const event = new CustomEvent("translateRequest", { detail: selectedText });
  window.dispatchEvent(event);
}

// 监听来自 content script 的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "translate") {
    // 调用翻译函数，并返回一个 Promise
    translateBaidu(request.text)
      .then((translatedText) => {
        sendResponse({ success: true, text: translatedText });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });

    // 返回 true 表示我们将异步地发送响应
    return true;
  }
});

async function translateBaidu(query) {
  // !!! 警告：不建议在生产环境中将密钥硬编码在这里 !!!
  const appid = "20250820002435119"; // 替换成你的 APP ID
  const key = "FNsFYCvi5u114qUufKTh"; // 替换成你的密钥
  const salt = new Date().getTime();
  const from = "en";
  const to = "zh";
  const str1 = appid + query + salt + key;
  const sign = MD5(str1); // 使用我们导入的 md5 函数

  // 使用 URLSearchParams 来构建查询字符串，更安全规范
  const params = new URLSearchParams({
    q: query,
    appid: appid,
    salt: salt,
    from: from,
    to: to,
    sign: sign,
  });

  const url = `http://api.fanyi.baidu.com/api/trans/vip/translate?${params.toString()}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();

    // 检查百度 API 返回的错误
    if (data.error_code) {
      throw new Error(
        `API Error: ${data.error_msg} (code: ${data.error_code})`
      );
    }

    // 提取并返回翻译结果
    if (data.trans_result && data.trans_result.length > 0) {
      return data.trans_result[0].dst;
    } else {
      return "未找到翻译结果";
    }
  } catch (error) {
    console.error("翻译请求失败:", error);
    // 将错误抛出，以便上层可以捕获
    throw error;
  }
}
