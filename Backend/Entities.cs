using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Backend.Models;

public class Category
{
    [Key] public string CategoryID { get; set; } = "";
    public string CategoryName { get; set; } = "";
}

public class Product
{
    [Key] public int ProductID { get; set; }
    public string Name { get; set; } = "";
    public string CategoryID { get; set; } = "";
    public string Label { get; set; } = "Mới";
    [Column(TypeName = "decimal(18,0)")] public decimal Price { get; set; }
    public string? Description { get; set; }
    public string? ImageURL { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.Now;
}

public class User
{
    [Key] public int UserID { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "Customer";
    public DateTime CreatedAt { get; set; } = DateTime.Now;
}

public class Order
{
    [Key] public int OrderID { get; set; }
    public int UserID { get; set; }
    public DateTime OrderDate { get; set; } = DateTime.Now;
    [Column(TypeName = "decimal(18,0)")] public decimal TotalAmount { get; set; }
    public string Phone { get; set; } = "";
    public string ShippingAddress { get; set; } = "";
    public string Status { get; set; } = "Chờ xác nhận";
    public List<OrderDetail> OrderDetails { get; set; } = new();
}

public class OrderDetail
{
    [Key] public int OrderDetailID { get; set; }
    public int OrderID { get; set; }
    public int ProductID { get; set; }
    public int Quantity { get; set; }
    [Column(TypeName = "decimal(18,0)")] public decimal UnitPrice { get; set; }
}