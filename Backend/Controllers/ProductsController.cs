using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;
    public ProductsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetProducts(
        [FromQuery] string? search,
        [FromQuery] string? category,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 8)
    {
        var query = _db.Products.AsQueryable();

        if (!string.IsNullOrWhiteSpace(category) && category != "all")
            query = query.Where(p => p.CategoryID == category);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var kw = search.Trim().ToLower();
            query = query.Where(p => p.Name.ToLower().Contains(kw) || (p.Description != null && p.Description.ToLower().Contains(kw)));
        }

        var totalItems = await query.CountAsync();
        var totalPages = (int)Math.Ceiling(totalItems / (double)pageSize);
        if (page < 1) page = 1;

        var items = await query
            .OrderByDescending(p => p.ProductID)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(new { items, totalItems, totalPages, currentPage = page });
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> CreateProduct(Product dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name) || dto.Price <= 0)
            return BadRequest(new { message = "Tên món ăn và giá (> 0) không hợp lệ." });

        if (string.IsNullOrWhiteSpace(dto.ImageURL))
            dto.ImageURL = dto.CategoryID == "drink"
                ? "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=700&auto=format&fit=crop&q=80"
                : "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=700&auto=format&fit=crop&q=80";

        dto.CreatedAt = DateTime.Now;
        _db.Products.Add(dto);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Thêm món thành công!", product = dto });
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateProduct(int id, Product dto)
    {
        var product = await _db.Products.FindAsync(id);
        if (product == null) return NotFound(new { message = "Không tìm thấy món ăn." });

        if (string.IsNullOrWhiteSpace(dto.Name) || dto.Price <= 0)
            return BadRequest(new { message = "Tên món ăn và giá (> 0) không hợp lệ." });

        product.Name = dto.Name.Trim();
        product.Price = dto.Price;
        product.CategoryID = dto.CategoryID;
        product.Label = string.IsNullOrWhiteSpace(dto.Label) ? product.Label : dto.Label;
        product.Description = dto.Description ?? product.Description;
        if (!string.IsNullOrWhiteSpace(dto.ImageURL)) product.ImageURL = dto.ImageURL;

        await _db.SaveChangesAsync();
        return Ok(new { message = "Cập nhật món thành công!", product });
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteProduct(int id)
    {
        var product = await _db.Products.FindAsync(id);
        if (product == null) return NotFound(new { message = "Không tìm thấy món ăn." });

        try
        {
            _db.Products.Remove(product);
            await _db.SaveChangesAsync();
            return Ok(new { message = "Đã xóa món ăn." });
        }
        catch
        {
            return BadRequest(new { message = "Không thể xóa món ăn này vì đã có trong đơn hàng lịch sử." });
        }
    }
}