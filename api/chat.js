with open("safenet-app.js", "r", encoding="utf-8") as f:
    js = f.read()

# Tighter, cleaner client-side length & format control inside safenet-app.js
old_prompt_fn = """  // Ép câu trả lời ngắn gọn, tự nhiên, dễ nghe và không dùng ký hiệu * hay gạch đầu dòng
  function buildConcisePrompt(msg) {
    if (msg.indexOf("dưới 110 từ") !== -1) {
      return msg;
    }
    return msg + "\\n\\n(Yêu cầu: trả lời tối đa 4 câu liền mạch, khoảng 85–110 từ, giọng dịu dàng gần gũi, không dùng dấu * hay gạch đầu dòng.)";
  }

  // Rút gọn lời phản hồi nếu backend vẫn trả dài quá mức
  function trimToConciseReply(replyText) {
    var cleaned = (replyText || "")
      .replace(/\\*\\*/g, "")
      .replace(/[*#]/g, "")
      .replace(/^[\\s•\\-–]+/gm, "")
      .replace(/\\n+/g, " ")
      .replace(/\\s+/g, " ")
      .trim();

    var words = cleaned.split(" ").filter(Boolean);
    if (words.length <= 135) {
      return cleaned;
    }

    var sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [cleaned];
    var acc = "";
    for (var i = 0; i < sentences.length; i++) {
      var candidate = (acc + " " + sentences[i]).trim();
      if (candidate.split(" ").length > 135) {
        break;
      }
      acc = candidate;
      if (i >= 3) break;
    }
    return acc || words.slice(0, 125).join(" ") + ".";
  }"""

new_prompt_fn = """  // Giữ câu trả lời ngắn gọn (~75–105 từ), 3–4 câu liền mạch, tự nhiên, không dấu *
  function buildConcisePrompt(msg) {
    if (msg.indexOf("dưới 105 từ") !== -1) {
      return msg;
    }
    return msg + "\\n\\n(Yêu cầu: trả lời gọn 3–4 câu liền mạch, khoảng 75–105 từ, giọng ấm áp tự nhiên, không gạch đầu dòng hay ký hiệu *.)";
  }

  // Chuẩn hóa và cắt gọn phản hồi nếu dài quá mức
  function trimToConciseReply(replyText) {
    var cleaned = (replyText || "")
      .replace(/\\*\\*/g, "")
      .replace(/[*#]/g, "")
      .replace(/^[\\s•\\-–]+/gm, "")
      .replace(/\\n+/g, " ")
      .replace(/\\s+/g, " ")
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
  }"""

assert old_prompt_fn in js, "old_prompt_fn not found"
js = js.replace(old_prompt_fn, new_prompt_fn, 1)

js = js.replace(
    '"Đưa 1 tình huống bắt nạt mạng cực ngắn kèm 3 lựa chọn A, B, C. Trả lời dưới 110 từ, không dùng dấu *."',
    '"Đưa 1 tình huống bắt nạt mạng ngắn gọn kèm 3 lựa chọn A, B, C. Trả lời dưới 105 từ, không dùng dấu *."'
)
js = js.replace(
    '"Hướng dẫn ngắn gọn cách lưu bằng chứng trước khi chặn và xử lý bắt nạt mạng qua ảnh chụp màn hình (dưới 110 từ)."',
    '"Hướng dẫn ngắn gọn cách lưu bằng chứng trước khi chặn và xử lý bắt nạt mạng qua ảnh chụp màn hình (dưới 105 từ)."'
)

with open("safenet-app.js", "w", encoding="utf-8") as f:
    f.write(js)

print("Updated safenet-app.js successfully. Length:", len(js))

