# Master Duel VR V9.6

## Kết quả bàn giao

V9.6 là nhánh pilot của V9.5 Site v11 từ `fe36d2569ba82e8ba39f5167007e440437b5401a`. Checkpoint trước đó `9419a6f5deaecb88bcd6aac0d4313bc8856ea318` đã được xác minh có trong lịch sử Git. Pilot Web Previz tích hợp qua `pilot=acting`; trạng thái mặc định tiếp tục chạy V9.5. Pilot dùng bộ cels của V9.5 và các đường chuyển động mới xác định theo timecode.

Scenario OAuth hoạt động trên gói Free. Scenario từ chối tạo project thứ hai vì giới hạn một project. Theo quyết định của chủ dự án, Default Project được đổi tên thành **Master Duel VR**, giữ nguyên ID và quyền truy cập. Collection **MDVR V9.6 Pilot** chứa hai đầu vào và hai clip, có tag phân biệt nguồn bị loại, clip bị loại, nguồn đã xác minh và clip tham chiếu. Workflow **MDVR Riding Animation · Motion Reference** có node duyệt thủ công và được lưu ở trạng thái draft.

## Khả năng Scenario và ngân sách

| Tính năng | Đã kiểm tra trên tài khoản | Đơn giá hoặc giới hạn |
| --- | --- | --- |
| Image LoRA riêng | Scenario đề xuất Z-Image De-Turbo cho nhân vật stylized. Tài liệu gói công bố custom training trên Pro trở lên. | Chưa có quote theo dataset. |
| Video LoRA riêng | MiniMax H3 có training bằng ảnh hoặc clip, tùy quyền truy cập model và biến thể. | Chưa có quote; chỉ xem xét khi có bộ motion clip sạch và image-to-video giới hạn đã cho thấy nhu cầu. |
| Character reference | GPT Image 2.5 Sunburst `referenceImages`, 1 output, 1024², Low. Dry run có ID ảnh thật. | **2 CU/ảnh** theo cấu hình này. |
| Pose và depth | Trên Free, đưa pose/depth map vào như ảnh tham chiếu có mô tả. Painterly Scenes qua Flux.1 Dev có `controlImage` và `controlModality` gồm pose/depth. | Scenario báo cặp model điều khiển trực tiếp này cần Starter. |
| Sprite | Retro Diffusion Animation có sprite sheet pixel; Scenario Video to Image Sequence trích frame. | **2 CU** cho phép thử trích theo chu kỳ 24 frame. Dự án có thể trích cục bộ bằng FFmpeg. |
| Image-to-video | P-Video 2 Pro, fixed side, 480p, mode cost, 5 s. Model trả 832×480, 24 fps, 124 frames, kèm audio. | **10 CU/job**, hai job thành công = **20 CU**. |
| Background removal và segmentation | Birefnet và SAM 3.1 Image. | **2 CU** và **6 CU** trong dry run trên ảnh pilot. |
| Upscale | Bria Upscale Exact 2× với `preserveAlpha=true`. | **16 CU** trên ảnh pilot. |
| Texture | Có các model texture, ControlNet Tile và Scenario Texture Upscale. | Chưa chốt loại map và model, chưa quote texture. Chọn giá theo vật liệu thực tế. |
| 3D | Meshy 7.1, standard geometry, 2K PBR. Trellis 2 và Retexture cũng có trong catalog. | **120 CU** cho dry run Meshy đã chọn, vượt ngân sách ngày Free. |
| Collections | Tạo và xác minh pilot collection với bốn asset. | Không phát sinh generation job. |
| Workflows và human approval | Lưu và đọc lại một graph có bốn node gồm một node duyệt. | Draft. Hai job I2V đã chạy qua model tool, chưa chạy qua graph. |
| Native Asset Quality Gate | Dry run trả 403 và yêu cầu Enterprise. | Pilot dùng kiểm tra tại chỗ và duyệt thủ công. |
| CU, giới hạn và API | 20 CU đã ghi nhận. Member/project không có cap riêng. Free có hạn mức theo ngày. OAuth đang hoạt động. | Tài liệu Scenario quy định API key yêu cầu gói trả phí. |

Mốc dự trù để tiếp tục so sánh sau duyệt gồm hai ảnh reference và một I2V, khoảng **14 CU** ở đúng preset đã quote. Một chuỗi xử lý ảnh có background removal, segmentation và upscale theo các giá thử trên là **24 CU/ảnh** nếu dùng cả ba công đoạn. Chi phí tăng với model, kích thước, số lượt và quyền truy cập. Hai đợt training là khoản riêng. Tài liệu nhà cung cấp cho khoảng vài trăm đến vài nghìn CU mỗi model tùy dataset, số epoch và preview. Ước lượng chính thức cần dry run với hai dataset đã khóa. [Compute Units](https://help.scenario.com/articles/7157036624) · [Giá và gói](https://help.scenario.com/articles/4276871610) · [Chi phí API và dry run](https://help.scenario.com/articles/7934059476-api-usage-and-credits-compute-units) · [Approval node](https://help.scenario.com/articles/6289569397)

## Khôi phục nguồn và dataset

| Nhóm | Đã phục hồi | Trạng thái |
| --- | --- | --- |
| Yukira | Full-body mặt trước, sau, hai profile và thiết kế tổng. Cels V9.5, sheet biểu cảm, idle, D-Wheel activation và video “Let's Duel”. | Bốn góc từ source do owner khóa đủ để stage. Các sheet mới và clip Workshop là reference. Bản mũ mới nằm ngoài visual identity V9.5. |
| Agoni | Front/back do owner cung cấp, Hell Cat concept, cels V9.5, sheet sáu góc ghép xe và nhân vật, Workshop facial và acting arc. | Front/back vào staging. Sheet ghép xe, giải phẫu và costume 3D Workshop cần owner duyệt trước khi dùng cho training. |
| Sport Bike và Hell Cat | Concept plate, hai camera runtime và lớp người/xe tách riêng. | Baseline dùng để đối chiếu registration. |
| Golden Reference | `reference-first.webp` và `reference-second.webp` từ source. | Dùng đối chiếu camera và bố cục. |
| Model 3D | Khôi phục `Yukira_v8.glb`, 1 skin và 12 mesh, có morph targets, không có animation clips. | Nguồn Character Workshop. Chưa có Agoni GLB gốc đã duyệt hoặc file mesh xe trong handoff đã kiểm tra. Handoff ZIP chỉ chứa prompt, README và manifest báo asset thiếu. |
| Scrap Synchron và Junk Meister | Đối chiếu tên và CID 21904/22310 với cơ sở dữ liệu Konami. Source có card fronts, không có RGBA tách nền đã duyệt. | File nguồn có quyền xử lý và upload chưa được xác lập. Hai target giữ trạng thái chờ. |

[Scrap Synchron, CID 21904](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=21904&ope=2&request_locale=en) · [Junk Meister, CID 22310](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=22310&ope=2&request_locale=en)

**MDVR_Yukira_V1** có 4 ảnh và **MDVR_Agoni_V1** có 2 ảnh. Bản staging chứa ảnh RGB trên canvas 1024×1024 kèm caption, hash nguồn, hash bản staging và crop coverage. Padding giữ nguyên tỷ lệ và chiều của nhân vật. Nội dung gốc theo chiều ngang chỉ 513–878 px, nên canvas 1024 không bổ sung độ nét. Các ảnh có cùng dáng đứng và ít nhóm ánh sáng. Không có file trùng byte; front và back Yukira chỉ khác 4/64 bit dHash toàn ảnh vì cùng bố cục. Đối chiếu trực quan xác nhận chúng là hai góc riêng. Cả hai bộ ở trạng thái **chưa sẵn sàng training**.

**Cấu hình đề xuất sau duyệt**. Z-Image De-Turbo, một single-image LoRA cho mỗi nhân vật. Mục tiêu 10–12 ảnh độc lập mỗi bộ và 2 ảnh holdout riêng. Bổ sung 3/4, crop thân trên, khuôn mặt ở ánh sáng khác và tối thiểu ba pose hình thể. Giữ tóc, costume asymmetry và tỷ lệ đã duyệt, tránh ảnh rider ghép bike, card art, text và hình bị lật. Xuất nguồn có độ nét 1024 px trở lên khi có thể. Dùng trigger riêng `mdvr_yukira_fuzinski` / `mdvr_agoni`. Điểm khởi đầu để báo giá khi đủ ảnh là 10 epoch, 15 repeats, learning rate 1e-4 nếu model cho phép, batch 1, hai prompt kiểm tra mỗi model. Chọn epoch dựa trên test giữ identity và tạo pose mới. Flux 2 Klein 9B là lựa chọn đối chứng. Chỉ đánh giá MiniMax H3 video LoRA khi có 20–50 clip có quyền sử dụng, mỗi clip 5,25 s trở lên và hữu ích ngay trong khoảng 5,3 s đầu. [Hướng dẫn model training](https://help.scenario.com/articles/5151772792-basics-of-model-training) · [Dataset nhân vật](https://help.scenario.com/articles/4280773511-train-a-consistent-character-model) · [MiniMax H3](https://help.scenario.com/articles/6153783939-train-a-minimax-h3-video-lora)

## Animation pilot và Asset Quality Gate

1. **Scenario job 1** dùng nhầm plate xe thiếu cel thân trên của Yukira. Model tự dựng lại người lái. Clip và nguồn đầu vào đều bị loại. Chi phí 10 CU.
2. **Scenario job 2** lấy hai layer các file `a-y.webp` và `a-y-idle.webp` ghép đúng như runtime. So sánh 124 frame với frame 0 bằng normalized correlation vùng 37×37. Tâm tương quan ở hai vùng bánh, hai găng và phuộc lệch 0 px nguyên ở độ phân giải 832×480. Tương quan tối thiểu ở các vùng cứng là 0,9486. Tóc biến đổi rõ và template tóc mất tương quan nên không dùng số drift tóc như một anchor. Kiểm tra mẫu frame xác nhận palette và hair silhouette ban đầu bám nguồn. Clip có nền opaque và đầu/cuối khác nhau, thiếu alpha, rig anchors và phase loop. Dùng để tham khảo tóc/chuyển động hoặc paint-over. Chi phí 10 CU.
3. **Pilot cels và hoạt ảnh runtime**. Rig V9.5 tiếp tục giữ tay phải và plate xe. Cử động chọn bài, vung tay, Chain Activation, Synchro Chant và Recovery dùng thời điểm chuyển khác nhau. Riding Idle và Reaction tái dùng cels V9.5 trong bài kiểm thử. Tay trái, Card Reveal và Cut-In dùng cùng timecode. Bốn trường hợp 2 rider × 2 camera xác nhận palm/reveal trùng tọa độ và overlap khi bài dừng bằng 0. Tay phải Agoni ở B bị che một phần; xác nhận được anchor chứ chưa thể nhìn trực tiếp điểm tiếp xúc.
4. **Facial acting**. Yukira dùng mouth cels neutral, narrow, closed, open, round và blink. Đồng bộ phoneme có sẵn và giới hạn open lớn cho declaration. Tại opening, tương quan waveform đặt clip Workshop ở 51,335 s. Onset nghe được bắt đầu xấp xỉ 51,74 s, trước line metadata 53,30 s. Pilot điều chỉnh caption và cels ở lớp trình diễn, giữ nguyên ledger. Mouth shapes nội âm là ước lượng thủ công; test quan sát vẫn cần owner xem clip ở tốc độ thật. Agoni dùng cels sẵn có với mapping theo mood và line. Loạt clip tập trung vào aggressive declaration. Fear và defeat dùng cel giữ pose; chưa có viseme riêng theo mood hoặc face rig mới cho Agoni.
5. **Cut-In**. Dùng mặt nạ vùng rider/arm/HUD/card của renderer. Thử A và B với Card Information và Duel History. Phần mở đầu dùng alpha fade để giấu mắt, theo định hướng face reveal cuối tập. Hình khuôn miệng cắt nhỏ ở góc profile cần owner xác nhận trước khi chỉnh các thoại khác.

## Runtime và kiểm chứng

Hai clip A/B quay đồng thời V9.5 và V9.6 từ renderer, cùng episode timecode và audio nguồn. Mỗi clip 261 frames ở 18 fps, 14,50 s. Clip mở đầu 22 frames, 1,22 s. Clip A/B dùng Canvas compatibility vì trình duyệt QA không tạo được WebGL2 context. Tất cả test về cels, track, UI và ledger chạy qua browser thực tế. WebGL2, hiệu năng thiết bị và review trực tiếp trên S22 Ultra/iPad Pro chưa được thực hiện cho pilot.

| Kiểm tra | Kết quả |
| --- | --- |
| Episode 01 | **126 shots, 921,3 giây, 17 Special Summons, 35 lượt rút thành công**. SHA-256 Duel Ledger đúng bằng V9.5. |
| Thứ tự kết thúc | Junk Meister 789,50 s đưa deck về 0. Scrap Synchron 830,48 s, forced draw fail 836,37 s và kết quả 842,325 s. |
| Freeze 02:14 | Playback thật qua mốc 134 s trong cả hai biến thể, không có lỗi JS thu được trong đoạn đó. |
| Choreography và HUD | Đã kiểm tra A/B, tay trái và tay phải, wheel projection, artwork-origin Ghost Ogre, deterministic seek, Card Information/Cut-In, Duel History, và workshop sáu monster cùng world slots. |
| File QA | Registry 40 dòng, file hash, kích thước, alpha, atlas crops và grip anchors được kiểm tra cục bộ. |
| Release | Pilot branch. Scenario outputs giữ ở mức tham chiếu hoặc bị loại. Chi phí paid training bằng 0. |

Để chuyển bước, owner cần xem và duyệt clip. Các đầu việc production còn lại gồm xác nhận WebGL2 trên thiết bị đích, làm thêm pose và close-up đủ chất lượng cho dataset, xác nhận quyền training, và nhận source RGBA hoặc artwork được phép xử lý của hai monster. Đến khi có các điều kiện đó, prototype hoạt động ở chế độ review và Site v11 vẫn là bản đang chạy.
