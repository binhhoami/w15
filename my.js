(() => {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    return;
  }

  const answerEl = document.getElementById("answer");
  const answerBoxEl = document.getElementById("answerBox");
  const resultEl = document.getElementById("result");
  const askBtnEl = document.getElementById("askBtn");

  if (!answerEl) {
    return;
  }

  let isSpeaking = false;
  let currentUtterance = null;

  const speakBtn = document.createElement("button");
  speakBtn.type = "button";
  speakBtn.id = "speakBtn";
  speakBtn.textContent = "🔊 朗讀說明";
  speakBtn.style.fontSize = "22px";
  speakBtn.style.lineHeight = "1.4";
  speakBtn.style.padding = "14px 24px";
  speakBtn.style.marginTop = "14px";
  speakBtn.style.borderRadius = "12px";
  speakBtn.style.border = "2px solid #2b6cb0";
  speakBtn.style.backgroundColor = "#2b6cb0";
  speakBtn.style.color = "#ffffff";
  speakBtn.style.fontWeight = "bold";
  speakBtn.style.cursor = "pointer";
  speakBtn.style.display = "inline-block";
  speakBtn.style.touchAction = "manipulation";

  const setIdleState = () => {
    isSpeaking = false;
    currentUtterance = null;
    speakBtn.textContent = "🔊 朗讀說明";
    speakBtn.style.backgroundColor = "#2b6cb0";
    speakBtn.style.borderColor = "#2b6cb0";
  };

  const setSpeakingState = () => {
    isSpeaking = true;
    speakBtn.textContent = "⏹ 停止朗讀";
    speakBtn.style.backgroundColor = "#c53030";
    speakBtn.style.borderColor = "#c53030";
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIdleState();
  };

  const pickChineseVoice = () => {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) {
      return null;
    }
    const preferredOrder = [
      (v) => v.lang === "zh-TW",
      (v) => v.lang === "zh-HK",
      (v) => v.lang === "zh-CN",
      (v) => typeof v.lang === "string" && v.lang.toLowerCase().startsWith("zh"),
      (v) => typeof v.lang === "string" && v.lang.toLowerCase().includes("chinese")
    ];
    for (const match of preferredOrder) {
      const found = voices.find(match);
      if (found) {
        return found;
      }
    }
    return null;
  };

  const getTextToRead = () => {
    const explanation = (answerEl.innerText || answerEl.textContent || "").trim();
    const itemName = resultEl ? (resultEl.innerText || resultEl.textContent || "").trim() : "";
    if (!explanation) {
      return "";
    }
    if (itemName && !explanation.includes(itemName)) {
      return `${itemName}。${explanation}`;
    }
    return explanation;
  };

  const startSpeaking = () => {
    const text = getTextToRead();
    if (!text) {
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const chineseVoice = pickChineseVoice();
    if (chineseVoice) {
      utterance.voice = chineseVoice;
      utterance.lang = chineseVoice.lang;
    } else {
      utterance.lang = "zh-TW";
    }

    // 放慢語速，方便長輩聽清楚
    utterance.rate = 0.82;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onstart = () => {
      setSpeakingState();
    };

    utterance.onend = () => {
      setIdleState();
    };

    utterance.onerror = (event) => {
      if (event && event.error === "interrupted") {
        setIdleState();
        return;
      }
      setIdleState();
    };

    currentUtterance = utterance;
    setSpeakingState();
    window.speechSynthesis.speak(utterance);
  };

  speakBtn.addEventListener("click", () => {
    if (isSpeaking || window.speechSynthesis.speaking) {
      stopSpeaking();
    } else {
      startSpeaking();
    }
  });

  if (typeof window.speechSynthesis.onvoiceschanged !== "undefined") {
    const prevHandler = window.speechSynthesis.onvoiceschanged;
    window.speechSynthesis.onvoiceschanged = (e) => {
      if (typeof prevHandler === "function") {
        prevHandler.call(window.speechSynthesis, e);
      }
      if (currentUtterance && !currentUtterance.voice) {
        const v = pickChineseVoice();
        if (v) {
          currentUtterance.voice = v;
          currentUtterance.lang = v.lang;
        }
      }
    };
  }

  // 當重新按下「請 AI 說明」或離開頁面時，停止正在唸的語音
  if (askBtnEl) {
    askBtnEl.addEventListener("click", () => {
      stopSpeaking();
    });
  }

  window.addEventListener("beforeunload", () => {
    stopSpeaking();
  });

  // 放在 AI 說明文字（#answer）下方、#answerBox 內
  if (answerBoxEl && answerBoxEl.contains(answerEl)) {
    answerEl.insertAdjacentElement("afterend", speakBtn);
  } else if (answerBoxEl) {
    answerBoxEl.appendChild(speakBtn);
  } else {
    answerEl.insertAdjacentElement("afterend", speakBtn);
  }
})();
