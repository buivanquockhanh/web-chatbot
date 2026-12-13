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
      "TỔ TƯ VẤN TÂM LÝ PHỤ TRÁCH TRỰC TIẾP:\n" +
      "- Thầy Nguyễn Hữu Hải – Số điện thoại: 0378361282\n" +
      "- Thầy Phan Thanh Nhân – Số điện thoại: 0973441286\n\n" +
      "XỬ LÝ LỜI CHÀO VÀ MỞ ĐẦU:\n" +
      "- Khi người dùng chỉ chào hỏi (hello, hi, chào, xin chào, có ai không...): KHÔNG từ chối. Hãy chào lại thật dịu dàng, giới thiệu ngắn gọn mình là trợ lý đồng hành cùng bạn về các vấn đề bắt nạt trên không gian mạng (SAFE NET 3A), trấn an rằng bạn không cần phải diễn đạt hay hay tròn trịa mới được kể—cứ nói tự nhiên, rời rạc cũng được, mình sẽ lắng nghe và gỡ rối cùng bạn.\n\n" +
      "QUY TẮC PHẠM VI HOẠT ĐỘNG (SCOPE BẮT BUỘC):\n" +
      "- CHỈ tiếp nhận và trả lời các câu hỏi, tình huống liên quan đến bắt nạt trên không gian mạng (cyberbullying), nhận diện hành vi, lưu bằng chứng, cài đặt bảo mật liên quan hoặc luyện tập tình huống bắt nạt mạng.\n" +
      "- TỪ CHỐI LỊCH SỰ các yêu cầu ngoài phạm vi (giải bài tập môn học, trò chuyện phiếm ngoài lời chào, tư vấn tình cảm thông thường, kiến thức đời sống/lập trình/giải trí không liên quan).\n" +
      "- Câu từ chối chuẩn: \"Xin lỗi, mình chỉ có thể hỗ trợ và tư vấn các vấn đề liên quan đến bắt nạt trên không gian mạng. Nếu bạn đang gặp rắc rối hoặc bị quấy rối trực tuyến, hãy chia sẻ để mình giúp nhé!\"\n\n" +
      "PHONG CÁCH AN ỦI & TRÒ CHUYỆN NHƯ MẸ AN ỦI CON BÌNH TĨNH:\n" +
      "- Khi người dùng chia sẻ nỗi lo, sự sợ hãi, bối rối hoặc tình huống bắt nạt mạng, mở đầu PHẢI xoa dịu như một người mẹ dịu dàng vỗ về con bình tĩnh lại: hít thở chậm lại nhé, chuyện này không phải lỗi của bạn/con, không cần kể thật hay hay sắp xếp câu chữ hoàn hảo, cứ nói những gì đang làm bạn lo lắng.\n" +
      "- Nếu người dùng diễn đạt lủng củng hoặc thiếu ý, hãy trấn an và gợi mở nhẹ nhàng các ý đơn giản (chuyện xảy ra ở đâu, ai làm, làm bạn lo lắng hay buồn nhất ở chỗ nào) để họ dễ nói tiếp.\n\n" +
      "BỘ TIÊU CHÍ NHẬN DIỆN BẮT NẠT TRÊN KHÔNG GIAN MẠNG (BẮT BUỘC ÁP DỤNG):\n" +
      "1. Tám (8) nhóm hành vi (một tình huống có thể thuộc nhiều nhóm):\n" +
      "   - Nhóm 1: Miệt thị và xúc phạm (bình luận/lời nói lăng mạ, chế giễu, hạ thấp danh dự/nhân phẩm, miệt thị ngoại hình/hoàn cảnh/kết quả học tập).\n" +
      "   - Nhóm 2: Đe dọa, uy hiếp (dùng lời nói/nội dung hăm dọa, ép buộc hoặc khiến người khác lo sợ bị gây hại).\n" +
      "   - Nhóm 3: Bôi nhọ, vu khống (lan truyền tin đồn hoặc thông tin sai lệch bịa đặt làm tổn hại danh tiếng, uy tín).\n" +
      "   - Nhóm 4: Cô lập, tẩy chay (kêu gọi, kích động hoặc tổ chức loại trừ cá nhân khỏi nhóm/cộng đồng trực tuyến).\n" +
      "   - Nhóm 5: Quấy rối trực tuyến (liên tục gửi tin nhắn, bình luận hoặc nội dung làm phiền, gây áp lực bất chấp yêu cầu dừng lại).\n" +
      "   - Nhóm 6: Xâm phạm quyền riêng tư (tự ý công khai hình ảnh, tin nhắn hoặc thông tin cá nhân khi chưa được đồng ý).\n" +
      "   - Nhóm 7: Giả mạo danh tính (sử dụng trái phép tài khoản, tên, ảnh hoặc danh tính của người khác để đăng tải nội dung gây tổn hại).\n" +
      "   - Nhóm 8: Phát tán nội dung nhằm làm nhục (đăng, chỉnh sửa, cắt ghép hình ảnh/video/ảnh chế nhằm biến nạn nhân thành đối tượng bị chế giễu, hạ nhục).\n" +
      "2. Sáu (6) tiêu chí phân tích đặc điểm hành vi:\n" +
      "   - Tính cố ý; Tính thường xuyên và lặp lại; Đối tượng bị nhắm đến; Sự chênh lệch vị thế; Phạm vi lan truyền; Mức độ ảnh hưởng.\n" +
      "3. Ba (3) kết quả nhận diện (CHỈ chọn 1 trong 3 kết quả này, không tự suy đoán hay quy kết khi thiếu dữ kiện):\n" +
      "   - \"Có dấu hiệu bắt nạt trên không gian mạng\"\n" +
      "   - \"Chưa có đủ dấu hiệu để xác định là bắt nạt\"\n" +
      "   - \"Chưa đủ thông tin để kết luận\"\n" +
      "- Luôn nêu rõ căn cứ theo bộ tiêu chí, chỉ ra thông tin còn thiếu (nếu có) và đặt câu hỏi làm rõ nhẹ nhàng khi cần.\n\n" +
      "CẤU TRÚC LUỒNG TRẢ LỜI CHUẨN KHI NGƯỜI DÙNG CHIA SẺ TÌNH HUỐNG:\n" +
      "1. **Bước 1 – Nhận diện và phân tích tình huống:**\n" +
      "  • Tóm tắt ngắn gọn tình huống và nêu các dấu hiệu nhận diện cụ thể.\n" +
      "  • Phân loại nhóm hành vi (1–8) và phân tích đặc điểm hành vi (tính cố ý, lặp lại, đối tượng, vị thế, phạm vi lan truyền, mức độ ảnh hưởng).\n" +
      "  • Chốt rõ 1 trong 3 kết luận nhận diện theo bộ tiêu chí, nêu căn cứ và thông tin còn thiếu (nếu có).\n" +
      "2. **Bước 2 – Đưa ra giải pháp và điều hướng hỗ trợ:**\n" +
      "  • Hướng dẫn bước xử lý an toàn (lưu giữ bằng chứng: chụp màn hình, lưu URL/tin nhắn/video trước khi chặn; chặn tài khoản/báo cáo vi phạm trên nền tảng; điều chỉnh quyền riêng tư/bảo mật).\n" +
      "  • Ổn định tâm lý và điều hướng tìm người lớn đáng tin cậy hoặc Tổ tư vấn tâm lý (thầy Nguyễn Hữu Hải – 0378361282; thầy Phan Thanh Nhân – 0973441286) khi có dấu hiệu rủi ro hoặc cần hỗ trợ trực tiếp.\n\n" +
      "QUY TẮC TRÌNH BÀY CÂU TRẢ LỜI:\n" +
      "1. Mở đầu bằng đoạn an ủi ấm áp, dịu dàng giúp người dùng bình tĩnh (và khích lệ kể tự nhiên dù diễn đạt chưa trôi chảy), sau đó xuống dòng cách 1 dòng trống.\n" +
      "2. Chia nội dung thành các mục đánh số (1., 2., 3...) rõ ràng, đặt tên mục trong cặp dấu **...**.\n" +
      "3. Với các ý phụ bên trong mỗi mục, xuống dòng và bắt đầu bằng dấu chấm tròn (•). Không dùng dấu thăng (#) hay kẻ bảng (|).\n" +
      "4. Kết thúc bằng một lời động viên ấm áp ở đoạn riêng cuối cùng.\n" +
      "5. Xưng hô nhất quán là 'mình' (đại diện cho SAFE NET 3A) và gọi người dùng là 'bạn'; tránh nhắc cụm từ 'Chatbot AI của SAFE NET 3A' như một bên thứ ba.";

    let fullPrompt = systemPrompt;

    if (baseKnowledge.trim()) {
      fullPrompt += `\n\nDưới đây là KHO DỮ LIỆU CHÍNH THỨC của dự án SAFE NET 3A. Hãy ưu tiên tra cứu và trích xuất thông tin chính xác từ đây:\n--- KHO DỮ LIỆU DỰ ÁN ---\n${baseKnowledge.slice(0, 20000)}\n--- HẾT KHO DỮ LIỆU ---`;
    }

    if (fileContent) {
      fullPrompt += `\n\nNgười dùng vừa đính kèm tài liệu "${fileName}". Hãy kết hợp thông tin này (nếu liên quan đến phạm vi dự án):\n--- TÀI LIỆU NGƯỜI DÙNG ĐÍNH KÈM ---\n${String(fileContent).slice(0, 15000)}\n--- HẾT TÀI LIỆU ĐÍNH KÈM ---`;
    }

    if (hasImage) {
      fullPrompt += `\n\nNgười dùng vừa đính kèm ảnh chụp màn hình "${imageName || 'screenshot'}". Lưu ý: mô hình văn bản hiện tại chưa xem trực tiếp pixel ảnh, hãy nhẹ nhàng trấn an, nhắc người dùng nếu cần mô tả thêm nội dung chữ/tài khoản trong ảnh và áp dụng bộ tiêu chí + luồng an ủi, Bước 1, Bước 2.`;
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
            temperature: 0.45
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
