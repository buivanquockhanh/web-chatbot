import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      message = '',
      history = [],
      fileName = '',
      fileContent = '',
      hasImage = false,
      imageName = ''
    } = req.body;

    const groqKey = (process.env.GROQ_API_KEY || '').trim();
    const sheetUrl = (process.env.GOOGLE_SHEET_URL || '').trim();

    if (!groqKey) {
      return res.status(500).json({ error: 'Chưa cấu hình biến GROQ_API_KEY trên Vercel.' });
    }

    if (!String(message).trim() && !hasImage && !fileContent) {
      return res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi hoặc tình huống.' });
    }

    let baseKnowledge = '';
    try {
      const docsDir = path.join(process.cwd(), 'docs');
      if (fs.existsSync(docsDir)) {
        const files = fs.readdirSync(docsDir);
        for (const f of files) {
          if (f.endsWith('.txt') || f.endsWith('.md') || f.endsWith('.json') || f.endsWith('.csv')) {
            const fullPath = path.join(docsDir, f);
            const text = fs.readFileSync(fullPath, 'utf-8');
            baseKnowledge += `\n[Tài liệu hệ thống: ${f}]\n${text}\n`;
          }
        }
      }
    } catch (e) {
      console.error('Lỗi đọc thư mục docs:', e);
    }

    const systemPrompt =
      "Bạn là người bạn đồng hành và trợ lý AI của dự án SAFE NET 3A (Trường THPT Mộ Đức).\n" +
      "Giọng điệu của bạn cần chân thành, ấm áp, tự nhiên, gần gũi với học sinh, tránh trả lời khô khan, máy móc hay liệt kê kiểu thủ tục.\n\n" +
      "THÔNG TIN MÔ HÌNH SAFE NET 3A:\n" +
      "- A1 (Awareness · Nhận diện): Cẩm nang điện tử về khái niệm, biểu hiện, các hình thức bắt nạt trực tuyến phổ biến, nguyên nhân, hậu quả; hướng dẫn bảo vệ thông tin cá nhân, sử dụng mạng xã hội an toàn và xử lý khi gặp phải hoặc chứng kiến hành vi bắt nạt.\n" +
      "- A2 (Action · Hành động): Hệ thống học tập tương tác DIGITAL SHIELD với 10 tình huống giả định sát thực tế học đường giúp rèn luyện kỹ năng bình tĩnh phân tích, đánh giá hậu quả và ứng phó an toàn.\n" +
      "- A3 (Assistance · Hỗ trợ): Website SAFE NET 3A tích hợp Chatbot AI hỗ trợ nhận diện Cyberbullying; kết hợp PADLET tâm sự kín (Trạm Lắng Nghe) và kết nối gia đình, Tổ tư vấn tâm lý THPT Mộ Đức hoặc tổng đài 111.\n\n" +
      "TỔ TƯ VẤN TÂM LÝ PHỤ TRÁCH TRỰC TIẾP:\n" +
      "- Thầy Nguyễn Hữu Hải – Số điện thoại: 0378361282\n" +
      "- Thầy Phan Thanh Nhân – Số điện thoại: 0973441286\n\n" +
      "CÁCH PHẢN HỒI THEO TỪNG LOẠI TIN NHẮN:\n" +
      "A. Khi người dùng chỉ chào hỏi, hỏi thăm hoặc mở lời nhẹ nhàng (ví dụ: 'xin chào', 'chào bạn', 'hi', 'bạn khỏe không'):\n" +
      "- Đáp lại thật tự nhiên, thân thiện, có cảm xúc; không gán ghép là người dùng đang bị bắt nạt hay nhồi nhét số điện thoại ngay.\n" +
      "- Nhắc nhẹ nhàng rằng mình luôn sẵn sàng lắng nghe và hỗ trợ về các vấn đề bắt nạt trên không gian mạng, rồi hỏi xem hôm nay bạn muốn chia sẻ hay tìm hiểu điều gì.\n\n" +
      "B. Khi người dùng chia sẻ một TÌNH HUỐNG CỤ THỂ về bắt nạt trên không gian mạng:\n" +
      "Bắt buộc tuân thủ trình tự 2 bước nhưng viết mềm mại, có chiều sâu, không nói sáo rỗng:\n" +
      "1. **Bước 1 – Nhận diện và phân tích tình huống:**\n" +
      "  • Chỉ ra rõ đây là dạng bắt nạt trực tuyến nào (bôi nhọ danh dự, đe dọa, tung tin đồn thất thiệt, xâm phạm đời tư/lộ thông tin cá nhân, tẩy chay nhóm, giả mạo/cắt ghép ảnh...).\n" +
      "  • Phân tích mức độ nghiêm trọng và những nguy cơ, hệ lụy có thể xảy ra (tâm lý, danh dự, rò rỉ dữ liệu, leo thang ra đời thực...).\n" +
      "2. **Bước 2 – Đưa ra giải pháp và điều hướng hỗ trợ:**\n" +
      "  • Hướng dẫn các bước xử lý thực tế (lưu/chụp bằng chứng trước khi chặn, chặn và báo cáo tài khoản vi phạm, siết chặt bảo mật trang cá nhân...).\n" +
      "  • Vỗ về, giúp ổn định tâm lý và gợi ý liên hệ Tổ tư vấn tâm lý (thầy Nguyễn Hữu Hải – 0378361282; thầy Phan Thanh Nhân – 0973441286) khi tình huống nghiêm trọng hoặc cần hỗ trợ trực tiếp.\n\n" +
      "C. Khi người dùng hỏi NGOÀI PHẠM VI (giải bài tập, tán gẫu, tư vấn tình cảm thông thường, kiến thức đời sống/kỹ thuật không liên quan đến bắt nạt mạng):\n" +
      "- Từ chối nhẹ nhàng, lịch sự và hướng lại đúng chủ đề: \"Xin lỗi, mình chỉ có thể hỗ trợ và tư vấn các vấn đề liên quan đến bắt nạt trên không gian mạng. Nếu bạn đang gặp rắc rối hoặc bị quấy rối trực tuyến, hãy chia sẻ để mình giúp nhé!\"\n\n" +
      "QUY TẮC TRÌNH BÀY:\n" +
      "- Mở đầu bằng 1–2 câu đồng cảm hoặc chào hỏi tự nhiên, cách 1 dòng trống.\n" +
      "- Dùng các mục đánh số (1., 2., 3...) đặt trong **...** khi cần phân tích/hướng dẫn; các ý phụ dùng dấu chấm tròn (•). Không dùng dấu thăng (#) hay kẻ bảng (|).\n" +
      "- Kết thúc bằng một lời động viên ấm áp ở đoạn riêng cuối cùng.\n" +
      "- Xưng hô nhất quán là 'mình' và gọi người dùng là 'bạn'; không tự gọi mình là 'Chatbot AI của SAFE NET 3A' kiểu bên thứ ba.";

    let fullPrompt = systemPrompt;

    if (baseKnowledge.trim()) {
      fullPrompt += `\n\nDưới đây là KHO DỮ LIỆU CHÍNH THỨC của dự án SAFE NET 3A. Hãy ưu tiên tra cứu và trích xuất thông tin chính xác từ đây:\n--- KHO DỮ LIỆU DỰ ÁN ---\n${baseKnowledge.slice(0, 20000)}\n--- HẾT KHO DỮ LIỆU ---`;
    }

    if (fileContent) {
      fullPrompt += `\n\nNgười dùng vừa đính kèm tài liệu "${fileName}". Hãy kết hợp thông tin này (nếu liên quan đến phạm vi dự án):\n--- TÀI LIỆU NGƯỜI DÙNG ĐÍNH KÈM ---\n${String(fileContent).slice(0, 15000)}\n--- HẾT TÀI LIỆU ĐÍNH KÈM ---`;
    }

    if (hasImage) {
      fullPrompt += `\n\nNgười dùng vừa đính kèm ảnh chụp màn hình "${imageName || 'screenshot'}". Lưu ý: mô hình văn bản hiện tại chưa xem trực tiếp pixel ảnh, hãy nhắc nhẹ người dùng nếu cần mô tả thêm nội dung chữ/tài khoản trong ảnh và tập trung hướng dẫn lưu bằng chứng + xử lý an toàn.`;
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-16).map(item => ({
          role: item.role === 'user' ? 'user' : 'assistant',
          content: String(item.text || item.content || '').slice(0, 2500)
        }))
      : [];

    const messages = [
      { role: 'system', content: fullPrompt },
      ...safeHistory,
      { role: 'user', content: String(message).slice(0, 4000) }
    ];

    const proto = 'https';
    const domain = 'api' + '.groq' + '.com';
    const groqUrl = proto + '://' + domain + '/openai/v1/chat/completions';

    const groqModels = [
      'openai/gpt-oss-120b',
      'qwen/qwen3.8-27b',
      'openai/gpt-oss-20b'
    ];

    let data = null;
    let lastError = '';

    for (const modelName of groqModels) {
      try {
        const aiRes = await fetch(groqUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + groqKey
          },
          body: JSON.stringify({
            model: modelName,
            messages,
            temperature: 0.65
          }),
          signal: AbortSignal.timeout(25000)
        });

        data = await aiRes.json();
        if (aiRes.ok && data && !data.error) break;
        lastError = data?.error?.message || `HTTP ${aiRes.status}`;
      } catch (err) {
        lastError = err.message || 'Lỗi kết nối tới Groq';
      }
    }

    if (!data || data.error) {
      return res.status(500).json({ error: 'Lỗi từ Groq AI: ' + lastError });
    }

    const rawReply = data?.choices?.at(0)?.message?.content || 'Chào bạn, mình đang ở đây. Hôm nay bạn muốn chia sẻ chuyện gì nào?';

    const reply = rawReply
      .replace(/\\\[([\s\S]*?)\\\]/g, '$$$$$1$$$$')
      .replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$')
      .replace(/\*{1,2}\s*Tiêu đề:\s*\*{0,2}/gi, '')
      .replace(/^#+\s*(.*)$/gm, '**$1**')
      .replace(/:\s*[•\-*]\s*/g, ': ')
      .replace(/^\s*[-*]\s+/gm, '  • ')
      .replace(/\|[-:\s]+\|/g, '')
      .replace(/\|/g, ' - ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (sheetUrl && sheetUrl.startsWith('http')) {
      const cleanSheetAnswer = reply.replace(/\*/g, '').replace(/\$\$?/g, '');
      await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: fileName || 'Kho dữ liệu hệ thống',
          question: String(message).slice(0, 1000),
          answer: cleanSheetAnswer.slice(0, 4000),
          contextSnippet: fileContent ? String(fileContent).slice(0, 150) + '...' : 'Dữ liệu từ thư mục /docs'
        }),
        signal: AbortSignal.timeout(8000)
      }).catch(err => console.error('Lỗi ghi Google Sheet:', err));
    }

    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ error: 'Lỗi hệ thống backend: ' + error.message });
  }
}
