import { Request, Response } from "express";
import Order from "../models/Order";
import Product from "../models/Product";
import mongoose from "mongoose";

function bulkupload(year: number, monthIndex: number, day: number) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return Math.min(day, lastDay);
}

export const createOrder = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const { orgid, productid, quantity, user } = req.body as {
      orgid: string;
      productid: string;
      quantity: number;
      user?: { name?: string; email?: string };
    };

    if (typeof quantity !== "number" || quantity <= 0) {
      return res
        .status(400)
        .json({ message: "Quantity must be a positive number" });
    }

    // basic validation
    // if (!orgid || !productid || !quantity) {
    //   return res
    //     .status(400)
    //     .json({ message: "orgid, productid and quantity are required" });
    // }

    if (!mongoose.Types.ObjectId.isValid(productid)) {
      return res.status(400).json({ message: "invalid productid" });
    }

    const qty = Number(quantity);
    // if (isNaN(qty) || qty < 1) {
    //   return res
    //     .status(400)
    //     .json({ message: "quantity must be a positive integer" });
    // }

    let userObj: { name?: string; email?: string } | undefined = undefined;
    if (user) {
      const name = user.name ? String(user.name).trim() : "";
      const email = user.email ? String(user.email).trim() : "";
      if (!name && !email) {
        return res
          .status(400)
          .json({ message: "if provided, user must include name or email" });
      }
      userObj = {};
      if (name) userObj.name = name;
      if (email) userObj.email = email;
    }

    const product = await Product.findById(productid).exec();
    if (!product) return res.status(400).json({ message: "product not found" });

    const unitprice = Number(product.productprice ?? 0);
    if (isNaN(unitprice) || unitprice <= 0) {
      return res
        .status(500)
        .json({ message: "product has invalid price configured" });
    }
    const amount = unitprice;

    const created = await Order.create({
      orgid,
      productid,
      quantity: qty,
      amount,
      ...(userObj ? { user: userObj } : {}),
    });

    const io = req.app && req.app.get ? (req.app.get("io") as any) : null;
    const room = `org_${orgid}`;
    const payload = {
      orderId: created._id,
      orgid: created.orgid,
      productid: created.productid,
      quantity: created.quantity,
      createdAt: created.createdAt,
      user: (created as any).user || null,
    };

    if (io) {
      io.to(room).emit("orderCreated", payload);
    }

    return res.status(201).json({ message: "Order created", order: created });
  } catch (err) {
    console.error("createOrder error:", err);
    return res.status(500).json({ message: "Order creation failed" });
  }
};

// export const listOrders = async (req: Request, res: Response): Promise<any> => {
//   try {
//     const orgid = (req as any).orgid || req.query.orgid;
//     if (!orgid) return res.status(401).json({ message: "unauthenticated" });

//     const orders = await Order.find({ orgid })
//       .populate("productid", "productname")
//       .sort({ createdAt: -1 })
//       .lean();

//     return res.json(orders);
//   } catch (err) {
//     console.error("listOrders error:", err);
//     return res.status(500).json({ message: "Failed to list orders" });
//   }
// };

// GET /api/orders?orgid=...&page=1&limit=100
export const listOrders = async (req: Request, res: Response): Promise<any> => {
  try {
    const orgid = (req as any).orgid || req.query.orgid;
    if (!orgid) return res.status(401).json({ message: "unauthenticated" });

    const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10));
    const limit = Math.min(
      1000,
      parseInt(String(req.query.limit ?? "1000"), 10)
    );
    const skip = (page - 1) * limit;

    const pipeline: any = [
      { $match: { orgid } },
      { $sort: { createdAt: -1 } },

      {
        $facet: {
          data: [
            { $skip: skip },
            { $limit: limit },

            {
              $lookup: {
                from: "products",
                localField: "productid",
                foreignField: "_id",
                as: "product",
              },
            },
            { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },

            {
              $project: {
                productid: 1,
                quantity: 1,
                amount: 1,
                createdAt: 1,
                user: 1,
                productname: "$product.productname",
              },
            },
          ],

          totalCount: [{ $count: "count" }],
        },
      },
    ];

    const result = await Order.aggregate(pipeline).allowDiskUse(true);

    const orders = result[0].data;
    const total = result[0].totalCount[0]?.count || 0;
    const pages = Math.ceil(total / limit);

    return res.json({ page, limit, total, pages, orders });
  } catch (err) {
    console.error("listOrders error:", err);
    return res.status(500).json({ message: "Failed to list orders" });
  }
};

export const getMonthlyAmountSum = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const monthQuery = String(req.query.month ?? "all");
    const orgid = (req as any).orgid || req.query.orgid;

    if (!orgid) {
      return res.status(400).json({ message: "orgid is required" });
    }

    const query: any = { orgid };
    if (monthQuery !== "all") {
      const [yearStr, monthStr] = monthQuery.split("-");
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10) - 1;

      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 1);

      query.createdAt = { $gte: start, $lt: end };
    }

    const orders = await Order.find(query)
      .populate("productid", "productname")
      .lean();

    const resultMap = new Map<string, { total: number; count: number }>();

    for (const o of orders) {
      const productObj = o.productid as any;
      const name = productObj?.productname || "Unknown Product";

      const amount = Number(o.amount ?? 0);
      if (amount <= 0) continue;

      const existing = resultMap.get(name) || { total: 0, count: 0 };
      existing.total += amount;
      existing.count += 1;
      resultMap.set(name, existing);
    }

    const output = Array.from(resultMap.entries()).map(([product, data]) => ({
      product,
      totalAmount: Number(data.total.toFixed(2)),
      count: data.count,
      month: monthQuery,
    }));

    output.sort((a, b) => b.totalAmount - a.totalAmount);

    return res.json(output);
  } catch (err) {
    console.error("getMonthlyAmountSum error:", err);
    return res.status(500).json({ message: "Failed to compute monthly sum" });
  }
};

export const getMonthlyAmount = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const orgid = (req as any).orgid || req.query.orgid;
    if (!orgid) return res.status(401).json({ message: "unauthenticated" });

    const monthQuery = String(req.query.month ?? "all");

    const match: any = { orgid };

    const pipeline: any[] = [
      { $match: match },
      {
        $lookup: {
          from: "products",
          localField: "productid",
          foreignField: "_id",
          as: "product",
        },
      },
      {
        $addFields: {
          month: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          productName: { $ifNull: ["$product.productname", "Unknown Product"] },
        },
      },
      {
        $group: {
          _id: { month: "$month", product: "$productName" },
          totalAmount: { $sum: { $multiply: [ { $ifNull: ["$amount", 0] }, { $ifNull: ["$quantity", 0] } ] } },
          // count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          month: "$_id.month",
          product: "$_id.product",
          totalAmount: { $round: ["$totalAmount", 2] },
          // count: 1,
        },
      },
      { $sort: { month: -1, totalAmount: -1 } },
    ];

    const results = await Order.aggregate(pipeline).exec();
    // const results = await Order.aggregate(pipeline).allowDiskUse(true).exec();

    return res.json(results);
  } catch (err) {
    console.error("getMonthlyAmount error:", err);
    return res.status(500).json({ message: "Failed to compute monthly sums" });
  }
};

export const bulkInsertOrders = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const orgid = (req.body.orgid as string) || (req.query.orgid as string);
    if (!orgid) return res.status(400).json({ message: "orgid is required" });

    const totalCount = Number(req.body.count ?? req.query.count ?? 100000);
    if (!Number.isInteger(totalCount) || totalCount < 1) {
      return res
        .status(400)
        .json({ message: "count must be a positive integer" });
    }

    const productIds =
      Array.isArray(req.body.productIds) && req.body.productIds.length > 0
        ? req.body.productIds
        : [
            "691ff7f056e71c3e64f002f4",
            "691ff7f056e71c3e64f002f5",
            "691ff7f056e71c3e64f002f6",
            "691ff7f056e71c3e64f002f7",
          ];

    const userObj = req.body.user || null;

    const emitSocket =
      String(req.query.emit ?? req.body.emit ?? "false") === "true";

    const BATCH_SIZE = 5000;

    const now = new Date();
    const baseDay = now.getDate();
    const baseHours = now.getHours();
    const baseMinutes = now.getMinutes();
    const baseSeconds = now.getSeconds();
    const baseMs = now.getMilliseconds();

    const products = await Product.find({ _id: { $in: productIds } }).lean();
    if (!products || products.length === 0) {
      return res
        .status(400)
        .json({ message: "No products found for given productIds" });
    }
    let insertedTotal = 0;
    const io = req.app && req.app.get ? (req.app.get("io") as any) : null;
    const room = `org_${orgid}`;

    const maxMonthBack = 11;

    for (let offset = 0; offset < totalCount; offset += BATCH_SIZE) {
      const batch: any[] = [];
      const limit = Math.min(BATCH_SIZE, totalCount - offset);

      for (let i = 0; i < limit; i++) {
        const prod = products[(offset + i) % products.length];
        const unitprice = Number(prod.productprice ?? 0) || 0;

        const quantity = Math.floor(Math.random() * 5) + 1;

        const amount = unitprice;

        const monthsBack = Math.floor(Math.random() * (maxMonthBack + 1));
        const targetDate = new Date(
          now.getFullYear(),
          now.getMonth() - monthsBack,
          1
        );
        const targetYear = targetDate.getFullYear();
        const targetMonthIndex = targetDate.getMonth();
        const finalDay = bulkupload(targetYear, targetMonthIndex, baseDay);
        const createdAt = new Date(
          targetYear,
          targetMonthIndex,
          finalDay,
          baseHours,
          baseMinutes,
          baseSeconds,
          baseMs
        );

        const doc: any = {
          orgid,
          productid: prod._id,
          quantity,
          amount,
          createdAt,
        };
        if (userObj) doc.user = userObj;

        batch.push(doc);
      }

      const inserted = await Order.insertMany(batch, { ordered: false });
      insertedTotal += inserted.length;

      if (emitSocket && io) {
        for (const c of inserted) {
          const payload = {
            orderId: c._id,
            orgid: c.orgid,
            productid: c.productid,
            quantity: c.quantity,
            createdAt: c.createdAt,
            user: (c as any).user || null,
          };
          io.to(room).emit("orderCreated", payload);
        }
      }

    }

    return res
      .status(201)
      .json({ message: "Bulk insert completed", inserted: insertedTotal });
  } catch (err) {
    console.error("bulkInsertOrders error:", err);
    return res.status(500).json({ message: "Bulk insert failed" });
  }
};
