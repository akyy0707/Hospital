using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Data;

/// <summary>
/// Tin tức và bài viết sức khỏe mẫu (chạy khi Seed:SampleData).
/// Chỉ thêm bài chưa có theo slug, không ghi đè bài admin đã sửa.
/// Tác giả là tài khoản ADMIN đầu tiên; không có admin thì bỏ qua.
/// </summary>
public static partial class DbSeeder
{
    private sealed record SeedPost(
        string Slug,
        string Title,
        string Category,
        string Summary,
        string Content,
        int DaysAgo,
        bool Published = true);

    private const string MedicalDisclaimer =
        "\n\nLưu ý: Bài viết mang tính tham khảo, không thay thế chẩn đoán và chỉ định điều trị của bác sĩ. " +
        "Khi có dấu hiệu bất thường, hãy đặt lịch khám hoặc đến cơ sở y tế gần nhất.";

    private static async Task SeedContentAsync(HospitalDbContext context, bool includeBatch)
    {
        var newsSlugs = await context.News.Select(x => x.Slug).ToListAsync();
        var allNews = includeBatch
            ? SampleNews.Concat(CreateSampleBatchPosts("tin-tuc")).ToArray()
            : SampleNews;
        var missingNews = allNews.Where(p => !newsSlugs.Contains(p.Slug)).ToArray();
        var articleSlugs = await context.HealthArticles.Select(x => x.Slug).ToListAsync();
        var allArticles = includeBatch
            ? SampleArticles.Concat(CreateSampleBatchPosts("bai-viet")).ToArray()
            : SampleArticles;
        var missingArticles = allArticles.Where(p => !articleSlugs.Contains(p.Slug)).ToArray();
        if (missingNews.Length == 0 && missingArticles.Length == 0)
            return;

        var authorId = await context.UserRoles
            .Where(x => x.Role.RoleName == "ADMIN" && x.User.IsActive)
            .OrderBy(x => x.UserId)
            .Select(x => (int?)x.UserId)
            .FirstOrDefaultAsync();
        if (authorId == null)
            throw new InvalidOperationException(
                "Không thể seed tin tức và bài viết mẫu vì không có tài khoản ADMIN đang hoạt động.");

        var now = DateTime.Now;

        foreach (var post in missingNews)
        {
            var publishedAt = now.AddDays(-post.DaysAgo);
            context.News.Add(new News
            {
                Slug = post.Slug,
                Title = post.Title,
                Category = post.Category,
                Summary = post.Summary,
                Content = post.Content,
                AuthorId = authorId.Value,
                IsPublished = post.Published,
                PublishedAt = post.Published ? publishedAt : null,
                CreatedAt = publishedAt
            });
        }

        foreach (var post in missingArticles)
        {
            var publishedAt = now.AddDays(-post.DaysAgo);
            context.HealthArticles.Add(new HealthArticle
            {
                Slug = post.Slug,
                Title = post.Title,
                Category = post.Category,
                Summary = post.Summary,
                Content = post.Content + MedicalDisclaimer,
                AuthorId = authorId.Value,
                IsPublished = post.Published,
                PublishedAt = post.Published ? publishedAt : null,
                CreatedAt = publishedAt
            });
        }

        await context.SaveChangesAsync();
    }

    private static IEnumerable<SeedPost> CreateSampleBatchPosts(string kind) =>
        Enumerable.Range(1, 30).Select(index =>
        {
            var isNews = kind == "tin-tuc";
            var title = isNews
                ? $"Tin tức mẫu {index:D3}"
                : $"Bài viết sức khỏe mẫu {index:D3}";
            return new SeedPost(
                $"du-lieu-mau-{kind}-{index:D3}",
                title,
                "Dữ liệu mẫu",
                $"{title} chỉ dùng để kiểm thử các màn hình quản lý nội dung.",
                $"{title}. Đây là nội dung giữ chỗ, chưa được biên tập và không được dùng làm thông tin y tế.",
                index,
                Published: false);
        });

    // =========================================================
    // TIN TỨC (danh mục khớp với frontend: Tin tức, Sự kiện, Góc người bệnh, Công tác xã hội)
    // =========================================================

    private static readonly SeedPost[] SampleNews =
    [
        new(
            "dat-lich-va-check-in-bang-ma-qr",
            "HealHub triển khai đặt lịch khám và check-in bằng mã QR",
            "Tin tức",
            "Người bệnh có thể chọn bác sĩ, khung giờ khám trên website và check-in tại phòng khám chỉ bằng một mã QR, giảm thời gian chờ tại quầy tiếp đón.",
            """
            Từ tháng này, bệnh viện chính thức đưa vào sử dụng tính năng đặt lịch khám trực tuyến và check-in bằng mã QR trên hệ thống HealHub.

            Cách sử dụng:
            1. Đăng nhập tài khoản bệnh nhân, vào mục Đặt lịch khám.
            2. Chọn chuyên khoa, bác sĩ và khung giờ còn trống. Có thể dùng chức năng "Đặt lịch tự động" để hệ thống chọn giờ sớm nhất.
            3. Sau khi lịch được xác nhận, mở chi tiết lịch hẹn và bấm "Tạo mã QR".
            4. Đến phòng khám đúng giờ, đưa mã QR cho bác sĩ hoặc lễ tân quét để check-in.

            Mã QR có hiệu lực trong 24 giờ và chỉ dùng cho đúng lịch hẹn đã đặt. Người bệnh không dùng điện thoại vẫn có thể check-in trực tiếp tại quầy lễ tân.
            """,
            2),
        new(
            "thanh-toan-chuyen-khoan-qr-vien-phi",
            "Thanh toán viện phí bằng chuyển khoản QR, nhận thuốc ngay sau khi thanh toán",
            "Tin tức",
            "Sau khi bác sĩ kết thúc lượt khám, người bệnh đưa mã thanh toán cho thu ngân và có thể trả tiền mặt hoặc quét mã QR chuyển khoản. Hệ thống tự xác nhận khi tiền về.",
            """
            Nhằm giảm thời gian xếp hàng, bệnh viện áp dụng quy trình thanh toán mới:

            - Khi bác sĩ kết thúc lượt khám, hóa đơn gồm phí dịch vụ và tiền thuốc theo đơn được lập tự động. Lượt khám không kê đơn chỉ có phí dịch vụ.
            - Người bệnh mở mục Hóa đơn trên tài khoản để xem chi tiết và lấy mã thanh toán.
            - Tại quầy thu ngân, người bệnh đưa mã để thu ngân quét, sau đó chọn trả tiền mặt hoặc chuyển khoản bằng mã QR ngân hàng.
            - Khi chuyển khoản, hóa đơn tự chuyển sang trạng thái "Đã thanh toán" ngay khi tiền về tài khoản bệnh viện.
            - Sau khi thanh toán đủ, người bệnh xuống nhà thuốc để nhận thuốc. Nếu nhà thuốc không đủ thuốc, phần chênh lệch sẽ được hoàn lại.

            Vui lòng giữ nội dung chuyển khoản đúng như mã hiển thị để hệ thống đối soát chính xác.
            """,
            5),
        new(
            "ngay-hoi-sang-loc-tang-huyet-ap-dai-thao-duong",
            "Ngày hội khám sàng lọc tăng huyết áp và đái tháo đường miễn phí",
            "Sự kiện",
            "Bệnh viện tổ chức đo huyết áp, xét nghiệm đường huyết mao mạch và tư vấn dinh dưỡng miễn phí cho người từ 40 tuổi trở lên vào sáng thứ Bảy tuần này.",
            """
            Tăng huyết áp và đái tháo đường thường không có triệu chứng ở giai đoạn đầu, nhiều người chỉ phát hiện khi đã có biến chứng tim mạch, thận hoặc mắt. Khám sàng lọc định kỳ giúp phát hiện sớm và điều trị kịp thời.

            Nội dung chương trình:
            - Đo huyết áp, chỉ số khối cơ thể (BMI), vòng eo.
            - Xét nghiệm đường huyết mao mạch.
            - Tư vấn chế độ ăn và vận động cùng bác sĩ dinh dưỡng.
            - Hướng dẫn đặt lịch khám chuyên khoa khi kết quả bất thường.

            Thời gian: 7h00 – 11h00 sáng thứ Bảy, tại sảnh khu khám bệnh.
            Đối tượng: người từ 40 tuổi trở lên, người có tiền sử gia đình mắc bệnh tim mạch hoặc đái tháo đường.
            Nên nhịn ăn ít nhất 8 tiếng trước khi xét nghiệm đường huyết để kết quả chính xác hơn.
            """,
            7),
        new(
            "hoi-thao-phong-sot-xuat-huyet-mua-mua",
            "Hội thảo: Phòng và xử trí sốt xuất huyết mùa mưa",
            "Sự kiện",
            "Các bác sĩ khoa Truyền nhiễm và khoa Nhi chia sẻ cách nhận biết dấu hiệu cảnh báo sốt xuất huyết và chăm sóc người bệnh tại nhà.",
            """
            Mùa mưa là thời điểm muỗi vằn sinh sản mạnh, số ca sốt xuất huyết thường tăng. Bệnh viện tổ chức hội thảo miễn phí dành cho phụ huynh và người dân.

            Nội dung chính:
            - Nhận biết dấu hiệu cảnh báo cần đưa đi viện ngay: đau bụng nhiều, nôn liên tục, chảy máu chân răng hoặc chảy máu cam, li bì, tay chân lạnh, tiểu ít.
            - Hạ sốt đúng cách bằng paracetamol theo cân nặng. Không dùng aspirin hoặc ibuprofen khi nghi sốt xuất huyết vì làm tăng nguy cơ chảy máu.
            - Uống đủ nước, oresol, nước trái cây.
            - Diệt lăng quăng, bọ gậy: đậy kín dụng cụ chứa nước, thay nước bình hoa hằng tuần, ngủ màn kể cả ban ngày.

            Người tham dự đăng ký tại quầy lễ tân hoặc qua tổng đài của bệnh viện.
            """,
            12),
        new(
            "huong-dan-quy-trinh-kham-benh",
            "Hướng dẫn quy trình khám bệnh tại bệnh viện",
            "Góc người bệnh",
            "Từ đặt lịch, check-in, khám, làm xét nghiệm đến thanh toán và nhận thuốc: các bước người bệnh cần biết để buổi khám diễn ra nhanh chóng.",
            """
            Bước 1 – Đặt lịch: đặt lịch trên website hoặc tại quầy lễ tân. Lịch đặt trực tuyến cần được xác nhận trước giờ khám.

            Bước 2 – Check-in: đến trước giờ hẹn 15 phút, check-in bằng mã QR trên điện thoại hoặc tại quầy lễ tân.

            Bước 3 – Khám bệnh: bác sĩ hỏi bệnh, khám và ghi bệnh án. Nếu cần, bác sĩ chỉ định xét nghiệm hoặc chẩn đoán hình ảnh. Người bệnh làm chỉ định theo hướng dẫn của điều dưỡng, kết quả được gửi thẳng về cho bác sĩ.

            Bước 4 – Kết luận và kê đơn: bác sĩ đọc kết quả, kết luận, kê đơn thuốc (nếu cần) và kết thúc lượt khám.

            Bước 5 – Thanh toán: đưa mã thanh toán cho thu ngân, trả tiền mặt hoặc chuyển khoản QR.

            Bước 6 – Nhận thuốc: sau khi thanh toán, đến nhà thuốc để nhận thuốc và nghe dược sĩ hướng dẫn cách dùng.

            Toàn bộ bệnh án, kết quả, đơn thuốc và hóa đơn của từng lượt khám được lưu trong mục "Lượt khám của tôi".
            """,
            15),
        new(
            "giay-to-can-mang-khi-di-kham",
            "Những giấy tờ và thông tin cần chuẩn bị khi đi khám",
            "Góc người bệnh",
            "Chuẩn bị sẵn giấy tờ tùy thân, thẻ bảo hiểm y tế, kết quả khám cũ và danh sách thuốc đang dùng giúp bác sĩ chẩn đoán chính xác hơn.",
            """
            Để buổi khám thuận lợi, người bệnh nên mang theo:

            - Căn cước công dân hoặc giấy tờ tùy thân có ảnh. Trẻ em mang giấy khai sinh hoặc thẻ bảo hiểm y tế.
            - Thẻ bảo hiểm y tế (nếu có) và giấy chuyển tuyến nếu khám theo tuyến.
            - Kết quả xét nghiệm, phim chụp, đơn thuốc của các lần khám trước, đặc biệt trong 6 tháng gần nhất.
            - Danh sách thuốc, thực phẩm chức năng đang dùng, kể cả thuốc nam, thuốc bắc.
            - Thông tin về dị ứng thuốc, tiền sử phẫu thuật, bệnh mạn tính.

            Một số xét nghiệm (đường huyết, mỡ máu) cần nhịn ăn 8–12 tiếng. Nếu không chắc chắn, hãy hỏi lễ tân khi xác nhận lịch hẹn.
            """,
            20),
        new(
            "hien-mau-tinh-nguyen-giot-hong-yeu-thuong",
            "Chương trình hiến máu tình nguyện \"Giọt hồng yêu thương\"",
            "Công tác xã hội",
            "Bệnh viện phối hợp với Hội Chữ thập đỏ tổ chức ngày hội hiến máu, mong nhận được sự chung tay của cán bộ nhân viên và người dân.",
            """
            Máu và các chế phẩm máu không thể sản xuất nhân tạo, nguồn duy nhất đến từ người hiến. Mỗi đơn vị máu có thể góp phần cứu sống nhiều người bệnh.

            Điều kiện tham gia:
            - Tuổi từ 18 đến 60, cân nặng từ 42 kg (nữ) và 45 kg (nam) trở lên.
            - Không mắc các bệnh lây qua đường máu, không đang dùng kháng sinh.
            - Khoảng cách giữa hai lần hiến máu toàn phần tối thiểu 12 tuần.

            Trước khi hiến máu nên ngủ đủ giấc, ăn nhẹ, không uống rượu bia. Người hiến máu được khám sàng lọc, xét nghiệm miễn phí và nhận giấy chứng nhận hiến máu tình nguyện.
            """,
            25),
        new(
            "lich-lam-viec-dip-nghi-le",
            "Thông báo lịch làm việc dịp nghỉ lễ",
            "Tin tức",
            "Khoa Cấp cứu hoạt động 24/7. Khu khám bệnh theo lịch hẹn nghỉ theo quy định, lịch cụ thể sẽ được cập nhật.",
            """
            Bản nháp: cập nhật ngày nghỉ cụ thể trước khi đăng.

            - Khoa Cấp cứu, nhà thuốc bệnh viện: hoạt động 24/7.
            - Khu khám bệnh theo lịch hẹn: nghỉ theo lịch nghỉ lễ của Nhà nước.
            - Lịch hẹn rơi vào ngày nghỉ sẽ được lễ tân liên hệ để đổi ngày.
            """,
            1,
            Published: false),
    ];

    // =========================================================
    // BÀI VIẾT SỨC KHỎE (danh mục khớp với frontend: Tim mạch, Dinh dưỡng, Hô hấp, Tiêu hóa)
    // =========================================================

    private static readonly SeedPost[] SampleArticles =
    [
        new(
            "tang-huyet-ap-ke-giet-nguoi-tham-lang",
            "Tăng huyết áp: hiểu đúng để kiểm soát tốt",
            "Tim mạch",
            "Tăng huyết áp thường không có triệu chứng nhưng làm tăng nguy cơ đột quỵ, nhồi máu cơ tim và suy thận. Đo huyết áp định kỳ và thay đổi lối sống là bước đầu tiên.",
            """
            Huyết áp là áp lực của máu lên thành động mạch. Ở người trưởng thành, huyết áp được xem là tăng khi đo tại phòng khám nhiều lần đều từ 140/90 mmHg trở lên.

            Vì sao nguy hiểm?
            Phần lớn người bệnh không có triệu chứng rõ ràng. Huyết áp cao kéo dài làm tổn thương mạch máu, tim, não, thận và mắt.

            Đo huyết áp tại nhà đúng cách:
            - Ngồi nghỉ 5 phút, không uống cà phê, không hút thuốc 30 phút trước khi đo.
            - Ngồi tựa lưng, hai chân chạm sàn, tay đặt ngang mức tim.
            - Đo 2 lần cách nhau 1–2 phút, ghi lại kết quả sáng và tối để bác sĩ đánh giá.

            Thay đổi lối sống:
            - Ăn nhạt: dưới 5 g muối mỗi ngày (khoảng một thìa cà phê), hạn chế đồ chế biến sẵn, nước chấm.
            - Tăng rau xanh, trái cây, ngũ cốc nguyên hạt.
            - Vận động ít nhất 150 phút mỗi tuần, ví dụ đi bộ nhanh 30 phút, 5 ngày/tuần.
            - Giữ cân nặng hợp lý, bỏ thuốc lá, hạn chế rượu bia.

            Nếu đã được kê thuốc, cần uống đều đặn mỗi ngày kể cả khi huyết áp đã ổn định. Không tự ý ngừng hoặc đổi liều thuốc.
            """,
            3),
        new(
            "nhan-biet-dau-hieu-dot-quy-nhoi-mau-co-tim",
            "Nhận biết sớm dấu hiệu đột quỵ và nhồi máu cơ tim",
            "Tim mạch",
            "Với đột quỵ và nhồi máu cơ tim, mỗi phút đều quý giá. Ghi nhớ quy tắc BE FAST và các dấu hiệu đau ngực điển hình để gọi cấp cứu 115 kịp thời.",
            """
            Đột quỵ – nhớ quy tắc BE FAST:
            - B (Balance – thăng bằng): đột ngột chóng mặt, mất thăng bằng, đi lại khó khăn.
            - E (Eyes – mắt): nhìn mờ hoặc mất thị lực một hoặc hai bên mắt.
            - F (Face – mặt): méo miệng, lệch mặt khi cười.
            - A (Arm – tay): yếu hoặc tê một bên tay, chân.
            - S (Speech – lời nói): nói khó, nói ngọng, không hiểu lời người khác.
            - T (Time – thời gian): gọi cấp cứu 115 ngay và ghi nhớ thời điểm xuất hiện triệu chứng.

            Nhồi máu cơ tim – dấu hiệu thường gặp:
            - Đau, thắt, nặng ngực kéo dài trên 15–20 phút, có thể lan lên cổ, hàm, vai hoặc tay trái.
            - Khó thở, vã mồ hôi, buồn nôn, choáng váng.
            - Người cao tuổi, phụ nữ và người đái tháo đường có thể chỉ thấy mệt, khó thở hoặc khó chịu vùng thượng vị.

            Cần làm gì?
            - Gọi 115 ngay, không tự lái xe đến viện.
            - Cho người bệnh nằm hoặc ngồi nghỉ ở tư thế dễ chịu, nới lỏng quần áo.
            - Không cho người nghi đột quỵ ăn uống vì có thể bị sặc.
            - Không tự ý dùng thuốc khi chưa có chỉ dẫn của nhân viên y tế.

            Điều trị càng sớm, khả năng hồi phục càng cao và di chứng càng ít.
            """,
            9),
        new(
            "dia-an-can-bang-cho-nguoi-truong-thanh",
            "Đĩa ăn cân bằng cho người trưởng thành",
            "Dinh dưỡng",
            "Một nửa đĩa là rau và trái cây, một phần tư là tinh bột ưu tiên ngũ cốc nguyên hạt, một phần tư là chất đạm. Quy tắc đơn giản giúp ăn uống lành mạnh mỗi ngày.",
            """
            Mô hình "đĩa ăn cân bằng" giúp ước lượng khẩu phần mà không cần cân đo:

            - 1/2 đĩa: rau và trái cây, đa dạng màu sắc. Rau nên chiếm phần nhiều hơn trái cây.
            - 1/4 đĩa: tinh bột, ưu tiên gạo lứt, yến mạch, khoai, bánh mì nguyên cám.
            - 1/4 đĩa: chất đạm như cá, thịt nạc, trứng, đậu phụ, các loại đậu. Ăn cá ít nhất 2 lần mỗi tuần.
            - Dùng dầu thực vật với lượng vừa phải, hạn chế mỡ động vật và đồ chiên rán.

            Một số lưu ý:
            - Uống đủ nước, khoảng 1,5–2 lít mỗi ngày tùy thể trạng và mức vận động.
            - Hạn chế đường tự do (nước ngọt, bánh kẹo) dưới 10% tổng năng lượng, tốt nhất dưới 5%.
            - Ăn dưới 5 g muối mỗi ngày.
            - Ăn chậm, nhai kỹ, không bỏ bữa sáng.

            Người có bệnh lý như đái tháo đường, bệnh thận, gout cần được bác sĩ hoặc chuyên gia dinh dưỡng tư vấn chế độ ăn riêng.
            """,
            6),
        new(
            "che-do-an-cho-nguoi-dai-thao-duong-type-2",
            "Chế độ ăn cho người đái tháo đường type 2",
            "Dinh dưỡng",
            "Ăn đúng giờ, kiểm soát lượng tinh bột, ưu tiên thực phẩm giàu chất xơ và hạn chế đồ ngọt giúp ổn định đường huyết, kết hợp với thuốc và vận động.",
            """
            Chế độ ăn là một phần quan trọng của điều trị đái tháo đường, bên cạnh thuốc và vận động.

            Nguyên tắc chung:
            - Ăn đúng giờ, chia 3 bữa chính và 1–2 bữa phụ nhỏ nếu cần, không bỏ bữa, đặc biệt khi đang dùng thuốc hạ đường huyết hoặc insulin.
            - Kiểm soát lượng tinh bột mỗi bữa. Thay một phần cơm trắng bằng gạo lứt, khoai, yến mạch.
            - Ăn rau trước, sau đó đến chất đạm rồi mới đến tinh bột để đường huyết tăng chậm hơn.
            - Chọn trái cây ít ngọt (bưởi, ổi, táo) với lượng vừa phải, ăn nguyên quả thay vì uống nước ép.
            - Tránh nước ngọt, bánh kẹo, mật ong, sữa có đường.
            - Hạn chế rượu bia vì có thể gây hạ đường huyết, nhất là khi uống lúc đói.

            Theo dõi:
            - Đo đường huyết theo hướng dẫn của bác sĩ, ghi lại để mang theo khi tái khám.
            - Xét nghiệm HbA1c định kỳ, thường 3 tháng một lần, để đánh giá kiểm soát đường huyết.

            Khi có dấu hiệu hạ đường huyết (run tay, vã mồ hôi, đói cồn cào, hoa mắt), ăn ngay 15 g đường nhanh như nửa cốc nước ngọt hoặc 3 viên kẹo, sau 15 phút kiểm tra lại.
            """,
            14),
        new(
            "phong-benh-ho-hap-khi-giao-mua",
            "Phòng bệnh hô hấp khi thời tiết giao mùa",
            "Hô hấp",
            "Thời tiết thay đổi đột ngột tạo điều kiện cho cúm, viêm họng, viêm phổi. Tiêm vắc xin, rửa tay, giữ ấm và đeo khẩu trang nơi đông người là các biện pháp hiệu quả.",
            """
            Giao mùa là thời điểm virus cúm, virus hợp bào hô hấp và vi khuẩn gây viêm phổi dễ lây lan.

            Biện pháp phòng bệnh:
            - Tiêm vắc xin cúm hằng năm, đặc biệt với người trên 65 tuổi, trẻ nhỏ, phụ nữ mang thai, người có bệnh mạn tính. Người cao tuổi và người bệnh mạn tính nên hỏi bác sĩ về vắc xin phế cầu.
            - Rửa tay bằng xà phòng ít nhất 20 giây, nhất là sau khi ho, hắt hơi và trước khi ăn.
            - Che miệng khi ho, hắt hơi bằng khăn giấy hoặc khuỷu tay.
            - Đeo khẩu trang ở nơi đông người, trên phương tiện công cộng hoặc khi chăm sóc người bệnh.
            - Giữ ấm cổ, ngực, bàn chân; uống đủ nước, ngủ đủ giấc.
            - Giữ nhà cửa thông thoáng, hạn chế khói thuốc lá.

            Khi nào cần đi khám?
            - Sốt cao trên 39 °C hoặc sốt kéo dài quá 3 ngày.
            - Khó thở, thở nhanh, đau ngực, môi tím tái.
            - Trẻ bỏ bú, li bì; người cao tuổi lú lẫn, mệt nhiều.

            Không tự ý dùng kháng sinh vì phần lớn bệnh hô hấp do virus, kháng sinh không có tác dụng và làm tăng tình trạng kháng thuốc.
            """,
            4),
        new(
            "hen-phe-quan-dung-thuoc-dang-hit-dung-cach",
            "Hen phế quản: dùng thuốc dạng hít đúng cách",
            "Hô hấp",
            "Thuốc dạng hít chỉ hiệu quả khi dùng đúng kỹ thuật. Hướng dẫn từng bước sử dụng bình xịt định liều và các lưu ý để kiểm soát hen tốt hơn.",
            """
            Hen phế quản là bệnh viêm mạn tính đường thở. Thuốc dạng hít đưa thuốc trực tiếp vào phổi nên hiệu quả cao và ít tác dụng phụ, nhưng nhiều người dùng sai kỹ thuật khiến thuốc đọng ở miệng họng.

            Cách dùng bình xịt định liều (MDI):
            1. Mở nắp, lắc kỹ bình.
            2. Thở ra hết sức, tránh thở vào ống ngậm.
            3. Ngậm kín ống ngậm, bắt đầu hít vào chậm và sâu, đồng thời ấn bình một lần.
            4. Tiếp tục hít vào cho đến khi đầy phổi, nín thở khoảng 10 giây rồi thở ra từ từ.
            5. Nếu cần nhát thứ hai, chờ khoảng 30–60 giây rồi lặp lại.
            6. Với thuốc có corticoid, súc miệng bằng nước sạch sau khi dùng để tránh nấm miệng.

            Người khó phối hợp giữa ấn bình và hít vào (trẻ nhỏ, người cao tuổi) nên dùng thêm buồng đệm.

            Lưu ý:
            - Thuốc cắt cơn dùng khi lên cơn; thuốc dự phòng phải dùng đều mỗi ngày kể cả khi không có triệu chứng.
            - Tránh các yếu tố khởi phát: khói thuốc, bụi, lông thú, không khí lạnh.
            - Đi cấp cứu ngay nếu khó thở tăng dần, nói không thành câu, dùng thuốc cắt cơn không đỡ.
            - Mang bình thuốc khi tái khám để bác sĩ kiểm tra lại kỹ thuật sử dụng.
            """,
            18),
        new(
            "trao-nguoc-da-day-thuc-quan-thay-doi-loi-song",
            "Trào ngược dạ dày thực quản: thay đổi lối sống để giảm triệu chứng",
            "Tiêu hóa",
            "Ợ nóng, ợ chua, nóng rát sau xương ức là biểu hiện thường gặp. Bên cạnh thuốc, điều chỉnh thói quen ăn uống và sinh hoạt giúp giảm triệu chứng rõ rệt.",
            """
            Trào ngược dạ dày thực quản xảy ra khi dịch acid từ dạ dày trào ngược lên thực quản, gây ợ nóng, ợ chua, đau rát sau xương ức, ho kéo dài hoặc khàn tiếng.

            Thay đổi lối sống:
            - Không nằm ngay sau ăn; bữa tối nên cách giờ đi ngủ ít nhất 2–3 tiếng.
            - Kê cao đầu giường khoảng 15–20 cm nếu triệu chứng xuất hiện về đêm.
            - Ăn vừa đủ no, chia nhỏ bữa, ăn chậm.
            - Hạn chế đồ chiên nhiều dầu mỡ, đồ cay, sô cô la, cà phê, nước có ga, rượu bia.
            - Giảm cân nếu thừa cân, tránh mặc quần áo quá chật ở vùng bụng.
            - Bỏ thuốc lá.

            Cần đi khám sớm khi:
            - Nuốt khó, nuốt đau, nôn ra máu, đi ngoài phân đen.
            - Sụt cân không rõ lý do, thiếu máu.
            - Triệu chứng kéo dài trên 2 tuần dù đã thay đổi lối sống, hoặc xuất hiện lần đầu sau 50 tuổi.

            Không tự ý dùng thuốc giảm tiết acid kéo dài khi chưa có chỉ định của bác sĩ.
            """,
            8),
        new(
            "phong-ngo-doc-thuc-pham-5-chia-khoa",
            "5 chìa khóa phòng ngộ độc thực phẩm tại nhà",
            "Tiêu hóa",
            "Giữ sạch, để riêng thực phẩm sống và chín, nấu chín kỹ, bảo quản ở nhiệt độ an toàn, dùng nước và nguyên liệu an toàn: 5 nguyên tắc do Tổ chức Y tế Thế giới khuyến cáo.",
            """
            Ngộ độc thực phẩm thường gây đau bụng, nôn, tiêu chảy, có thể sốt. Phần lớn có thể phòng được bằng 5 chìa khóa an toàn thực phẩm của Tổ chức Y tế Thế giới (WHO):

            1. Giữ sạch: rửa tay trước khi chế biến và trong khi nấu, vệ sinh dao thớt, bề mặt bếp.
            2. Để riêng thực phẩm sống và chín: dùng dao thớt riêng, bảo quản trong hộp kín, để thịt cá sống ở ngăn dưới tủ lạnh.
            3. Nấu chín kỹ: đặc biệt thịt gia cầm, trứng, hải sản. Hâm nóng lại thức ăn đến khi sôi.
            4. Bảo quản ở nhiệt độ an toàn: không để thức ăn đã nấu ở nhiệt độ phòng quá 2 tiếng; giữ lạnh dưới 5 °C; không rã đông thực phẩm ở nhiệt độ phòng.
            5. Dùng nước và nguyên liệu an toàn: chọn thực phẩm tươi, rõ nguồn gốc, không dùng thực phẩm quá hạn.

            Xử trí khi bị ngộ độc nhẹ:
            - Uống oresol pha đúng hướng dẫn để bù nước và điện giải.
            - Ăn thức ăn lỏng, dễ tiêu.
            - Không tự ý dùng thuốc cầm tiêu chảy.

            Đến cơ sở y tế ngay khi: nôn liên tục không uống được, tiêu chảy ra máu, sốt cao, li bì, tiểu ít, hoặc khi người bệnh là trẻ nhỏ, người cao tuổi, phụ nữ mang thai. Mang theo mẫu thức ăn nghi ngờ nếu có thể.
            """,
            11),
    ];
}
