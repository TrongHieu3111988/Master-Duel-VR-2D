# Master Duel VR V9.6.1

## Checkpoint và quyền phát hành

V9.6.1 tiếp nối checkpoint `d096bfb`. Đã kiểm lại năm tệp bàn giao V9.6, SHA-256 của clip motion 124 frame và các báo cáo Scenario, Quality Gate, workflow và asset registry. Source V9.5 Site v11 từ `fe36d25` là baseline. `pilot=layered` bật V9.6.1 trong checkout; `pilot=acting` vẫn dùng nhánh trình diễn V9.6. Các chế độ mặc định và Site v11 giữ baseline. Artifact của pilot được đánh dấu chờ duyệt hình ảnh.

## Chuẩn bị dữ liệu nhân vật

| Nhân vật | Identity references | Candidate đã qua đối chiếu | Còn thiếu để đạt khoảng 30 nguồn độc lập |
| --- | ---: | ---: | --- |
| Yukira | 4 | 7 | Đứng trước/sau 3/4, thêm pose thân trên và bộ biểu cảm ở các hướng mặt khác nhau. |
| Agoni | 2 | 8 | Side L/R, 3/4 đứng trước/sau và close-up độc lập. |

Tổng số ảnh staging là 11 và 10. Hai sheet review và inventory ghi hash, crop hoặc timecode, nguồn, trạng thái và quyền sử dụng. Có hai hướng riding và hai activation trái cho mỗi nhân vật, xuất từ rig hiện tại. Cels biểu cảm cùng atlas dùng để đối chiếu identity/acting. Evaluator chỉ giữ một tấm đại diện mỗi biểu cảm, bỏ các pose legacy có tay chưa xác định và các frame liên tiếp từ cùng clip. Tỷ lệ đứng full-body giữ từ nguồn. Yukira GLB được khôi phục làm reference Workshop, 1 skin, 12 meshes, morph targets và không có animation clip. Trong hồ sơ đã xác minh vẫn chưa có Agoni GLB gốc được duyệt.

Các tệp staging phục vụ review nội bộ. Cần owner xác nhận quyền training và duyệt từng nguồn mới. Số lượng canonical còn thiếu; chưa tiến hành training hay dùng các ảnh này làm ground truth ngoài dự án.

## Render và asset sản xuất thử

| Lớp | V9.6.1 |
| --- | --- |
| Facial | Ba face bases RGBA từ cels sẵn có. Hàm viseme theo track audio, 10 nhóm shape cho 40 nhãn phoneme đã có. Lip curve, teeth, tongue và thời điểm coarticulation thay đổi độc lập. |
| Upper body | Cels unmirrored đăng ký theo từng camera, chuyển động đầu, ngực và đuôi tóc có chu kỳ 4 s. Quy luật biên độ về 0 trước vùng găng tay. Trong activation, ba phần tay trái tái dùng rig gốc và Card Reveal tiếp tục dùng đúng palm. |
| Lower body | Tách contact leg từ pixels của plate gốc và giữ chân, pelvis cùng seat cố định, theo các điểm calibration được ghi trong runtime QA. Bốn phép ghép native-size cho kết quả giống từng byte với plate đầu vào. Do phần chân và xe có vùng occlusion dính trong art gốc, hai lớp giữ transforms cố định khi render. |
| D-Wheel | Plate, điểm bánh, camera projection và physics theo V9.5. Giữ chỗ ngồi, tay phải và wheelbase. |
| Hybrid environment | Three.js/WebGL2 của baseline chạy thật. Road flow theo distance accumulator cũ. Layer Canvas trên cùng giữ compositing và UI. |

Clip Scenario 124 khung ở 24 fps, 832×480 được dùng lại. Tracking trên toàn clip đo p95 vùng mặt 1 px, vai phải gần camera 0 px, thân 2,236 px, găng và bánh 0 px ở tọa độ raster. Tóc biến đổi đáng kể, điểm tương quan thấp nên chỉ dùng làm tham chiếu cho secondary motion. Loop production pilot có chu kỳ 4 s tại runtime. Mỗi camera được đo tại năm biên vòng lặp liên tiếp và ghi hình 20 giây. Bản dẫn động khác giữ nguyên hướng/cấu trúc V9.5. User review vẫn cần xác nhận độ tự nhiên ở playback.

Atlas offline chứa 13 frame RGBA trên cell cố định 832×480. Quy trình dùng prior từ plate đã ghép, matte theo nền, ràng buộc temporal, loại điểm lẻ và thử decontamination. Có PNG alpha của bốn pose và bốn cặp locked layers để kiểm tra. Scenario atlas còn vùng mép tóc và các pixels chung giữa xe với người, nên giữ **Candidate** phục vụ so sánh. Output Scenario hiện nằm ngoài renderer mặc định.

## Facial và Cut-In

“Let’s Duel” dùng audio gốc với onset 51,735 s, mouth closes và chuyển dạng theo cụm âm. V9.6.1 khóa face base để jaw không đổi hình giữa cels, nội suy thông số môi và tạo vùng răng/lưỡi theo từng âm. Cảnh mở đầu chỉ để lộ phần dưới khuôn mặt, mắt vẫn nằm ngoài mask, caption cùng cửa sổ lời thoại. Benchmark E dùng hai checkout thực tế tại cùng timecode. Bản 0,5× phóng vùng miệng giúp soi coarticulation.

Agoni dùng face base riêng ở fear và defeat với nhãn âm có sẵn của Episode 01. Từ realization đến defeat, biến thể dùng góc đầu, mắt và khoé miệng theo pose gốc tương ứng. Hai đoạn trong F dùng cảnh thật ở 803,8 s và 840,54 s. Cut-In dùng alpha fade và trừ silhouette alpha của rider trong archive. Trong Golden WebGL2, Cut-In dùng cùng đường mask rider, arm, card và HUD của V9.5, cùng timecode với dialogue và hoạt ảnh tay trái.

## Runtime

Desktop software QA dùng ANGLE/SwiftShader. GPU vật lý chưa được dùng. Bằng chứng A–D và G–H chạy hybrid WebGL2, E–F dùng Episode archive Canvas vì hai đoạn đó không nằm trong Golden benchmark. Clip ghi hình theo timecode xác định ở 18 fps. Số FPS tương tác đo độc lập với xuất clip, theo 50 nhịp requestAnimationFrame.

| Mẫu software | Viewport | Drawing buffer | FPS tương tác | p95 |
| --- | --- | --- | ---: | ---: |
| Desktop | 1920×1080 | 1280×720 | 5,40 | 483,3 ms |
| Galaxy S22 mô phỏng | 915×412 | 732×412 | 8,33 | 300,0 ms |
| iPad mô phỏng | 1366×1024 | 1280×720 | 7,81 | 349,9 ms |

Đã kiểm qua 02:14, chạy tới 136,57 s. Ledger là 126 shots, 921,3 s, 17 Special Summons và 35 lượt rút thành công. Ghost Ogre phá Regina ở đúng thứ tự lịch sử. Junk Meister hạ deck về 0, Scrap Synchron phát sinh failed draw, sau đó Deck Out. Sáu field slots nhất quán giữa hai camera. Card Info đóng khi Cut-In lên, lịch sử chỉ hiện sự kiện đã xảy ra. Hình chiếu WebGL2 sai khác khoảng 0,000000000000114 scene px ở điểm QA. Scrap Synchron và Junk Meister tiếp tục dùng nhãn ảnh tạm. Đợt này không xử lý quyền hay tạo artwork thay thế.

## Trạng thái asset

**Reference** xác định nguồn đối chiếu. **Candidate** là sản phẩm mới chờ quyết định. **Rejected** loại khỏi staging và production. **QA Passed** là qua kiểm tra kỹ thuật, vẫn chờ hình ảnh. **Owner Approved** ghi quyết định của chủ dự án. **Production** là asset trong bản production được phép triển khai. Các asset Scenario tiếp tục ở mức Reference hoặc Candidate phù hợp provenance. Chỉ bản V9.5 đã duyệt nằm ở Production.

Xem `scenario-workflows.json` cho quota và từng mức publish/dry-run/execute/production. Xem `runtime-qa.json`, `activation-poses.json`, `asset-registry.json` và `device-qa.md` cho lần kiểm sau.
