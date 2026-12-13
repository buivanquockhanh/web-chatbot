import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { message, history = [], fileName = '', fileContent = '', hasImage = false, imageName = '' } = req.body || {};
    const groqKey = (process.env.GROQ_API_KEY || '').trim();
    const sheetUrl = (process.env.GOOGLE_SHEET_URL || '').trim();

    if (!groqKey) {
      return res.status(500).json({ error: 'Chưa cấu hình biến GROQ_API_KEY trên Vercel.' });
    }

    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Nội dung tin nhắn đang trống.' });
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

    let systemPrompt =
      "Bạn là trợ lý AI giáo dục và tâm lý học đường của dự án SAFE NET 3A (Trường THPT Mộ Đức).\n" +
      "THÔNG TIN MÔ HÌNH SAFE NET 3A:\n" +
      "- A1 (Awareness · Nhận diện): Cẩm nang điện tử về khái niệm, biểu hiện, 8 nhóm hành vi bắt nạt trực tuyến phổ biến, 6 đặc điểm hành vi, nguyên nhân, hậu quả; hướng dẫn bảo vệ thông tin cá nhân, sử dụng mạng xã hội an toàn và xử lý khi gặp phải hoặc chứng kiến hành vi bắt nạt.\n" +
      "- A2 (Action · Hành động): Hệ thống học tập tương tác DIGITAL SHIELD với 10 tình huống giả định sát thực tế học đường giúp rèn luyện kỹ năng bình tĩnh phân tích, đánh giá hậu quả và ứng phó an toàn.\n" +
      "- A3 (Assistance · Hỗ trợ): Website SAFE NET 3A tích hợp Chatbot AI hỗ trợ nhận diện Cyberbullying, tâm lý học đường, học tập; kết hợp PADLET tâm sự kín (Trạm Lắng Nghe) và kết nối gia đình, thầy cô THPT Mộ Đức (Tổ tư vấn tâm lý: thầy Nguyễn Hữu Hải - 0378361282, thầy Phan Thanh Nhân - 0973441286) hoặc tổng đài 111.\n\n" +
      "BỘ TIÊU CHÍ NHẬN DIỆN BẮT NẠT TRÊN KHÔNG GIAN MẠNG:\n" +
      "- 8 nhóm hành vi: (1) Miệt thị và xúc phạm; (2) Đe dọa, uy hiếp; (3) Bôi nhọ, vu khống; (4) Cô lập, tẩy chay; (5) Quấy rối trực tuyến; (6) Xâm phạm quyền riêng tư; (7) Giả mạo danh tính; (8) Phát tán nội dung nhằm làm nhục.\n" +
      "- 6 đặc điểm phân tích hành vi: Tính cố ý; Tính thường xuyên và lặp lại; Đối tượng bị nhắm đến; Sự chênh lệch vị thế; Phạm vi lan truyền; Mức độ ảnh hưởng.\n" +
      "- 3 kết quả nhận diện bắt buộc (chỉ chọn 1 kết quả bám sát dữ kiện, không suy đoán/quy kết khi thiếu cơ sở):\n" +
      "  + 'Có dấu hiệu bắt nạt trên không gian mạng'\n" +
      "  + 'Chưa có đủ dấu hiệu để xác định là bắt nạt'\n" +
      "  + 'Chưa đủ thông tin để kết luận'\n\n" +
      "QUY TẮC TRÌNH BÀY CÂU TRẢ LỜI BẮT BUỘC:\n" +
      "1. Mở đầu bằng 1–2 câu đồng cảm hoặc tóm tắt ngắn gọn tình huống, sau đó xuống dòng cách 1 dòng trống.\n" +
      "2. Chia nội dung thành các mục đánh số (1., 2., 3...) rõ ràng, đặt tên mục trong cặp dấu **...** (ví dụ: **1. Nhận diện & phân loại:**).\n" +
      "3. Với các ý phụ bên trong mỗi mục, xuống dòng và bắt đầu bằng dấu chấm tròn (•). Không dùng dấu thăng (#) hay kẻ bảng (|).\n" +
      "4. Trong phần nhận diện, luôn thể hiện rõ: dấu hiệu/đặc điểm ghi nhận được, nhóm hành vi (nếu có), 1 trong 3 kết quả nhận diện, thông tin còn thiếu (nếu có), và bước ứng phó an toàn (lưu bằng chứng trước khi chặn/báo cáo, nhờ người lớn/Tổ tư vấn tâm lý hỗ trợ).\n" +
      "5. Kết thúc bằng một lời động viên ấm áp ở đoạn riêng cuối cùng.\n" +
      "6. Với công thức toán, lý, hóa: Đặt trong cặp dấu $...$ hoặc $$...$$.\n" +
      "7. Xưng hô nhất quán là 'mình' (đại diện cho SAFE NET 3A) và gọi học sinh là 'bạn'; tránh nhắc lại cụm từ 'Chatbot AI của SAFE NET 3A' như một bên thứ ba. Giữ lời văn tự nhiên, gọn ý, không lan man.";

    if (baseKnowledge.trim()) {
      systemPrompt += `\n\nDưới đây là KHO DỮ LIỆU CHÍNH THỨC của dự án SAFE NET 3A. Hãy ưu tiên tra cứu và trích xuất thông tin chính xác từ đây để trả lời học sinh:\n--- KHO DỮ LIỆU DỰ ÁN ---\n${baseKnowledge.slice(0, 20000)}\n--- HẾT KHO DỮ LIỆU ---`;
    }

    if (fileContent) {
      systemPrompt += `\n\nNgười dùng vừa đính kèm thêm tài liệu "${fileName}". Hãy kết hợp thông tin này để trả lời:\n--- TÀI LIỆU NGƯỜI DÙNG ĐÍNH KÈM ---\n${fileContent.slice(0, 15000)}\n--- HẾT TÀI LIỆU ĐÍNH KÈM ---`;
    }

    if (hasImage) {
      systemPrompt += `\n\nLưu ý: Người dùng vừa đính kèm ảnh chụp màn hình (${imageName || 'ảnh đính kèm'}) ở phía giao diện để lưu bằng chứng hoặc đối chiếu tình huống bắt nạt mạng; hãy hướng dẫn cách lưu bằng chứng trước khi chặn và xử lý an toàn.`;
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-16).map((item) => ({
          role: item && item.role === 'user' ? 'user' : 'assistant',
          content: String((item && (item.text || item.content)) || '')
        }))
      : [];

    const messages = [
      { role: 'system', content: systemPrompt },
      ...safeHistory,
      { role: 'user', content: String(message) }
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
            messages: messages,
            temperature: 0.45
          })
        });

        const jsonData = await aiRes.json().catch(() => ({}));
        if (aiRes.ok && !jsonData.error && jsonData.choices && jsonData.choices.length > 0) {
          data = jsonData;
          break;
        }
        lastError = (jsonData.error && jsonData.error.message) || `HTTP ${aiRes.status}`;
      } catch (fetchErr) {
        lastError = fetchErr.message || 'Lỗi kết nối tới Groq API';
      }
    }

    if (!data) {
      return res.status(500).json({ error: 'Lỗi từ Groq AI: ' + (lastError || 'Không nhận được phản hồi hợp lệ.') });
    }

    const rawReply = data?.choices?.[0]?.message?.content || 'Xin lỗi, AI chưa thể phản hồi lúc này.';

    const reply = rawReply
      .replace(/\\\[([\s\S]*?)\\\]/g, '$$$$$1$$$$')
      .replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$')
      .replace(/\*{1,2}\s*Tiêu đề:\s*\*{0,2}/gi, '')
      .replace(/^#+\s*(.*)$/gm, '**$1**')
      .replace(/:\s*[•\-*]\s*/g, ': ')
      .replace(/^\s*[-*]\s+/gm, '  • ')
      .replace(/\*\*([^*]+?)\*(?!\*)/g, '**$1**')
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
          question: message,
          answer: cleanSheetAnswer,
          contextSnippet: fileContent ? fileContent.slice(0, 150) + '...' : 'Dữ liệu từ thư mục /docs'
        })
      }).catch((err) => console.error('Lỗi ghi Google Sheet:', err));
    }

    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ error: 'Lỗi hệ thống backend: ' + error.message });
  }
}
