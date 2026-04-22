import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    role: {
      type: String,
      enum: ["owner", "admin"],
      required: true
    },
    password: {
      required: true,
      type: String,
      select: false // Exclude password from query results by default
    },
    resetPasswordToken: {
      type: String,
      select: false
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model("User", userSchema);
