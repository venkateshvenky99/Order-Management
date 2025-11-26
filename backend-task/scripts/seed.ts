import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization";
import Product from "../models/Product";
import User from "../models/User";

dotenv.config();

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://localhost:27017/backend-task";

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log("DB Connected for seeding...");

  await Organization.deleteMany({});
  await Product.deleteMany({});
  await User.deleteMany({});

  const orgs = [
    { orgname: "amazon", orgid: "org-amazon", orgpassword: "12345" },
    { orgname: "flipkart", orgid: "org-flipkart", orgpassword: "12345" },
    { orgname: "ajio", orgid: "org-ajio", orgpassword: "12345" },
  ];

  for (const org of orgs) {
    const newOrg = new Organization(org);
    await newOrg.save();
  }

  console.log("3 Organizations seeded (password: 12345)");

  const products = [
    { productname: "Smart Phone", productprice: 11599 },
    { productname: "Tv", productprice: 25599 },
    { productname: "Shoes man", productprice: 799 },
    { productname: "Dress", productprice: 1099 },
    { productname: "Food itmes", productprice: 299 },
  ];

  await Product.insertMany(products);
  console.log("5 Products seeded");

  const userdata = [
    {
      userName: "venky",
      userEmail: "venky@gmail.com",
      userPassword: "12345",
    },
  ];

  await User.insertMany(userdata);
  console.log("1 User seeded");

  await mongoose.disconnect();
  console.log("DONE!");
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
