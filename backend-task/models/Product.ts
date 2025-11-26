import mongoose, { Document, Model } from "mongoose";

export interface IProduct extends Document {
  productname: string;
  productprice: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const ProductSchema = new mongoose.Schema<IProduct>(
  {
    productname: { type: String, required: true, trim: true },
    productprice: { type: Number, required: true },
  },
  {
    timestamps: true,
  }
);

const Product: Model<IProduct> = mongoose.model<IProduct>(
  "Product",
  ProductSchema
);

export default Product;
