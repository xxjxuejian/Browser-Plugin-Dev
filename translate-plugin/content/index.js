// 监听由 background.js 触发的事件
window.addEventListener("translateRequest", async (e) => {
  const selectedText = e.detail;
  const selection = window.getSelection();

  // 1. 立刻创建并显示一个加载中的弹窗
  const popup = getPopup();
  // 2. 异步获取翻译结果（此时用户看到的是加载动画）
  setLoadingStatus(popup);
  showPopup(popup, selection);
  // 3. 获取到结果后，更新弹窗的内容
  try {
    // 2. 调用 translate 函数，该函数现在负责与 background 通信
    const translatedText = await translate(selectedText);
    // 3. 将结果填充到弹窗中
    popup.innerHTML = ""; // 先清空加载图标和文字
    popup.textContent = translatedText;
  } catch (error) {
    // 4. 如果出错，显示错误信息
    popup.textContent = `翻译失败: ${error.message}`;
    console.error(error);
  }
});

// 新的 translate 函数，负责向 background 发送消息并接收结果
function translate(text) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { action: "translate", text: text },
      (response) => {
        // 检查 Chrome 的 lastError，以防 background 脚本出错
        if (chrome.runtime.lastError) {
          return reject(new Error(chrome.runtime.lastError.message));
        }

        if (response.success) {
          resolve(response.text);
        } else {
          reject(new Error(response.error || "未知错误"));
        }
      }
    );
  });
}

// 创建并获取弹窗元素
function getPopup() {
  const existingPopup = document.getElementById("translation-popup");
  if (existingPopup) {
    return existingPopup;
  }

  const popup = document.createElement("div");
  popup.id = "translation-popup";
  document.body.appendChild(popup);
  return popup;
}

// 弹窗内加载动画
function setLoadingStatus(popupEl) {
  // 填充加载图标和提示文字
  popupEl.innerHTML = `<div class="loader"></div><span>翻译中...</span>`;
  document.body.appendChild(popupEl);
}

// 显示弹窗
function showPopup(popupEl, selection) {
  if (selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    // 定位在选中文本的下方
    popupEl.style.top = `${window.scrollY + rect.bottom + 5}px`; // 加 5px 的间距
    popupEl.style.left = `${window.scrollX + rect.left}px`;
    popupEl.classList.add("show");
  }
}

// 关闭弹窗
function closePopup(e) {
  const popup = document.getElementById("translation-popup");
  //   点击非popup的元素时，关闭popup
  if (popup && !popup.contains(e.target)) {
    popup.classList.remove("show");
  }
}

document.addEventListener("click", (e) => {
  closePopup(e);
});

/**
 * 翻译文本的函数 (这里的逻辑保持不变)
 * @param {string} text - 需要翻译的文本
 * @returns {Promise<string>} - 翻译后的文本
 */
// async function translate(text) {
//   // 可以是内置 Translator API，也可以是调用你自己服务器的 fetch 请求
//   // 为了演示，我们模拟一个网络延迟
//   await new Promise((resolve) => setTimeout(resolve, 1000)); // 模拟1秒延迟

//   // 在这里调用翻译 API
//   // 推荐使用 Chrome 内置的翻译 API，无需申请 API Key
//   try {
//     if ("Translator" in self) {
//       const translator = await Translator.create({
//         sourceLanguage: "en",
//         targetLanguage: "zh",
//       });
//       const result = await translator.translate(text);
//       return result;
//     } else {
//       // 作为备用方案，可以引导用户开启实验性功能
//       // 或者使用第三方翻译 API
//       return "翻译功能需要浏览器支持。";
//     }
//   } catch (error) {
//     console.error("翻译失败:", error);
//     return "翻译失败";
//   }
// }
