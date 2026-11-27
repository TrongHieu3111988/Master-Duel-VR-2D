# Master Duel VR V9.2 · Golden Reference QA

**Mốc duyệt hình ảnh** · Phase A/B · Hai góc nhìn dùng cùng thời điểm 03:39.50 của Episode 01. Benchmark phát liên tục từ 03:34.50 đến 04:01.50. Toàn bộ phạm vi là một lượt Main Phase 1 của Yukira.

## Bố cục tham chiếu

Các ảnh nguồn 1536×864 được lưu cùng V9.1 và khớp SHA-256 với hai tệp đính kèm. Tọa độ dưới đây là tỷ lệ trên khung 16:9, gốc ở góc trái trên. Hộp bao dùng thứ tự trái, trên, rộng, cao. Các đường tụ và hộp nhân vật được ước lượng từ ảnh.

| Thành phần | A · 1221.png | B · 1220.png |
| --- | --- | --- |
| Yukira và D-Wheel | .282, .214, .232, .505 | .306, .311, .067, .155 |
| Agoni và D-Wheel | .634, .282, .087, .215 | .508, .245, .304, .555 |
| Điểm tụ thị giác của đường | .781, .394 | .446, .377 |
| HUD Yukira | .003, .008, .228, .093 | .012, .011, .236, .109 |
| Turn và Phase | .375, .006, .249, .081 | .386, .032, .228, .088 |
| HUD Agoni | .789, .008, .206, .094 | .749, .011, .245, .109 |
| Card Information | .008, .129, .176, .590 | .008, .172, .190, .560 |
| Duel History | .815, .129, .178, .540 | .814, .172, .183, .560 |
| Mép trên kính lái ở giữa | .500, .708 | .500, .731 |
| Hàng bài | .305, .755, .400, .183 | .306, .790, .386, .184 |

- **A.** Góc nhìn ngược từ phía trước thấp, xe Yukira lớn bên trái và xe Agoni ở lớp sâu bên phải. Mũi xe chéo xuống trái, trục đường chạy từ tiền cảnh trái lên khúc cua phải. Monster lớn phía sau vai Yukira, cụm nhỏ nằm sát phía Agoni. Hàng đèn và cầu vượt chạy chéo từ trái qua phải.
- **B.** Góc bám đuôi offset, xe Agoni lớn bên phải, bánh plasma tím là điểm nhấn tiền cảnh. Yukira ở lớp xa bên trái trên cùng hướng chuyển động. Khung Checkpoint ở gần điểm tụ. Cầu vượt đưa mắt từ phải về giữa, với biển Neo-Tokyo hồng phía trên và mặt trăng nhỏ bên trái trục đường.
- **Ánh sáng.** Nền xanh than, phản chiếu cyan và magenta trên asphalt ướt, điểm vàng hổ phách ở lan can và đường tàu. Ảnh tham chiếu có viền glow mạnh ở kính lái, bánh sau và vòng triệu hồi. HUD dùng nền xanh đen ít xuyên, viền chéo cyan cho Yukira và viền tím cho Agoni. Ưu tiên thị giác từ mặt và mép bánh trước/bánh sau đến panel chữ và các chi tiết đường.
- **Khoảng trống.** Lề trái và phải dành cho panel, phần dưới dành cho kính lái. Cảnh và overlay chính hoạt động trong dải giữa ngang khoảng .19–.81. Camera A và B đều khóa vị trí và tiêu cự trong đoạn benchmark.

## Triển khai và xác minh

- Hai nền đường phố riêng, chuyển động asphalt theo chiều nhìn, ánh sáng đường, vệt plasma, bốn D-Wheel và các lớp diễn xuất đều được ghép trực tiếp trong Canvas 2D. Kính lái là hai asset riêng với dữ liệu HUD và ảnh thẻ điều khiển từ trình phát.
- Đội hình dùng trục đường chung. Yukira ở z = 0 m và Agoni ở z = −8,167 m. Máy A và B đổi thứ tự gần–xa trong phép chiếu. Mỗi D-Wheel dùng cùng một lớp thân xe và giữ cùng tỷ lệ cố định qua idle, chuẩn bị và gesture.
- HUD hiển thị 32 lá trong Main Deck của Agoni ở mốc ảnh, hai lá còn lại trong tay Yukira và đúng lịch sử đến thời điểm đang xem. Mỗi panel có thể đóng hoặc mở độc lập. Ký hiệu “–” ở Extra Deck cho biết dữ liệu chưa có kích thước Extra Deck xuất phát.
- Fuwalos ở kề Agoni được vẽ như chỉ dấu của hiệu ứng rút đang hoạt động. Nó không thêm monster vào sân. Patron và Regina dùng ID, chủ sở hữu và vị trí sân từ timeline. Ghost Ogre bay trong không gian phối cảnh chung, va chạm ở vị trí của Regina và dùng mốc hủy trong dữ liệu Episode 01.
- Card Information dùng ảnh thẻ khôi phục từ dự án. Phần diễn giải cho Welcome Home, Regina và Ghost Ogre có đường dẫn đến cơ sở dữ liệu Konami. Trạng thái xác minh artwork từng bản in vẫn theo registry có sẵn.
- Các kiểm thử trình duyệt kiểm tra Main Menu, Play, Pause, Resume, Replay, Fullscreen, đổi góc, chọn thẻ, hai panel, lịch sử khi tua về trước va chạm và số Graveyard. Đã kiểm tra bố cục ở 1536×864 và mô phỏng viewport điện thoại/tablet.
- Bản Episode V9.1 được kiểm tra phát qua 02:14. Dữ liệu nguồn giữ 126 shot, 17 lần Special Summon và 35 lượt rút thành công. Đoạn kiểm tra ở cuối xác nhận Deck bằng 0 trước khi thất bại ở lượt rút bắt buộc.

## Sai khác còn mở

- Xe và rider tái dựng có silhouette gần bố cục gốc, độ rộng bánh và tỷ lệ phần tóc khác hình vẽ tham chiếu. Tư thế hai xe được hiệu chỉnh theo dải tham chiếu và ảnh chụp runtime vẫn còn lệch ở điểm tiếp xúc của bánh xa.
- Các tòa nhà, khoảng cách giữa lan can và điểm tụ ở góc A, đường viền và biểu tượng HUD đã được vẽ lại. Đối chiếu pixel vẫn thấy khác ở bảng Card Information, chi tiết cockpit, nhịp glow, hình học đường và kiểu chữ.
- Góc B dùng artwork Fuwalos đã có trong dự án. Ảnh concept dùng tổ hợp hologram và số bài minh họa. Sân trong benchmark là sân của đoạn Regina–Ghost Ogre.
- Idle có chuyển động tóc và ánh sáng. Pose tay chạy ba cels đã đăng ký; các chuyển động chuyển tư thế còn thấy bước nhảy. Benchmark chưa có bộ pose tăng tốc, phanh, nghiêng cua hai phía, thắng, thua hoặc Synchro đầy đủ cho từng góc. Bản Episode V9.1 giữ các asset và mốc trình diễn tương ứng.
- Góc nhìn và HUD đã qua kiểm tra kỹ thuật cho mẫu này. Chất lượng hình ảnh chờ chủ dự án duyệt. Phase C chưa bắt đầu.

## Số đo runtime tại 03:39.50

| Đo | Camera A | Camera B |
| --- | --- | --- |
| Hộp Yukira theo tỷ lệ khung | .277, .210, .259, .502 | .303, .307, .063, .153 |
| Hộp Agoni theo tỷ lệ khung | .633, .297, .094, .195 | .515, .247, .283, .538 |
| Khoảng sâu Yukira / Agoni | 4,77 m / 12,30 m | 9,19 m / 2,62 m |
| Chiều cao màn hình của Patron / Regina | 261 / 139 px | 83 / 88 px |
| Ghost Ogre lúc xuất hiện → lúc va chạm | 74,7 → 117,2 px/m | 151,9 → 72,8 px/m |

Với Ogre, cùng kích thước vật lý cho cả hai góc. Các mẫu ở 0%, 25%, 50%, 75% và 100% quãng bay tăng liên tục trong A và giảm liên tục trong B. Dữ liệu xác minh kèm tọa độ và độ sâu từng mẫu. So với hộp tham chiếu, Yukira A rộng hơn khoảng 41 px và Agoni B hẹp hơn khoảng 32 px ở khung 1536×864.

**Checkpoint gốc:** Site version 7, `5e17a79a5e5a7f9202c73793e522db2383f00083`.
**Baseline V9.0:** Site version 6, `967ce06e65c3a312f5607456e2cf2c8a73513641`.
Ảnh đối chiếu lấy từ trình chạy Chromium, clip ghi tại 20 fps, 1280×720. Clip kèm âm thanh kế thừa của Episode 01.
