import { Request, Response } from "express";
import User from "../models/User";

export const createUser = async (req: Request, res: Response): Promise<any> => {
  try {
    const u = await User.create(req.body);
    return res.status(201).json(u);
  } catch (err: any) {
    console.error(err);
    return res.status(400).json({ message: err.message });
  }
};

export const listUsers = async (req: Request, res: Response): Promise<any> => {
  try {
    const users = await User.find().lean();
    return res.json(users);
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ message: "Failed to list users" });
  }
};
