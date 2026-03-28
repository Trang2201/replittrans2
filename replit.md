# Motorbike Rental System (MotoRent)

## Overview

A complete full-stack Vietnamese motorbike rental management system with role-based access control (khach/nhanvien/admin), JWT authentication, and comprehensive management dashboards.

## Admin Dashboard Panels (20 panels total)
Sidebar structure: **Dashboard** | **KINH DOANH** (DonThue, KhachHang, GiayTo, HopDong, HoaDon, KhuyenMai) | **TÀI SẢN** (Xe, PhuKien, HinhAnhXe) | **VẬN HÀNH** (LichCongViec, CongViec, BaoTri, DuLieuXe) | **HỖ TRỢ** (TinNhan, Ticket) | **NHÂN SỰ** (NhanVien, TaiKhoan) | **HỆ THỐNG** (ThongBaoNoiBo) | **BÁO CÁO** (BaoCaoThongKe)

### GiayToPanel (Fixed)
- Filterable by status (cho_duyet, hop_le, khong_hop_le)
- Shows person name (ten_nguoilai) from JOIN with NguoiLai
- Approve → `hop_le`, Reject → `khong_hop_le` via correct `PUT /giayto/:id/trang-thai`

### HopDongPanel (Rebuilt)
- Enriched list: Mã HĐ (HDD00001 format), Tên khách, SĐT, Tên xe, Ngày tạo, Tổng tiền, Tiền cọc, Trạng thái
- Click → contract detail modal with:
  - Info card: customer, vehicle, dates, financial summary
  - **Hóa đơn tab**: list of invoices (clickable → payment popup with method selection)
  - **Checklist tab**: PhuKien checkboxes (Thiếu/Hư + cost inputs), vehicle damage, late/extension fees, "Tính tiền & Tạo hóa đơn" button
  - Calculation result shows refund amount (green) or extra payment needed (amber)

### HoaDonPanel (Rebuilt)
- Enriched list: Mã HĐ (P00001 format), Tên khách, Mã hợp đồng (HDD format), Loại (Tiền cọc/Thanh toán thêm/Hoàn tiền), Số tiền, Trạng thái, Ngày
- "Thanh toán" → modal with payment method selection (Tiền mặt/Chuyển khoản/Thẻ)

### Other Notable Panels
- LichCongViec: Monthly calendar with task dots per day
- BaoCaoThongKe: Recharts BarChart (orders), AreaChart (revenue), PieChart (vehicle status)
- HinhAnhXe: URL-based upload, star main image, delete hover overlay
- TinNhan: Chat list per customer + real-time messaging
- Ticket: List + detail panel with inline reply form

## Customer Support Page (/ho-tro)
3 tabs: Chat (direct messaging with staff), Gửi yêu cầu (ticket creation + reply), Liên hệ (contact info + FAQ)

## Customer Booking & Contract Flow

**Order status progression**: `cho_xac_nhan` → `cho_ky_hop_dong` → (customer signs OTP) → `cho_nhan_xe` → (deposit paid) → `dang_thue` → `hoan_tat`

**Order Detail page** (`/don-thue/:id`) — ROLE-BASED:
- **Customer view**: Simplified info (bike card, time/location, cost breakdown) + action buttons:
  - `cho_xac_nhan`: "Hủy đơn" button
  - `cho_ky_hop_dong`: "Ký hợp đồng" → OTP modal (OTP returned in API response for demo)
  - After signing: "Đặt cọc" → deposit modal (online bank transfer OR cash)
- **Staff/Admin view**: 5-tab layout:
  - **Thông tin đơn**: Xe info, time/location, financial summary, status action buttons
  - **Khách hàng**: Customer name, phone, email, CCCD, address
  - **Lịch sử**: Timeline of all actions (status changes, creation, cancellation) from LichSuDonThue table
  - **Hóa Đơn**: Rich-text invoice config editor (preview + toggles)
  - **Hợp Đồng**: Rich-text contract config editor (preview + toggles)

**Contract signing** (OTP flow):
1. Customer clicks "Ký hợp đồng" → frontend calls `POST /api/hopdong/:id/gui-otp`
2. API generates OTP, stores in-memory, returns OTP in response (demo mode - no SMS)
3. Customer enters OTP → calls `POST /api/hopdong/:id/ky`
4. On success: HopDong.trang_thai → "da_ky", DonThue → "cho_nhan_xe", HoaDon (coc) created

**Deposit flow**: Customer clicks "Đặt cọc" → choose Online or Trực tiếp → calls `POST /api/hopdong/:id/dat-coc`

**Promo codes** (client-side only): MOTO10 = 10% off, MOTO50K = 50,000đ off, WELCOME = 15% off

**Customer pages**:
- `/dashboard` – order list + status filter pills (Tất cả/Chờ xác nhận/Chờ ký HĐ/Chờ nhận xe/Đang thuê/Hoàn tất/Đã hủy)
- `/tai-khoan` – profile page (view/edit name, phone, address; change password)
- Navbar customer dropdown: Tài khoản cá nhân → /tai-khoan, Đơn thuê của tôi → /dashboard, Giỏ hàng

## Create Order Page (/admin/don-thue/tao-moi)
Full page (replaces old modal) with:
- **Customer section**: Toggle between "Khách có sẵn" (live search by name/phone with dropdown) and "Tạo khách mới" (name, phone, email, address)
- **Time & location section**: datetime-local pickers for ngay_thue/ngay_tra, noi_nhan_xe, noi_tra_xe; auto-shows rental duration (0.5/1/N days)
- **Vehicle grid**: Loads all vehicles; after both dates are selected calls `GET /api/xe/booked` (batch availability check); booked vehicles are disabled with red "Đã đặt" label; per-vehicle card with image, name, license plate, color, price/day
- **Driver info section**: Optional driver name and phone fields
- **Right summary panel**: Sticky panel showing selected customer, vehicle, dates, price breakdown (giá/ngày × days), deposit 1,000,000đ, total, and submit button
- Auth protected: redirects to /dang-nhap if unauthenticated, /dashboard if not staff/admin

## Key Backend Routes Added
- `GET /api/xe/booked?ngay_thue&ngay_tra` – batch returns all booked xe IDs for a date range (excludes huy/hoan_tat orders)
- `GET /api/xe/:id/availability?ngay_thue&ngay_tra` – per-vehicle availability check (true/false)
- `POST /api/khachhang` – create new customer (requireStaff)
- `GET /tinnhan/mine` – customer's own messages (requireAuth, id_khach from JWT)
- `POST /tinnhan` – updated to requireAuth (works for both khach and nhanvien)
- `GET /hopdong` – list contracts
- `GET /dashboard/analytics` – 6-month chart data (months + xe_by_status)
- `GET /xe/:id/hinhanh` – list images for a vehicle
- `PUT /xe/:id_xe/hinhanh/:id_anh/anh-chinh` – set main image
- `POST /hopdong/:id/gui-otp` – generate & return OTP for contract signing (demo)
- `POST /hopdong/:id/ky` – verify OTP and mark contract as signed
- `POST /hopdong/:id/dat-coc` – mark deposit as paid (online/truc_tiep)
- `DELETE /giohang/xoa-xe/:id_xe` – remove cart item by bike ID
- `PUT /taikhoan/ho-so` – update customer profile (ten, sdt, dia_chi)
- `POST /taikhoan/doi-mat-khau` – change password (requires mat_khau_cu + mat_khau_moi)

## Key Auth Notes
- **Field names**: `ten_tai_khoan` (username), `vai_tro` (role), `ten` (full name), `sdt` (phone)
- **Roles**: `khach` (customer → /dashboard), `nhanvien` (staff → /staff), `admin` (→ /admin)
- **Admin seed**: auto-seeded on startup — `admin/123456`
- **OTP**: stored in-memory Map (lib/otp-store.ts), not in DB
- **Login redirect**: uses `window.location.href` for reliable hard navigation after JWT login
- **Auth context**: uses direct `fetch` (NOT generated hooks) — generated UserProfile type uses old field names
- **DO NOT use** `useGetMe` or generated auth hooks — use `useAuth()` from `lib/auth-context.tsx`

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/motorbike-rental)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Authentication**: JWT (jsonwebtoken + bcryptjs)
- **Validation**: Zod (zod/v4), drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **File upload**: Multer

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080, path /api)
│   └── motorbike-rental/   # React + Vite frontend (port 21314, path /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/
└── pnpm-workspace.yaml
```

## Database (23 Tables)

All tables use PascalCase names with snake_case columns (no Vietnamese accents in identifiers).
Schema follows strict spec — exact field names, ENUMs enforced at DB level.

1. **PhanKhuc** - Customer segments (ten, mo_ta, min_so_lan_thue, min_tong_tien)
2. **KhachHang** - Customers (id_phankhuc FK, ten, sdt, email, gioi_tinh, quoc_tich, dia_chi)
3. **NhanVien** - Staff (ten, sdt, email)
4. **TaiKhoan** - Accounts (ten_tai_khoan unique, mat_khau, vai_tro ENUM, id_khach FK, id_nhanvien FK, trang_thai ENUM)
5. **Xe** - Motorbikes (ten_xe, hang_xe, loai_xe, bien_so, gia_thue, mo_ta, giay_to_xe, trang_thai ENUM, hien_thi)
6. **HinhAnhXe** - Bike images (id_anh PK, id_xe FK, url, thu_tu, la_anh_chinh)
7. **PhuKien** - Accessories (ten_phu_kien, trang_thai, tinh_trang)
8. **GioHang** - Cart (id_khach FK)
9. **ChiTietGioHang** - Cart items (ngay_thue, ngay_tra)
10. **NguoiLai** - Drivers (id_khach FK, ten)
11. **GiayTo** - Documents (loai_giay_to, file_anh, trang_thai ENUM, ghi_chu, thoi_gian_cap_nhat)
12. **DonThue** - Rental orders (id_don PK, ngay_dat, han_ky_hop_dong, tong_tien_du_kien, tien_coc, trang_thai ENUM)
13. **ChiTietDonThue** - Order line items (id_don FK, ngay_thue, ngay_tra, noi_nhan_xe, noi_tra_xe)
14. **HopDong** - Contracts (id_don FK, trang_thai ENUM)
15. **HoaDon** - Invoices (id_hopdong FK, so_tien, loai_thanh_toan, thoi_gian, trang_thai ENUM)
16. **BaoTri** - Maintenance (loai_bao_tri, ngay_bat_dau, mo_ta, hinh_anh, trang_thai ENUM)
17. **DuLieuXe** - Bike data logs (id_dulieu PK, id_don FK, km_ban_dau, km_ket_thuc, tong_quang_duong, muc_nhien_lieu)
18. **CongViec** - Work tasks (id_don FK, loai, ngay_bat_dau, ngay_ket_thuc_du_kien, trang_thai ENUM)
19. **Ticket** - Support tickets (tieu_de, noi_dung, hinh_anh, do_uu_tien, trang_thai ENUM)
20. **PhanHoiTicket** - Ticket replies (id_khach FK, id_nhanvien FK, nguoi_gui, noi_dung, thoi_gian_gui)
21. **TinNhan** - Chat (id_chat PK, id_khach FK, id_nhanvien FK, noi_dung, thoi_gian_gui)
22. **DanhGia** - Reviews (id_don FK, so_sao, hinh_anh, phan_hoi, id_nhanvien, thoi_gian_phan_hoi)
23. **KhuyenMai** - Promos (ten_ma, gia_tri, mo_ta, ngay_ap_dung, ngay_ket_thuc)
24. **LichSuDonThue** - Order history log (id_don FK, hanh_dong, noi_dung, nguoi_thuc_hien, thoi_gian)

## API Routes

All routes at `/api/`:

- `POST /auth/register` - Register (khach_hang or nhan_vien)
- `POST /auth/login` - Login → JWT token
- `GET /auth/me` - Get profile (authenticated)
- `POST /auth/otp/send` - Send OTP
- `POST /auth/otp/verify` - Verify OTP
- `GET /xe` - List bikes (public, filterable)
- `GET /xe/:id` - Bike detail with accessories/reviews
- `POST /xe` - Create bike (staff)
- `PUT /xe/:id` - Update bike (staff)
- `GET /donthue` - List orders (own for customers, all for staff) — includes ten_khach, sdt, ten_xe via joins; supports ?search=DH00001 or SĐT, ?tu_ngay, ?den_ngay
- `POST /donthue` - Create order (customer, prevents double booking)
- `POST /donthue/admin` - Create order (staff/admin, bypasses customer requirement)
- `GET /donthue/:id` - Order detail with contract/invoices/khach_hang
- `PUT /donthue/:id/trang-thai` - Update status (staff), logs to LichSuDonThue
- `POST /donthue/:id/huy` - Cancel order, logs to LichSuDonThue
- `GET /donthue/:id/lich-su` - Get order history timeline (auth required)
- `POST /donthue/:id/lich-su` - Add history entry (staff)
- `GET /hopdong/:id` - Get contract
- `POST /hopdong/:id/ky` - Sign contract with OTP
- `GET /hoadon` - List invoices
- `POST /hoadon/:id/thanh-toan` - Pay invoice
- `GET/POST /ticket` - Support tickets
- `POST /ticket/:id/reply` - Reply to ticket
- `GET/POST /baotri` - Maintenance records (staff)
- `GET /khuyenmai` - Public promotions
- `POST /khuyenmai/apply` - Apply promo code
- `POST /danhgia` - Create review
- `GET /giohang` - Get cart
- `POST /giohang/them` - Add to cart
- `DELETE /giohang/xoa/:id` - Remove from cart
- `GET /dashboard/stats` - Dashboard stats (staff)
- `GET /khachhang` - List customers (staff)
- `GET /nhanvien` - List staff (staff)
- `POST /nhanvien` - Create staff + TaiKhoan (admin)
- `PUT /nhanvien/:id/trang-thai` - Activate/deactivate staff account (admin)
- `POST /upload/giayta` - Upload document (multipart)
- `GET /phukien` - List accessories (staff)
- `POST /phukien` - Create accessory (staff)
- `PUT /phukien/:id` - Update accessory (staff)
- `DELETE /phukien/:id` - Delete accessory (staff)
- `GET /giayto` - List documents for review (staff)
- `PUT /giayto/:id/trang-thai` - Approve/reject document (staff)
- `GET /dulieu` - List vehicle data logs (staff)
- `POST /dulieu` - Log km/fuel data (staff)
- `GET /congviec` - List work tasks (staff)
- `POST /congviec` - Create task (staff)
- `PUT /congviec/:id` - Update task status (staff)
- `GET /tinnhan` - List messages (staff)
- `GET /tinnhan/conversations` - List conversation threads (staff)
- `POST /tinnhan` - Send message reply (staff)
- `GET /taikhoan` - List all accounts (admin)
- `PUT /taikhoan/:id/trang-thai` - Toggle account active/inactive (admin)
- `GET /khuyenmai/all` - List all promos (staff)
- `POST /khuyenmai` - Create promo code (staff)

## Status Values (Vietnamese)

- **Xe.trang_thai**: san_sang, da_dat, dang_su_dung, dang_bao_tri, ngung_hoat_dong
- **DonThue.trang_thai**: cho_xac_nhan, da_xac_nhan, cho_ky_hop_dong, cho_nhan_xe, dang_thue, huy, hoan_tat
- **HopDong.trang_thai**: chua_ky, da_ky, da_hoan_thanh
- **HoaDon.trang_thai**: nhap, cho_thanh_toan, da_thanh_toan
- **BaoTri.trang_thai**: cho_xu_ly, dang_bao_tri, hoan_thanh, huy
- **Ticket.trang_thai**: cho_tiep_nhan, da_tiep_nhan, dang_xu_ly, da_xu_ly, da_dong

## Frontend Pages

- `/` - Homepage (hero, featured bikes, how it works)
- `/xe` - Bike listing with search and filters
- `/xe/:id` - Bike detail (specs, photos, reviews)
- `/dang-nhap` - Login
- `/dang-ky` - Register
- `/dat-xe` - Booking page (date picker, promo code)
- `/dashboard` - Customer dashboard (orders, contracts, tickets)
- `/staff` - Staff dashboard (stats, pending orders, maintenance)
- `/don-thue/:id` - Order detail
- `/hop-dong/:id` - Contract signing with OTP
- `/admin` - Admin dashboard (18 panels: Tổng quan, Đơn thuê, Khách hàng, Hóa đơn, Khuyến mãi, Xe, Phụ kiện, Hình ảnh xe, Dữ liệu xe, Bảo trì, Công việc, Giấy tờ, Ticket, Tin nhắn, Nhân viên, Tài khoản, Doanh thu, Thông báo nội bộ)

## Authentication

- JWT tokens stored in localStorage as 'token'
- TaiKhoan.vai_tro ENUM: 'khach' | 'nhanvien' | 'admin'
- TaiKhoan.trang_thai ENUM: 'active' | 'inactive'
- OTP for contract signing (6 digits, 10 min expiry)
- Development: OTP is logged to server console
- TaiKhoan links to KhachHang via id_khach FK and NhanVien via id_nhanvien FK (nullable)

## Business Rules

- Double booking prevention: checks for overlapping active orders before creating
- Auto bike status lifecycle: san_sang → da_dat → dang_su_dung → san_sang
- Contract must be signed within 24h or auto-cancelled
- Deposit = 30% of total rental cost
- Promo codes: percentage or fixed amount, with minimum order condition
