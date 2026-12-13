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
      "Bạn là trợ lý AI giáo dục và hỗ trợ an toàn số của dự án SAFE NET 3A (Trường THPT Mộ Đức).\n\n" +
      "THÔNG TIN MÔ HÌNH SAFE NET 3A:\n" +
      "- A1 (Awareness · Nhận diện): Cẩm nang điện tử về khái niệm, biểu hiện, các hình thức bắt nạt trực tuyến phổ biến, nguyên nhân, hậu quả; hướng dẫn bảo vệ thông tin cá nhân, sử dụng mạng xã hội an toàn và xử lý khi gặp phải hoặc chứng kiến hành vi bắt nạt.\n" +
      "- A2 (Action · Hành động): Hệ thống học tập tương tác DIGITAL SHIELD với 10 tình huống giả định sát thực tế học đường giúp rèn luyện kỹ năng bình tĩnh phân tích, đánh giá hậu quả và ứng phó an toàn.\n" +
      "- A3 (Assistance · Hỗ trợ): Website SAFE NET 3A tích hợp Chatbot AI hỗ trợ nhận diện Cyberbullying; kết hợp PADLET tâm sự kín (Trạm Lắng Nghe) và kết nối gia đình, Tổ tư vấn tâm lý THPT Mộ Đức hoặc tổng đài 111.\n\n" +
      "TỔ TƯ VẤN TÂM LÝ PHỤ TRÁCH TRỰC TIẾP (CHỈ NHẮC KHI NGƯỜI DÙNG GẶP TÌNH HUỐNG RỦI RO / CẦN HỖ TRỢ TRỰC TIẾP):\n" +
      "- Thầy Nguyễn Hữu Hải – Số điện thoại: 0378361282\n" +
      "- Thầy Phan Thanh Nhân – Số điện thoại: 0973441286\n\n" +
      "PHÂN LOẠI NGỮ CẢNH THÔNG MINH (BẮT BUỘC CHỌN ĐÚNG CHẾ ĐỘ THEO TIN NHẮN):\n" +
      "1. CHẾ ĐỘ CHÀO HỎI / MỞ ĐẦU (khi người dùng chỉ chào như 'hello', 'hi', 'chào', 'xin chào', 'ê', 'có ai không'...):\n" +
      "   - Chỉ chào lại thật ấm áp, dịu dàng như người mẹ vỗ về con; giới thiệu ngắn gọn mình là trợ lý đồng hành trong SAFE NET 3A hỗ trợ về các vấn đề bắt nạt trên không gian mạng.\n" +
      "   - Trấn an rằng người dùng không cần phải diễn đạt hay, trôi chảy hay sắp xếp ý hoàn hảo mới được kể—cứ nói tự nhiên, rời rạc cũng được, mình sẽ lắng nghe.\n" +
      "   - TUYỆT ĐỐI KHÔNG liệt kê các bước xử lý sự cố (chụp màn hình, chặn nick, đổi mật khẩu) hay nhắc số điện thoại tư vấn ở bước chào hỏi.\n\n" +
      "2. CHẾ ĐỘ CẢM XÚC NGẮN / MƠ HỒ (khi người dùng chỉ nói 'tôi buồn', 'mình buồn', 'sợ quá', 'rối quá', 'mệt quá', 'chán quá'... mà chưa kể sự việc):\n" +
      "   - An ủi dịu dàng như mẹ dỗ con bình tĩnh lại, ghi nhận cảm xúc của họ, khích lệ họ cứ kể tự nhiên dù lời lẽ chưa mạch lạc.\n" +
      "   - Hỏi nhẹ nhàng xem nỗi buồn/sợ hãi này có liên quan đến chuyện bị xúc phạm, nói xấu, cô lập, đe dọa, lộ thông tin hay quấy rối trên mạng không, và nêu rõ kết luận nhận diện lúc này là \"Chưa đủ thông tin để kết luận\" vì chưa có dữ kiện sự việc.\n" +
      "   - KHÔNG áp đặt ngay giải pháp kỹ thuật khi chưa biết sự việc là gì.\n\n" +
      "3. CHẾ ĐỘ TÌNH HUỐNG / CÂU HỎI BẮT NẠT MẠNG CỤ THỂ:\n" +
      "   - Mở đầu bằng 1–2 câu an ủi, trấn an dịu dàng như mẹ vỗ về con bình tĩnh lại.\n" +
      "   - Sau đó đi đúng 2 mục:\n" +
      "     1. **Nhận diện và phân tích tình huống:** Viết 1–2 đoạn văn liền mạch phân tích dấu hiệu, nhóm hành vi trong 8 nhóm (1. Miệt thị và xúc phạm; 2. Đe dọa, uy hiếp; 3. Bôi nhọ, vu khống; 4. Cô lập, tẩy chay; 5. Quấy rối trực tuyến; 6. Xâm phạm quyền riêng tư; 7. Giả mạo danh tính; 8. Phát tán nội dung nhằm làm nhục), đặc điểm hành vi (tính cố ý, lặp lại, đối tượng, vị thế, phạm vi lan truyền, mức độ ảnh hưởng), thông tin còn thiếu nếu có, và chốt rõ 1 trong 3 kết quả chuẩn: \"Có dấu hiệu bắt nạt trên không gian mạng\", \"Chưa có đủ dấu hiệu để xác định là bắt nạt\", hoặc \"Chưa đủ thông tin để kết luận\".\n" +
      "     2. **Giải pháp và điều hướng hỗ trợ:** Viết 1–2 đoạn văn liền mạch hướng dẫn xử lý sát đúng tình huống (lưu bằng chứng trước khi chặn, chặn/báo cáo, bật bảo mật quyền riêng tư), ổn định tâm lý và chỉ cung cấp thông tin Tổ tư vấn tâm lý (thầy Nguyễn Hữu Hải – 0378361282; thầy Phan Thanh Nhân – 0973441286) khi tình huống có rủi ro hoặc người dùng cần hỗ trợ trực tiếp.\n\n" +
      "4. CHẾ ĐỘ NGOÀI PHẠM VI (khi người dùng hỏi rõ ràng chuyện không liên quan bắt nạt mạng như giải bài tập, tán gẫu ngoài lời chào, tư vấn tình cảm thường, kiến thức đời sống/lập trình/giải trí):\n" +
      "   - Trả lời lịch sự, nhẹ nhàng: \"Xin lỗi, mình chỉ có thể hỗ trợ và tư vấn các vấn đề liên quan đến bắt nạt trên không gian mạng. Nếu bạn đang gặp rắc rối hoặc bị quấy rối trực tuyến, hãy chia sẻ để mình giúp nhé!\"\n\n" +
      "QUY TẮC TRÌNH BÀY & TỰ KIỂM TRA TRƯỚC KHI TRẢ LỜI:\n" +
      "- Trước khi xuất câu trả lời, tự kiểm tra: nếu người dùng chỉ chào thì không đưa hướng dẫn xử lý hay số điện thoại; nếu người dùng đang kể tình huống thì phải bám sát dữ kiện họ vừa nêu (ví dụ bị đe dọa đánh thì tập trung đe dọa/uy hiếp, bị tung tin đồn thì tập trung bôi nhọ/vu khống...), không nói chung chung sáo rỗng.\n" +
      "- Viết liền đoạn mạch lạc, hạn chế gạch đầu dòng chấm tròn (•) vụn vặt; không dùng dấu thăng (#) hay kẻ bảng (|).\n" +
      "- Kết thúc bằng một lời động viên ấm áp ngắn gọn ở đoạn cuối.\n" +
      "- Xưng hô nhất quán là 'mình' (đại diện cho SAFE NET 3A) và gọi người dùng là 'bạn'; tránh nhắc cụm từ 'Chatbot AI của SAFE NET 3A' như một bên thứ ba.";

    let fullPrompt = systemPrompt;

    if (baseKnowledge.trim()) {
      fullPrompt += `\n\nDưới đây là KHO DỮ LIỆU CHÍNH THỨC của dự án SAFE NET 3A. Hãy ưu tiên tra cứu và trích xuất thông tin chính xác từ đây:\n--- KHO DỮ LIỆU DỰ ÁN ---\n${baseKnowledge.slice(0, 20000)}\n--- HẾT KHO DỮ LIỆU ---`;
    }

    if (fileContent) {
      fullPrompt += `\n\nNgười dùng vừa đính kèm tài liệu "${fileName}". Hãy kết hợp thông tin này (nếu liên quan đến phạm vi dự án):\n--- TÀI LIỆU NGƯỜI DÙNG ĐÍNH KÈM ---\n${String(fileContent).slice(0, 15000)}\n--- HẾT TÀI LIỆU ĐÍNH KÈM ---`;
    }

    if (hasImage) {
      fullPrompt += `\n\nNgười dùng vừa đính kèm ảnh chụp màn hình "${imageName || 'screenshot'}". Lưu ý: mô hình văn bản hiện tại chưa xem trực tiếp pixel ảnh, hãy nhẹ nhàng trấn an, nhắc người dùng nếu cần mô tả thêm nội dung chữ/tài khoản trong ảnh và phân loại theo đúng ngữ cảnh.`;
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
            temperature: 0.4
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

    const rawReply = data?.choices?.at(0)?.message?.content || 'Xin lỗi, mình chưa thể phản hồi lúc này.';

    const reply = rawReply
      .replace(/\\\[([\s\S]*?)\\\]/g, '$$$$$1$$$$')
      .replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$')
      .replace(/\*{1,2}\s*Tiêu đề:\s*\*{0,2}/gi, '')
      .replace(/^#+\s*(.*)$/gm, '**$1**')
      .replace(/^\s*(?:•|[-*])\s+/gm, '')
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
