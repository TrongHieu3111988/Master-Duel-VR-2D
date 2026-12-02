# Kiểm thử thiết bị V9.6.1

Dùng checkout nhánh pilot hoặc host nội bộ của nhánh. Trang tĩnh trong thư mục `build` là gốc HTTP. Chọn cùng chất lượng render khi so sánh tỷ lệ khung hình giữa các thiết bị.

| Thiết bị | Cài đặt và bước kiểm tra |
| --- | --- |
| Galaxy S22 Ultra | Mở Chrome. Chạy ngang màn hình với chất lượng Low. Dùng điều khiển cảm ứng để đổi A/B, tua, vào full screen, mở Card Info và đóng Duel History. Kiểm tra chữ vẫn đọc được và app vẫn phản hồi khi quay lại từ nền. |
| iPad Pro 2018 | Mở Safari. Chạy ngang ở Low rồi thử High. Kiểm tra renderer trước và sau khi đổi góc, chuyển tab rồi quay lại, cũng như bất kỳ lần context loss nào. Kiểm tra touch target của hai bảng và thứ tự che khuất. |
| Desktop 1920×1080 | Mở Chrome hoặc Edge tăng tốc phần cứng. Ghi renderer từ DevTools, resolution của WebGL2 drawing buffer, FPS trung vị và p95 frame time ở Low rồi High. Kiểm tra portrait overlay và Art Proxy label ở cả hai góc. |

## Cảnh cần mở

- `/hd2d/golden.html?bench=idle-loop&pilot=layered&camera=a&t=104` và đổi `camera=b` để quan sát năm chu kỳ 4 s. Đối chiếu găng tay phải và hai bánh của rider gần camera.
- `/hd2d/golden.html?bench=combo&pilot=layered&camera=b&t=215.1` để xem chọn bài, kích hoạt, Card Reveal, Ghost Ogre và Card Information.
- `/hd2d/golden.html?bench=battlefield&pilot=layered&camera=a&t=107.6` sau đó đổi B. Kiểm tra sáu monster, nhãn ảnh tạm, đội hình và HUD.
- `/hd2d/?pilot=layered&t=51.34` để nghe thoại và xem khẩu hình. `t=803.72` và `t=840.49` cho fear và defeat trên Episode archive.
- `/hd2d/?pilot=layered&t=132` để Play qua 02:14. Tua trở lại rồi Play lần nữa.

Trong bảng kiểm hãy ghi phiên bản trình duyệt, GPU/backend, mức chất lượng, buffer, vị trí thời gian, số lần context loss và kết quả playback. Nếu trình duyệt báo Canvas compatibility, ghi đúng backend đó. Số liệu SwiftShader và viewport mô phỏng nằm trong `runtime-qa.json`.
