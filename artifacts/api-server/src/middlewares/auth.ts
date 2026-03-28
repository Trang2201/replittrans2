import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "motorbike_rental_secret_2024";

export interface AuthUser {
  id_taikhoan: number;
  ten_tai_khoan: string;
  vai_tro: "khach" | "nhanvien" | "admin";
  id_khach?: number;
  id_nhanvien?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized", message: "Token không hợp lệ" });
    return;
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized", message: "Token đã hết hạn hoặc không hợp lệ" });
  }
}

export function requireStaff(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.user?.vai_tro !== "nhanvien" && req.user?.vai_tro !== "admin") {
      res.status(403).json({ error: "Forbidden", message: "Chỉ nhân viên mới có quyền thực hiện thao tác này" });
      return;
    }
    next();
  });
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.user?.vai_tro !== "admin") {
      res.status(403).json({ error: "Forbidden", message: "Chỉ Admin mới có quyền thực hiện thao tác này" });
      return;
    }
    next();
  });
}

export function generateToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: "7d" });
}

export { JWT_SECRET };
