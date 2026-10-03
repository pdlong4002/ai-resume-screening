
Đẹp vì nó **không phải một gradient**, mà là 4 lớp chồng lên nhau, và toàn dùng màu rất nhạt. Chatbot hay sai vì chỉ ra một `linear-gradient` xanh đậm hoặc quá bão hòa.

**Phân tích từ ảnh:**

1. **Nền ngoài:** nhiều mảng màu mờ chồng nhau (xanh lá nhạt ở góc trái, xanh ngọc nhạt ở phải, một khối cong sáng hơn ở góc dưới phải), tất cả cùng tông, rất nhạt và rất mềm. Cái này làm bằng nhiều `radial-gradient` đặt ở các vị trí khác nhau.
2. **Khung bo góc lớn:** là một lớp **kính mờ** (trắng trong suốt ~30–40%, có `backdrop-filter: blur`), viền trắng mỏng, bóng đổ rất nhẹ.
3. **Panel nội dung:** gần như trắng thuần, nổi lên trên lớp kính.
4. **Các card nhỏ:** có gradient riêng và một "khối tròn" mờ trang trí ở góc (card "Your opinion" xanh lá, card "Invite" xanh dương).

**CSS tái tạo:**

```css
body {
  min-height: 100vh;
  background:
    radial-gradient(60% 50% at 10% 15%, #c9f2b8, transparent 70%),
    radial-gradient(55% 55% at 90% 20%, #a8d8d0, transparent 70%),
    radial-gradient(70% 60% at 80% 100%, #dcf8cc, transparent 70%),
    linear-gradient(135deg, #bfe9b0, #cfeee0 50%, #b4dccf);
}

.shell {                       /* khung kính bo góc lớn */
  border-radius: 32px;
  background: rgba(255, 255, 255, .35);
  backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, .6);
  box-shadow: 0 30px 80px rgba(40, 100, 60, .15);
}

.main {                        /* panel trắng bên trong */
  background: #fff;
  border-radius: 24px;
  box-shadow: 0 10px 40px rgba(40, 100, 60, .08);
}

.promo {                       /* card có khối tròn trang trí */
  position: relative; overflow: hidden;
  background: linear-gradient(135deg, #f3fbef, #d5f1c8);
}
.promo::after {
  content: ""; position: absolute;
  width: 260px; height: 260px; border-radius: 50%;
  right: -60px; bottom: -120px;
  background: rgba(160, 220, 140, .5);
}
```

**Mấy mẹo khiến nó "ra chất":**

- Giữ **một tông hue** (xanh lá ~120–160°), độ sáng cao, bão hòa thấp. Chỉ thêm duy nhất một màu lạ (xanh dương ở card Invite) để tạo điểm nhấn.
- **Bóng đổ nhuốm màu xanh** (`rgba(40,100,60,.1)`) chứ không phải đen/xám. Đây là chi tiết khiến toàn bộ ảnh ăn nhập với nhau.
- Bo góc lớn và đồng bộ (24–32px cho khung, 16–20px cho card).
- Khoảng trắng (padding) rộng, chữ đậm nhưng ít chữ.

Các mã màu trên mình ước lượng bằng mắt từ ảnh, nên muốn khớp chính xác thì dùng công cụ lấy màu (eyedropper) trên ảnh gốc rồi thay vào.

Bạn đang dùng Tailwind hay CSS thường với React? Mình chuyển sang đúng dạng đó cho bạn dán vào được luôn.
