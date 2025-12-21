import jwt from "jsonwebtoken";

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "inventory_secret_key_2024");
      req.user = decoded;
    } catch (error) {
      // Token exists but invalid - continue as public user
      req.user = null;
    }
  } else {
    req.user = null;
  }
  next();
};

export const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      success: false,
      message: "Authentication required" 
    });
  }
  next();
};

export const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      success: false,
      message: "Authentication required" 
    });
  }
  if (req.user.userType !== 'admin') {
    return res.status(403).json({ 
      success: false,
      message: "Admin access required" 
    });
  }
  next();
};