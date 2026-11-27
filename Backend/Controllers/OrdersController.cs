using System.Security.Claims;
using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    public OrdersController(AppDbContext db) => _db = db;

    public record CartItemDto(int ProductID, int Quantity);
    public record CreateOrderDto(string Phone, string ShippingAddress, List<CartItemDto> Items);
    public record UpdateStatusDto(string Status);

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> CreateOrder(CreateOrderDto dto)
    {
        if (dto.Items == null || !dto.Items.Any())
            return BadRequest(new { message = "Giỏ hàng trống." });
        if (string.IsNullOrWhiteSpace(dto.Phone) || string.IsNullOrWhiteSpace(dto.ShippingAddress))
            return BadRequest(new { message = "Vui lòng nhập đầy đủ số điện thoại và địa chỉ giao hàng." });

        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var productIds = dto.Items.Select(i => i.ProductID).ToList();
        var products = await _db.Products.Where(p => productIds.Contains(p.ProductID)).ToListAsync();

        decimal total = 0;
        var details = new List<OrderDetail>();

        foreach (var item in dto.Items)
        {
            var prod = products.FirstOrDefault(p => p.ProductID == item.ProductID);
            if (prod == null || item.Quantity <= 0) continue;

            total += prod.Price * item.Quantity;
            details.Add(new OrderDetail
            {
                ProductID = prod.ProductID,
                Quantity = item.Quantity,
                UnitPrice = prod.Price
            });
        }

        var order = new Order
        {
            UserID = userId,
            Phone = dto.Phone.Trim(),
            ShippingAddress = dto.ShippingAddress.Trim(),
            TotalAmount = total,
            Status = "Chờ xác nhận",
            OrderDetails = details
        };

        _db.Orders.Add(order);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Đặt hàng thành công!", orderId = order.OrderID, totalAmount = total });
    }

    [Authorize]
    [HttpGet("my-orders")]
    public async Task<IActionResult> GetMyOrders()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var orders = await _db.Orders
            .Where(o => o.UserID == userId)
            .OrderByDescending(o => o.OrderDate)
            .Select(o => new
            {
                o.OrderID,
                o.OrderDate,
                o.TotalAmount,
                o.Phone,
                o.ShippingAddress,
                o.Status,
                ItemsCount = o.OrderDetails.Sum(d => d.Quantity)
            })
            .ToListAsync();

        return Ok(orders);
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<IActionResult> GetAllOrders()
    {
        var orders = await _db.Orders
            .OrderByDescending(o => o.OrderDate)
            .Join(_db.Users, o => o.UserID, u => u.UserID, (o, u) => new
            {
                o.OrderID,
                CustomerName = u.FullName,
                o.Phone,
                o.ShippingAddress,
                o.OrderDate,
                o.TotalAmount,
                o.Status
            })
            .ToListAsync();

        return Ok(orders);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateOrderStatus(int id, UpdateStatusDto dto)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order == null) return NotFound();

        order.Status = dto.Status;
        await _db.SaveChangesAsync();
        return Ok(new { message = "Đã cập nhật trạng thái đơn hàng." });
    }
}