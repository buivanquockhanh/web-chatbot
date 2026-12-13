(function() {
  function byId(id) { return document.getElementById(id); }

  window.closeRulesModal = function() {
    var modal = byId("welcomeRulesModal");
    if (modal) modal.classList.remove("show");
    document.body.style.overflow = "";
  };

  var welcomeModal = byId("welcomeRulesModal");
  if (welcomeModal && welcomeModal.classList.contains("show")) {
    document.body.style.overflow = "hidden";
  }

  window.openHandbook = function() {
    var modal = byId("modalBackdrop");
    if (modal) modal.classList.add("show");
  };

  window.scrollToChapter = function(chapterId, btnEl) {
    var body = byId("hbBody");
    var target = byId(chapterId);
    if (body && target) {
      body.scrollTo({ top: target.offsetTop - body.offsetTop, behavior: "smooth" });
    }
    document.querySelectorAll(".hb-nav-pill").forEach(function(p) { p.classList.remove("active"); });
    if (btnEl) btnEl.classList.add("active");
  };

  // External Libraries Loader (KaTeX, PDF.js, Mammoth)
  function injectCss(url) {
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = url;
    document.head.appendChild(l);
  }

  function injectScript(url) {
    return new Promise(function(resolve, reject) {
      var s = document.createElement("script");
      s.src = url;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  var cdn = "https://cdn.jsdelivr.net";
  var katexBase = cdn + "/npm/katex@0.16.11/dist/";
  injectCss(katexBase + "katex.min.css");
  injectScript(katexBase + "katex.min.js").then(function() {
    return injectScript(katexBase + "contrib/auto-render.min.js");
  }).catch(function() {});

  async function ensurePdfLib() {
    if (typeof window.pdfjsLib !== "undefined") return window.pdfjsLib;
    await injectScript(cdn + "/npm/pdfjs-dist@3.11.174/build/pdf.min.js");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = cdn + "/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
    return window.pdfjsLib;
  }

  async function ensureMammothLib() {
    if (typeof window.mammoth !== "undefined") return window.mammoth;
    await injectScript(cdn + "/npm/mammoth@1.6.0/mammoth.browser.min.js");
    return window.mammoth;
  }

  // Attachment State
  window.safeNetFile = { text: "", name: "" };
  window.safeNetImage = { name: "", dataUrl: "" };

  var fileInput = byId("fileInput");
  if (fileInput) {
    fileInput.addEventListener("change", async function(e) {
      var file = e.target.files[0];
      if (!file) return;
      var status = byId("fileStatus");
      status.style.color = "var(--primary)";
      status.textContent = "Đang đọc tài liệu...";
      window.safeNetFile.name = file.name;
      window.safeNetFile.text = "";

      try {
        var lower = file.name.toLowerCase();
        if (lower.endsWith(".txt")) {
          window.safeNetFile.text = await file.text();
        } else if (lower.endsWith(".pdf")) {
          var pdfLib = await ensurePdfLib();
          var buf = await file.arrayBuffer();
          var pdf = await pdfLib.getDocument({ data: buf }).promise;
          var full = "";
          for (var i = 1; i <= pdf.numPages; i++) {
            var page = await pdf.getPage(i);
            var content = await page.getTextContent();
            full += content.items.map(function(it) { return it.str; }).join(" ") + "\n";
          }
          window.safeNetFile.text = full.trim();
        } else if (lower.endsWith(".docx")) {
          var mammothLib = await ensureMammothLib();
          var buf = await file.arrayBuffer();
          var res = await mammothLib.extractRawText({ arrayBuffer: buf });
          window.safeNetFile.text = res.value.trim();
        }

        if (!window.safeNetFile.text) {
          status.style.color = "var(--accent)";
          status.textContent = "Tài liệu rỗng hoặc dạng ảnh scan";
        } else {
          status.style.color = "var(--primary)";
          status.textContent = "Đã nạp: " + file.name;
        }
      } catch (err) {
        status.style.color = "var(--accent)";
        status.textContent = "Lỗi đọc tệp: " + err.message;
      }
    });
  }

  var imageInput = byId("imageInput");
  if (imageInput) {
    imageInput.addEventListener("change", function(e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function(ev) {
        window.safeNetImage = { name: file.name, dataUrl: ev.target.result };
        byId("imgPreviewThumb").src = ev.target.result;
        byId("imgPreviewName").textContent = file.name;
        byId("imgPreviewStrip").classList.add("active");
        byId("fileStatus").textContent = "Đã đính kèm ảnh chụp màn hình";
      };
      reader.readAsDataURL(file);
    });
  }

  window.clearImageAttachment = function() {
    window.safeNetImage = { name: "", dataUrl: "" };
    if (imageInput) imageInput.value = "";
    byId("imgPreviewStrip").classList.remove("active");
    byId("fileStatus").textContent = window.safeNetFile.name ? ("Đã nạp: " + window.safeNetFile.name) : "Chưa đính kèm tệp";
  };

  // Text-to-Speech (Vietnamese Voice Output)
  var liveOverlay = byId("liveVoiceOverlay");
  var liveStatusText = byId("liveStatusText");
  var liveTranscript = byId("liveTranscript");
  var liveMicTrigger = byId("liveMicTrigger");
  var isLiveModeOpen = false;

  window.speakVietnamese = function(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    var cleanSpeech = text.replace(/\*\*/g, "").replace(/[#*`]/g, "").replace(/\n+/g, ". ");
    var utter = new SpeechSynthesisUtterance(cleanSpeech);
    utter.lang = "vi-VN";
    utter.rate = 1.05;

    var voices = window.speechSynthesis.getVoices();
    var viVoice = voices.find(function(v) { return v.lang.toLowerCase().includes("vi"); });
    if (viVoice) utter.voice = viVoice;

    utter.onstart = function() {
      if (liveOverlay) {
        liveOverlay.classList.remove("listening");
        liveOverlay.classList.add("speaking");
      }
      if (liveStatusText) liveStatusText.textContent = "Trợ lý AI đang trả lời...";
    };
    utter.onend = function() {
      if (liveOverlay) liveOverlay.classList.remove("speaking");
      if (liveStatusText) liveStatusText.textContent = "Nhấn nút Micro để nói tiếp";
    };
    window.speechSynthesis.speak(utter);
  };

  window.stopBotSpeech = function() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (liveOverlay) liveOverlay.classList.remove("speaking");
    if (liveStatusText) liveStatusText.textContent = "Đã dừng giọng đọc · Nhấn Micro để nói";
  };

  // Speech Recognition (Shared for Composer Mic & Live Voice Bot)
  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recognition = null;
  var isRecording = false;
  var recordingTarget = "composer";

  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "vi-VN";
    recognition.interimResults = false;

    recognition.onstart = function() {
      isRecording = true;
      window.stopBotSpeech();
      if (recordingTarget === "live") {
        if (liveOverlay) liveOverlay.classList.add("listening");
        if (liveMicTrigger) liveMicTrigger.classList.add("active");
        if (liveStatusText) liveStatusText.textContent = "Đang lắng nghe bạn nói...";
      } else {
        var micStartEl = byId("micBtn");
        if (micStartEl) micStartEl.classList.add("recording");
        byId("messageInput").placeholder = "Đang lắng nghe giọng nói của bạn...";
      }
    };

    recognition.onresult = function(event) {
      var transcript = event.results[0][0].transcript;
      if (recordingTarget === "live") {
        liveTranscript.innerHTML = '<div class="user-line"><strong>Bạn:</strong> ' + transcript + '</div><div class="bot-line"><em>Đang lắng nghe và phân tích tình huống...</em></div>';
        sendMessage(transcript, true);
      } else {
        var inp = byId("messageInput");
        inp.value = (inp.value ? inp.value + " " : "") + transcript;
        inp.dispatchEvent(new Event("input"));
      }
    };

    recognition.onerror = function() {
      isRecording = false;
      if (liveOverlay) liveOverlay.classList.remove("listening");
      if (liveMicTrigger) liveMicTrigger.classList.remove("active");
      var micErrEl = byId("micBtn");
      if (micErrEl) micErrEl.classList.remove("recording");
      if (liveStatusText) liveStatusText.textContent = "Chưa nghe rõ, hãy nhấn Micro để nói lại";
    };

    recognition.onend = function() {
      isRecording = false;
      if (liveOverlay) liveOverlay.classList.remove("listening");
      if (liveMicTrigger) liveMicTrigger.classList.remove("active");
      var micEndEl = byId("micBtn");
      if (micEndEl) micEndEl.classList.remove("recording");
      byId("messageInput").placeholder = "Kể tự nhiên tình huống bắt nạt trực tuyến của bạn (diễn đạt chưa rõ cũng không sao)...";
    };
  }

  var micBtn = byId("micBtn");
  if (micBtn) {
    if (!recognition) {
      micBtn.style.display = "none";
    } else {
      micBtn.addEventListener("click", function() {
        if (isRecording) {
          recognition.stop();
        } else {
          recordingTarget = "composer";
          recognition.start();
        }
      });
    }
  }

  window.openLiveVoice = function() {
    isLiveModeOpen = true;
    liveOverlay.classList.add("show");
    document.body.style.overflow = "hidden";
    window.speakVietnamese("Hít thở chậm lại nhé, cứ bấm micro và kể tự nhiên chuyện làm bạn lo trên mạng.");
  };

  window.closeLiveVoice = function() {
    isLiveModeOpen = false;
    window.stopBotSpeech();
    if (isRecording && recognition) recognition.stop();
    liveOverlay.classList.remove("show");
    document.body.style.overflow = "";
  };

  window.toggleLiveSpeech = function() {
    if (!recognition) {
      alert("Trình duyệt của bạn chưa hỗ trợ nhận diện giọng nói. Hãy dùng Chrome hoặc Edge nhé.");
      return;
    }
    if (isRecording) {
      recognition.stop();
    } else {
      recordingTarget = "live";
      recognition.start();
    }
  };

  // 6 Scenario Groups (Cyberbullying Scope)
  var SCENARIOS = [
    {
      title: "1. Miệt thị và xúc phạm",
      desc: "Bị bình luận miệt thị ngoại hình, chê bai kéo dài trên mạng",
      prompt: "Mình đăng ảnh lên mạng thì bị một nhóm bình luận miệt thị ngoại hình và chê bai suốt 2 tuần. Mình nên làm gì?"
    },
    {
      title: "2. Đe dọa, uy hiếp",
      desc: "Bị nhắn tin hăm dọa hoặc ép buộc làm theo ý muốn",
      prompt: "Có người nhắn tin riêng ép buộc và đe dọa sẽ gây rắc rối hoặc chặn đánh mình nếu không làm theo. Mình cần xử lý thế nào?"
    },
    {
      title: "3. Bôi nhọ, vu khống",
      desc: "Bị tung tin đồn bịa đặt sai sự thật làm xấu danh dự",
      prompt: "Có tài khoản ẩn danh đăng thông tin bịa đặt sai sự thật về mình lên mạng xã hội khiến nhiều người chia sẻ. Mình phải làm sao?"
    },
    {
      title: "4. Cô lập, tẩy chay",
      desc: "Bị lập nhóm lôi kéo cô lập, loại trừ khỏi tập thể",
      prompt: "Một nhóm lập nhóm chat riêng để rủ mọi người không nói chuyện và cô lập mình. Mình nên xử lý thế nào?"
    },
    {
      title: "5. Giả mạo & phát tán ảnh làm nhục",
      desc: "Bị lập tài khoản giả hoặc cắt ghép ảnh chế bôi nhục",
      prompt: "Có người lấy ảnh của mình để ghép ảnh chế làm nhục hoặc lập tài khoản giả mạo danh tính. Mình cần làm gì ngay?"
    },
    {
      title: "6. Quấy rối & xâm phạm quyền riêng tư",
      desc: "Bị nhắn tin làm phiền liên tục hoặc tự ý đăng tin nhắn/ảnh riêng",
      prompt: "Có người tự ý đăng tin nhắn/ảnh riêng tư của mình hoặc nhắn tin quấy rối liên tục dù mình đã yêu cầu dừng lại. Mình xử lý sao?"
    }
  ];

  var messagesEl = byId("messages");
  var inputEl = byId("messageInput");
  var sendBtn = byId("sendBtn");
  var form = byId("chatForm");
  var history = [];
  var busy = false;
  var currentMode = "consult";

  function renderSuggestions() {
    var box = byId("suggestions");
    if (!box) return;
    box.innerHTML = "";
    SCENARIOS.forEach(function(item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "scenario-btn";
      btn.innerHTML = "<strong>" + item.title + "</strong><span>" + item.desc + "</span>";
      btn.addEventListener("click", function() { sendMessage(item.prompt, false); });
      box.appendChild(btn);
    });
  }
  renderSuggestions();

  window.switchMode = function(mode) {
    currentMode = mode;
    byId("tabConsult").classList.toggle("active", mode === "consult");
    byId("tabSimulate").classList.toggle("active", mode === "simulate");
    byId("modeHint").textContent = mode === "consult"
      ? "Gọn ý: Vỗ về → Nhận diện → Lưu bằng chứng & hỗ trợ"
      : "Đóng vai thực hành ngắn gọn";

    if (mode === "simulate") {
      sendMessage("Đưa 1 tình huống bắt nạt mạng ngắn gọn kèm 3 lựa chọn A, B, C. Trả lời dưới 105 từ, không dùng dấu *.", false);
    }
  };

  window.startSimulationMode = function() {
    document.getElementById("chat").scrollIntoView({ behavior: "smooth" });
    switchMode("simulate");
  };

  window.useStarter = function(promptText) {
    document.getElementById("chat").scrollIntoView({ behavior: "smooth" });
    inputEl.value = promptText;
    inputEl.dispatchEvent(new Event("input"));
    inputEl.focus();
  };

  function timeLabel() {
    return new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(new Date());
  }

  function addMessage(role, text, imageSrc) {
    var w = byId("welcome");
    if (w) w.remove();

    var row = document.createElement("div");
    row.className = "msg-row " + (role === "user" ? "user" : "assistant");

    if (role !== "user") {
      var avatar = document.createElement("div");
      avatar.className = "msg-avatar";
      avatar.textContent = "3A";
      row.appendChild(avatar);
    }

    var wrap = document.createElement("div");
    var bubble = document.createElement("div");
    bubble.className = "bubble";

    if (imageSrc) {
      var img = document.createElement("img");
      img.src = imageSrc;
      img.style.cssText = "max-width:220px;border-radius:10px;display:block;margin-bottom:8px;border:1px solid rgba(255,255,255,0.3)";
      bubble.appendChild(img);
    }

    var contentDiv = document.createElement("div");
    var safeHtml = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*([^*]+?)\*\*{1,2}/g, "<strong>$1</strong>")
      .replace(/\*/g, "");
    contentDiv.innerHTML = safeHtml;
    bubble.appendChild(contentDiv);

    var footer = document.createElement("div");
    footer.className = "msg-footer";

    var time = document.createElement("span");
    time.className = "msg-time";
    time.textContent = timeLabel();
    footer.appendChild(time);

    if (role !== "user") {
      var speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "speak-mini-btn";
      speakBtn.textContent = "Nghe đọc";
      speakBtn.addEventListener("click", function() { window.speakVietnamese(text); });
      footer.appendChild(speakBtn);
    }

    wrap.appendChild(bubble);
    wrap.appendChild(footer);
    row.appendChild(wrap);
    messagesEl.appendChild(row);

    if (role !== "user" && typeof window.renderMathInElement === "function") {
      window.renderMathInElement(bubble, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function setBusy(val) {
    busy = val;
    sendBtn.disabled = val;
    inputEl.disabled = val;
  }

  // Giữ câu trả lời ngắn gọn (~75–105 từ), 3–4 câu liền mạch, tự nhiên, không dấu *
  function buildConcisePrompt(msg) {
    if (msg.indexOf("dưới 105 từ") !== -1) {
      return msg;
    }
    return msg + "\n\n(Yêu cầu: trả lời gọn 3–4 câu liền mạch, khoảng 75–105 từ, giọng ấm áp tự nhiên, không gạch đầu dòng hay ký hiệu *.)";
  }

  // Chuẩn hóa và cắt gọn phản hồi nếu dài quá mức
  function trimToConciseReply(replyText) {
    var cleaned = (replyText || "")
      .replace(/\*\*/g, "")
      .replace(/[*#]/g, "")
      .replace(/^[\s•\-–]+/gm, "")
      .replace(/\n+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    var words = cleaned.split(" ").filter(Boolean);
    if (words.length <= 115) {
      return cleaned;
    }

    var sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [cleaned];
    var acc = "";
    for (var i = 0; i < sentences.length; i++) {
      var nextText = acc ? (acc + " " + sentences[i].trim()) : sentences[i].trim();
      if (nextText.split(" ").length > 115) {
        break;
      }
      acc = nextText;
      if (i >= 3) break;
    }
    if (acc) return acc;
    return words.slice(0, 105).join(" ").replace(/[,;:-]+$/, "") + ".";
  }

  async function sendMessage(text, isFromLiveVoice) {
    var clean = text.trim();
    if ((!clean && !window.safeNetImage.dataUrl) || busy || clean.length > 4000) return;

    var attachedImg = window.safeNetImage.dataUrl;
    var attachedImgName = window.safeNetImage.name;
    var displayMsg = clean || ("Đã gửi ảnh chụp màn hình: " + attachedImgName);

    addMessage("user", displayMsg, attachedImg);
    inputEl.value = "";
    byId("counter").textContent = "0/4000";
    inputEl.style.height = "auto";
    clearImageAttachment();
    setBusy(true);

    var payloadMessage = buildConcisePrompt(clean || "Hướng dẫn ngắn gọn cách lưu bằng chứng trước khi chặn và xử lý bắt nạt mạng qua ảnh chụp màn hình (dưới 105 từ).");
    if (currentMode === "simulate") {
      payloadMessage = "[Chế độ Mô phỏng tình huống bắt nạt mạng] " + payloadMessage;
    }

    try {
      var fileObj = window.safeNetFile || { name: "", text: "" };
      var response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: payloadMessage,
          history: history.slice(-16),
          fileName: fileObj.name,
          fileContent: fileObj.text,
          hasImage: Boolean(attachedImg),
          imageName: attachedImgName
        })
      });

      var data = await response.json().catch(function() { return {}; });
      if (!response.ok) {
        throw new Error(data.error || "Chưa thể kết nối hệ thống AI lúc này.");
      }

      var answer = trimToConciseReply(data.reply || "");
      history.push({ role: "user", text: displayMsg });
      history.push({ role: "model", text: answer });
      addMessage("assistant", answer);

      if (isFromLiveVoice || isLiveModeOpen) {
        liveTranscript.innerHTML = '<div class="user-line"><strong>Bạn:</strong> ' + displayMsg + '</div><div class="bot-line"><strong>SAFE NET AI:</strong> ' + answer + '</div>';
        window.speakVietnamese(answer);
      }
    } catch (error) {
      var errText = "Hệ thống chưa kết nối được với máy chủ AI. " + error.message;
      addMessage("assistant", errText);
      if (isFromLiveVoice || isLiveModeOpen) {
        liveTranscript.innerHTML = '<div class="bot-line">' + errText + '</div>';
        window.speakVietnamese(errText);
      }
    } finally {
      setBusy(false);
      if (!isLiveModeOpen) inputEl.focus();
    }
  }

  form.addEventListener("submit", function(e) {
    e.preventDefault();
    sendMessage(inputEl.value, false);
  });

  inputEl.addEventListener("input", function() {
    byId("counter").textContent = inputEl.value.length + "/4000";
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 130) + "px";
  });

  inputEl.addEventListener("keydown", function(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  function newChat() {
    if (busy) return;
    history.length = 0;
    clearImageAttachment();
    window.stopBotSpeech();
    messagesEl.innerHTML = '<div class="welcome" id="welcome"><h2>Bạn đang gặp tình huống bắt nạt mạng nào?</h2><p>Không cần diễn đạt thật hay hay sắp xếp ý hoàn hảo—cứ kể tự nhiên chuyện bạn đang gặp trên mạng, chọn tình huống mẫu hoặc bấm <strong>Tương tác giọng nói</strong>.</p><div class="scenario-grid" id="suggestions"></div></div>';
    renderSuggestions();
    inputEl.focus();
  }

  var newChatTopBtn = byId("newChatTop");
  if (newChatTopBtn) newChatTopBtn.addEventListener("click", newChat);

  var newChatCardBtn = byId("newChatCard");
  if (newChatCardBtn) newChatCardBtn.addEventListener("click", newChat);

  var padletBtnEl = byId("padletBtn");
  if (padletBtnEl) {
    padletBtnEl.addEventListener("click", function() {
      window.open("https://padlet.com", "_blank", "noopener,noreferrer");
    });
  }
})();
