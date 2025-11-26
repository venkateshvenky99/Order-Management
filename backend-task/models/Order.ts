import mongoose, { Document, Model } from "mongoose";

export interface IOrder extends Document {
  orgid: string;
  productid: mongoose.Types.ObjectId;
  quantity: number;
  amount: number;
  user?: {
    name?: string;
    email?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

const OrderSchema = new mongoose.Schema<IOrder>(
  {
    orgid: { type: String, required: true, index: true },

    productid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    quantity: { type: Number, required: true, min: 1 },
    amount: { type: Number, required: true },

    user: {
      name: { type: String },
      email: { type: String },
    },
  },
  {
    timestamps: true,
  }
);

OrderSchema.index({ orgid: 1, productid: 1 });

const Order: Model<IOrder> = mongoose.model<IOrder>("Order", OrderSchema);

export default Order;
