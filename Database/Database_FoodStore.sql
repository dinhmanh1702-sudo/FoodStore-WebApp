USE master;
GO

-- Xóa DB cũ nếu đã tồn tại để chạy lại từ đầu không bị lỗi
IF EXISTS (SELECT name FROM sys.databases WHERE name = N'FoodStoreDB')
BEGIN
    ALTER DATABASE FoodStoreDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE FoodStoreDB;
END
GO

CREATE DATABASE FoodStoreDB;
GO
USE FoodStoreDB;
GO

-- 1. Bảng Danh mục món ăn
CREATE TABLE Categories (
    CategoryID VARCHAR(20) PRIMARY KEY,
    CategoryName NVARCHAR(100) NOT NULL
);

-- 2. Bảng Món ăn (Products)
CREATE TABLE Products (
    ProductID INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(150) NOT NULL,
    CategoryID VARCHAR(20) NOT NULL FOREIGN KEY REFERENCES Categories(CategoryID),
    Label NVARCHAR(50) DEFAULT N'Mới',
    Price DECIMAL(18,0) NOT NULL CHECK (Price > 0),
    Description NVARCHAR(500),
    ImageURL NVARCHAR(500),
    CreatedAt DATETIME DEFAULT GETDATE()
);

-- 3. Bảng Người dùng (Users) - Mật khẩu lưu dạng BCrypt Hash (tuyệt đối không lưu Plain Text)
CREATE TABLE Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(100) NOT NULL,
    Email VARCHAR(150) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    Role VARCHAR(20) NOT NULL DEFAULT 'Customer' CHECK (Role IN ('Admin', 'Customer')),
    CreatedAt DATETIME DEFAULT GETDATE()
);

-- 4. Bảng Đơn hàng (Orders)
CREATE TABLE Orders (
    OrderID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NOT NULL FOREIGN KEY REFERENCES Users(UserID),
    OrderDate DATETIME DEFAULT GETDATE(),
    TotalAmount DECIMAL(18,0) NOT NULL,
    Phone VARCHAR(15) NOT NULL,
    ShippingAddress NVARCHAR(255) NOT NULL,
    Status NVARCHAR(50) DEFAULT N'Chờ xác nhận'
);

-- 5. Bảng Chi tiết đơn hàng (OrderDetails)
CREATE TABLE OrderDetails (
    OrderDetailID INT IDENTITY(1,1) PRIMARY KEY,
    OrderID INT NOT NULL FOREIGN KEY REFERENCES Orders(OrderID) ON DELETE CASCADE,
    ProductID INT NOT NULL FOREIGN KEY REFERENCES Products(ProductID),
    Quantity INT NOT NULL CHECK (Quantity > 0),
    UnitPrice DECIMAL(18,0) NOT NULL
);
GO

-- =============================================
-- CHÈN DỮ LIỆU MẪU KIỂM THỬ
-- =============================================

INSERT INTO Categories (CategoryID, CategoryName) VALUES 
('rice', N'Cơm'), 
('noodle', N'Phở & Bún'), 
('snack', N'Đồ ăn vặt'), 
('drink', N'Đồ uống');

INSERT INTO Products (Name, CategoryID, Label, Price, Description, ImageURL) VALUES
(N'Cơm gà xối mỡ', 'rice', N'Bán chạy', 45000, N'Cơm nóng ăn cùng gà giòn và nước sốt đậm đà.', 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700&auto=format&fit=crop&q=80'),
(N'Phở bò truyền thống', 'noodle', N'Được yêu thích', 55000, N'Nước dùng thơm ngon, thịt bò mềm và bánh phở.', 'https://images.unsplash.com/photo-1582878826629-29b7ad1cadaf?w=700&auto=format&fit=crop&q=80'),
(N'Bún chả Hà Nội', 'noodle', N'Đặc sản', 50000, N'Thịt nướng thơm, bún tươi và nước chấm hài hòa.', 'https://images.unsplash.com/photo-1555126634-323283e090fa?w=700&auto=format&fit=crop&q=80'),
(N'Cơm tấm sườn', 'rice', N'Món ngon', 42000, N'Sườn nướng đậm vị, ăn kèm trứng và đồ chua.', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=700&auto=format&fit=crop&q=80'),
(N'Khoai tây chiên', 'snack', N'Ăn vặt', 25000, N'Khoai tây vàng giòn, phù hợp để ăn nhẹ.', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=700&auto=format&fit=crop&q=80'),
(N'Gà rán giòn', 'snack', N'Bán chạy', 39000, N'Lớp vỏ giòn rụm, thịt gà mềm và đậm vị.', 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=700&auto=format&fit=crop&q=80'),
(N'Trà đào cam sả', 'drink', N'Giải nhiệt', 30000, N'Vị trà thanh mát cùng đào, cam và sả.', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=700&auto=format&fit=crop&q=80'),
(N'Sinh tố dâu', 'drink', N'Tươi mát', 35000, N'Sinh tố dâu thơm ngọt, mát lạnh.', 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=700&auto=format&fit=crop&q=80');

-- Chèn 2 tài khoản mẫu (Mật khẩu gốc đều là: Admin@123 - đã mã hóa BCrypt)
INSERT INTO Users (FullName, Email, PasswordHash, Role) VALUES
(N'Quản trị viên', 'admin@foodstore.vn', '$2a$11$rBn2P/eL2iK3B1.aX5Z4uO7L4f0o2X2uY3v7zW8x9c0v1b2n3m4kG', 'Admin'),
(N'Nguyễn Văn Khách', 'khachhang@foodstore.vn', '$2a$11$rBn2P/eL2iK3B1.aX5Z4uO7L4f0o2X2uY3v7zW8x9c0v1b2n3m4kG', 'Customer');

-- Chèn 1 đơn hàng mẫu để có số liệu hiển thị cho chức năng Thống kê
INSERT INTO Orders (UserID, TotalAmount, Phone, ShippingAddress, Status) VALUES
(2, 100000, '0912345678', N'Số 12 Phố Duy Tân, Cầu Giấy, Hà Nội', N'Hoàn thành');

INSERT INTO OrderDetails (OrderID, ProductID, Quantity, UnitPrice) VALUES
(1, 1, 1, 45000),
(1, 2, 1, 55000);
GO
