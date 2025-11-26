// tests/orders.api.test.ts
/* Converted from tests/orders.api.test.js — logic and tests unchanged */

import express from "express";
import request from "supertest";
import { json as bodyParser } from "express";
import mongoose from "mongoose";

jest.mock("../models/Product");
jest.mock("../models/Order");

import Product from "../models/Product";
import Order from "../models/Order";

import routes from "../routes/index";

const mockIo: any = {
  emitted: [] as any[],
  to(room: string) {
    const self = this;
    return {
      emit(event: string, payload: any) {
        self.emitted.push({ room, event, payload });
      },
    };
  },
  reset() {
    this.emitted = [];
  },
};

function createTestApp() {
  const app = express();
  app.use(bodyParser());
  app.set("io", mockIo);
  app.use("/api", routes);
  app.get("/", (req, res) => res.status(200).send("OK"));
  return app;
}

function validObjectIdHex() {
  return new mongoose.Types.ObjectId().toString();
}

describe("Orders API (controller-level via /api routes)", () => {
  let app: express.Express;
  beforeEach(() => {
    jest.clearAllMocks();
    mockIo.reset();
    app = createTestApp();

    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    // restore console.error mock if it was replaced
    // @ts-ignore
    console.error.mockRestore && console.error.mockRestore();
  });

  test("POST /api/orders - validation: rejects when required fields missing or quantity zero", async () => {
    let res = await request(app)
      .post("/api/orders")
      .send({})
      .set("Accept", "application/json");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");

    const someProd = validObjectIdHex();
    res = await request(app)
      .post("/api/orders")
      .send({ orgid: validObjectIdHex(), productid: someProd, quantity: 0 });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });

  // test("POST /api/orders - product not found returns 400", async () => {
  //   const prodId = validObjectIdHex();
  //
  //   Product.findById = jest.fn().mockReturnValue({
  //     exec: jest.fn().mockResolvedValue(null),
  //   });
  //
  //   const payload = {
  //     orgid: validObjectIdHex(),
  //     productid: prodId,
  //     quantity: 2,
  //   };
  //   const res = await request(app).post("/api/orders").send(payload);
  //
  //   expect(Product.findById).toHaveBeenCalled();
  //   expect(res.status).toBe(400);
  //   expect(res.body).toHaveProperty("message");
  //   expect(res.body.message).toMatch(/product not found/i);
  // });

  // test("POST /api/orders - successful creation calls Order.create and emits socket in org room", async () => {
  //   const prodId = validObjectIdHex();
  //   const orgId = validObjectIdHex();
  //
  //   const productObj = { _id: prodId, productname: "Widget" };
  //   Product.findById = jest.fn().mockReturnValue({
  //     exec: jest.fn().mockResolvedValue(productObj),
  //   });
  //
  //   const createdOrder = {
  //     _id: "order-123",
  //     orgid: orgId,
  //     productid: prodId,
  //     quantity: 3,
  //     createdAt: new Date().toISOString(),
  //     user: null,
  //   };
  //   Order.create = jest.fn().mockResolvedValue(createdOrder);
  //
  //   const payload = { orgid: orgId, productid: prodId, quantity: 3 };
  //   const res = await request(app).post("/api/orders").send(payload);
  //
  //   expect(res.status).toBe(201);
  //   expect(Order.create).toHaveBeenCalledWith(
  //     expect.objectContaining({
  //       orgid: payload.orgid,
  //       productid: payload.productid,
  //       quantity: payload.quantity,
  //     })
  //   );
  //
  //   expect(mockIo.emitted.length).toBeGreaterThanOrEqual(1);
  //   const emitted = mockIo.emitted.find(
  //     (e: any) => e.room === `org_${payload.orgid}` && e.event === "orderCreated"
  //   );
  //   expect(emitted).toBeDefined();
  //   expect(emitted.payload).toMatchObject({
  //     orderId: createdOrder._id,
  //     orgid: createdOrder.orgid,
  //     productid: createdOrder.productid,
  //     quantity: createdOrder.quantity,
  //   });
  //
  //   expect(res.body).toHaveProperty("message", "Order created");
  //   expect(res.body).toHaveProperty("order");
  // });

  test("POST /api/orders - validation: rejects when quantity is not a number", async () => {
    const res = await request(app)
      .post("/api/orders")
      .send({
        orgid: validObjectIdHex(),
        productid: validObjectIdHex(),
        quantity: "abc",
      })
      .set("Accept", "application/json");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
    expect(res.body.message).toMatch(/Quantity must be a positive number/i);
  });

  // test("POST /api/orders - DB insert error results in 500 and no socket emit", async () => {
  //   const prodId = validObjectIdHex();
  //   const orgId = validObjectIdHex();
  //
  //   Product.findById = jest.fn().mockReturnValue({
  //     exec: jest.fn().mockResolvedValue({ _id: prodId, productname: "Widget" }),
  //   });
  //
  //   Order.create = jest.fn().mockRejectedValue(new Error("DB write failed"));
  //
  //   const payload = { orgid: orgId, productid: prodId, quantity: 1 };
  //   const res = await request(app).post("/api/orders").send(payload);
  //
  //   expect(res.status).toBe(500);
  //   expect(mockIo.emitted.length).toBe(0);
  // });
});
