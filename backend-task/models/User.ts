import mongoose, { Document, Model } from "mongoose";
import bcrypt from "bcrypt";

const SALT_ROUNDS = 10;

export interface IUser extends Document {
  userName: string;
  userEmail: string;
  userPassword: string;
  verifyPassword(plain: string): Promise<boolean>;
  toJSON(): any;
}

const UserSchema = new mongoose.Schema<IUser>(
  {
    userName: { type: String, required: true },
    userEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    userPassword: { type: String, required: true },
  },
  { timestamps: true }
);

// Hide password when converting to JSON
UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.userPassword;
  return obj;
};

// Hash password before save
UserSchema.pre("save", async function (next) {
  const user = this as IUser;

  if (!user.isModified("userPassword")) return next();

  try {
    const hash = await bcrypt.hash(user.userPassword, SALT_ROUNDS);
    user.userPassword = hash;
    next();
  } catch (err) {
    next(err as any);
  }
});

// Hash password on findOneAndUpdate
UserSchema.pre("findOneAndUpdate", async function (next) {
  try {
    const update: any = this.getUpdate();

    if (!update) return next();

    let plain: string | undefined;

    if (update.userPassword) {
      plain = update.userPassword;
    } else if (update.$set && update.$set.userPassword) {
      plain = update.$set.userPassword;
    }

    if (!plain) return next();

    const hash = await bcrypt.hash(plain, SALT_ROUNDS);

    if (update.userPassword) {
      update.userPassword = hash;
    } else if (update.$set && update.$set.userPassword) {
      update.$set.userPassword = hash;
    } else {
      this.setUpdate({ ...update, userPassword: hash });
    }

    next();
  } catch (err) {
    next(err as any);
  }
});

UserSchema.methods.verifyPassword = function (plain: string) {
  return bcrypt.compare(plain, this.userPassword);
};

const User: Model<IUser> = mongoose.model<IUser>("User", UserSchema);

export default User;
