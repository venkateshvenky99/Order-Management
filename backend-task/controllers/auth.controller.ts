import { Request, Response } from "express";
import Organization from "../models/Organization";
import User from "../models/User";
import jwt from "jsonwebtoken";

export const orgLogin = async (req: Request, res: Response): Promise<any> => {
  try {
    const { orgid, password } = req.body as { orgid: string; password: string };

    if (!orgid || !password) {
      return res.status(400).json({ message: "orgid and password required" });
    }

    const org: any = await Organization.findOne({ orgid });
    const user: any = await User.findOne({ userEmail: orgid });

    if (!org && !user) {
      return res.status(401).json({ message: "Invalid orgid or email" });
    }

    // Organization login
    if (org) {
      const valid = await org.verifyPassword(password);
      if (!valid) {
        return res.status(401).json({ message: "Wrong password" });
      }

      const token = jwt.sign(
        { orgid: org.orgid, orgname: org.orgname },
        process.env.JWT_SECRET || "dev_jwt",
        { expiresIn: "7d" }
      );

      return res.json({
        message: "Organization login successful",
        token,
        org: {
          orgid: org.orgid,
          orgname: org.orgname,
        },
      });
    }

    // User login
    if (user) {
      const validUser = await user.verifyPassword(password);
      if (!validUser) {
        return res.status(401).json({ message: "Wrong password" });
      }

      return res.json({
        message: "User verified",
        user: {
          userName: user.userName,
          userEmail: user.userEmail,
        },
      });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};
