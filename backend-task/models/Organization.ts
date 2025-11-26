import mongoose, { Document, Model } from "mongoose";
import bcrypt from "bcrypt";

const SALT_ROUNDS = 10;

export interface IOrganization extends Document {
  orgname: string;
  orgid: string;
  orgpassword: string;
  verifyPassword(plain: string): Promise<boolean>;
}

const OrganizationSchema = new mongoose.Schema<IOrganization>(
  {
    orgname: { type: String, required: true, trim: true },
    orgid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    orgpassword: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

OrganizationSchema.pre("save", async function (next) {
  const org = this as IOrganization;

  if (!org.isModified("orgpassword")) return next();

  try {
    const hash = await bcrypt.hash(org.orgpassword, SALT_ROUNDS);
    org.orgpassword = hash;
    next();
  } catch (err) {
    next(err as any);
  }
});

OrganizationSchema.methods.verifyPassword = function (plain: string) {
  return bcrypt.compare(plain, this.orgpassword);
};

const Organization: Model<IOrganization> = mongoose.model<IOrganization>(
  "Organization",
  OrganizationSchema
);

export default Organization;
