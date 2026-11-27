# 🍽️ FOOD STORE - Hệ thống Đặt đồ ăn trực tuyến (Fullstack)

Đồ án cuối kỳ học phần **Phát triển ứng dụng Web (PROG2008)**. Hệ thống xây dựng theo kiến trúc Client-Server tách biệt, hỗ trợ đầy đủ quy trình duyệt thực đơn, tìm kiếm, lọc, phân trang, đặt hàng cho Khách hàng và quản trị toàn diện (CRUD món ăn, duyệt đơn, thống kê doanh thu) cho Quản trị viên.

## 🛠️ Công nghệ sử dụng
* **Frontend:** HTML5, CSS3 (Responsive Design), Vanilla JavaScript (Fetch API, LocalStorage).
* **Backend:** ASP.NET Core Web API (.NET 10), Entity Framework Core.
* **Cơ sở dữ liệu:** Microsoft SQL Server (`FoodStoreDB`).
* **Bảo mật:** Mã hóa mật khẩu một chiều với **BCrypt.Net-Next**, xác thực & phân quyền dựa trên **JWT (JSON Web Token)**.

---

## 📁 Cấu trúc thư mục
```text
Food_Store_Preview/
├── Backend/                 # Mã nguồn ASP.NET Core Web API (.NET 10)
│   ├── Controllers/         # Auth, Products, Orders, Stats Controllers
│   ├── Data/                # AppDbContext kết nối SQL Server
│   ├── Models/              # Các thực thể dữ liệu (Entities)
│   ├── Program.cs           # Cấu hình CORS, JWT, EF Core
│   └── appsettings.Example.json
├── Database/                # Script khởi tạo CSDL và dữ liệu mẫu
│   └── Database_FoodStore.sql
├── Frontend/                # Giao diện người dùng tĩnh
│   ├── index.html
│   ├── style.css
│   └── script.js
└── README.md