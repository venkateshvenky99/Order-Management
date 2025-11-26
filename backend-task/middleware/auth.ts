import { Request, Response, NextFunction } from "express";
import jwt, { TokenExpiredError, JsonWebTokenError } from "jsonwebtoken";

declare module "express-serve-static-core" {
  interface Request {
    orgid?: string;
    orgname?: string;
  }
}

export default function (req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || "";
    // console.log("Auth header:", authHeader);

    const token =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;

    // console.log("Extracted token (len):", token ? token.length : token);

    if (!token) {
      return res.status(401).json({ message: "No token provided or wrong header format. Use: Authorization: Bearer <token>" });
    }

    const secret = process.env.JWT_SECRET || "dev_jwt";

    let decoded: any;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err: any) {
      if (err instanceof TokenExpiredError) {
        return res.status(401).json({ message: "Token expired" });
      }
      if (err instanceof JsonWebTokenError) {
        return res.status(401).json({ message: `Invalid token: ${err.message}` });
      }
      console.error("Unexpected JWT verify error:", err);
      return res.status(401).json({ message: "Invalid token" });
    }

    req.orgid = decoded?.orgid;
    req.orgname = decoded?.orgname;

    return next();
  } catch (err: any) {
    console.error("Auth middleware unexpected error:", err);
    return res.status(500).json({ message: "Auth middleware error" });
  }
}
