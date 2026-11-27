# Master Duel VR V9.3 · Dynamic Duel QA

Bản QA dựng trực tiếp trên V9.2 Site version 8, commit 178a129. Hai Golden Reference lấy từ bản gốc 1221 cho góc A và 1220 cho góc B. Ba ảnh duyệt 1222.jpg, 1223.jpg và 1224.jpg xác nhận các lỗi ở khoảng 03:36 và 03:44. Các đoạn benchmark đọc thời gian và sự kiện Episode 01 gốc. Benchmark D dùng vùng thời gian hẹp để quan sát các đối tượng phía sau panel.

## Cảnh được kiểm tra

| Benchmark | Cảnh runtime |
| --- | --- |
| A và B | Chọn Regina trước activation, Cut-In và gesture đồng bộ, card reveal ở giữa, Maxx “C” và chuyển cảnh triệu hồi Regina tại nhịp R02 |
| C | Patron và Regina từ R01 tới R02, slot Patron dịch khi hành lang cần dùng cho activation kế tiếp |
| D | Tắt/mở panel trái ở A và panel phải ở B. Các đối tượng phía sau được thấy lại trong cùng vị trí |
| E | Ghost Ogre phát sáng từ ảnh in trên thẻ, đi từ Agoni tới Regina, Regina rời sân ở mốc 232,62 giây |
| F và G | Hai chiều chuyển động asphalt và các mốc góc cua, cùng đoạn đường và đồng hồ tốc độ. Clip đua ghi 24 fps |
| H | Chant, vòng Tuner, chín ánh sao, portal, Baronne và quay về slot sân của Yukira ở cùng góc A |

## Phép chiếu và hồi quy

- Khung cho hai rider được tính từ lớp thân xe và các pose đã đăng ký. Hành lang Card Reveal tránh hộp bao đã thêm lề của cả hai. Hologram tránh miền silhouette chia dải và được vẽ theo độ sâu.
- Trong 2.080 mẫu kiểm tra, reveal và hologram không giao với các vùng silhouette bảo vệ tương ứng. Card Information và Cut-In dùng một phần tử panel cố định. Chọn lá chỉ thay nội dung inspect và highlight. Cut-In lấy mốc từ timeline. Khi kết thúc cảnh, panel khôi phục preference và lá đang xem nếu lá còn khả kiến.
- Tâm phần ảnh in của Ghost Ogre được tính từ inset thẻ, trong hệ tọa độ khung giống vùng reveal. Camera A đo độ lớn từ gần 64 tới 119 px/m trên khung chiếu nội bộ, Camera B từ 156 tới 47 px/m. Vị trí dùng tọa độ đường và cùng chủ sở hữu khi đổi góc.
- Chuyển động nền dùng tích phân tốc độ kịch bản, lớp sky, skyline, façade, cầu vượt và nhà gần. Vạch đường, hạt asphalt, phản chiếu và đèn lan can lấy mẫu theo hàng vật thể gắn tọa độ thế giới. Hai hướng nhìn dùng chiều ngược nhau. Rigid bike layer và điểm đặt hai lốp giữ cùng hình học giữa các pose.
- Kiểm tra trình duyệt gồm giữ trạng thái khi chọn thẻ, Cut-In nằm trong panel, tua ngược qua Ogre, Replay, Pause/Resume, Fullscreen, số vùng HUD và không tràn nhãn. Kiểm tra viewport Chromium 1920×1080, 915×412 (S22 Ultra), 1194×834 (iPad Pro 2018) và 412×915. Thiết bị thật chưa được kiểm tra.
- File dữ liệu Episode 01 giống checkpoint V9.2 theo Git. Phát thử bản archive từ 02:12 qua 02:17. Ledger vẫn có 126 shot, 17 Special Summon và 35 lượt rút thành công. Mốc Junk Meister về 0 tách khỏi mốc thất bại của lượt rút sau Scrap Synchron.
- Extra Deck hiện dấu “–” vì baseline chưa ghi số lượng ban đầu. Thẻ dùng Card Front Library và metadata đã khôi phục. Mức xác minh từng bản in và asset cutout hụt vẫn theo registry.

## Giới hạn cần duyệt

- Hình học xe và bố cục nền giữ hướng V9.2. Chênh lệch chiều rộng nền tảng vẫn xấp xỉ +41 px cho Yukira A và −32 px cho Agoni B so với concept, ở khung 1536×864. Cạnh xa của đường và viền cockpit vẫn khác ảnh chuẩn.
- Các plate môi trường lấy từ artwork 2D đã tách lớp, nên chiều sâu của facade và cầu vượt được xấp xỉ. Bổ sung 24 cels thân trên đã đăng ký cho hai góc. Pose là các cels rời. Phần diễn xuất quanh điểm nắm tay và chuyển pose cần review ở tốc độ thật, đặc biệt ở góc sau Agoni. Hologram phía sau panel có thể bị che một phần trong các nhịp chuyển.
- Âm thanh và thoại dùng nhịp nguồn. Đoạn giải thích dùng thoại kịch bản và subtitle sẵn có. Eye, blink, hair, shoulder và mouth phục vụ benchmark bằng atlas có sẵn. Bộ lip-sync và acting toàn Episode 01 còn chờ lượt tích hợp sau khi duyệt.
- Các cảnh cuối tập, Rhapsodia, các Synchro sau Baronne và diễn xuất muộn của Agoni còn ở trình phát archive. Bộ benchmark giữ phạm vi trước cổng duyệt 126 shot.
