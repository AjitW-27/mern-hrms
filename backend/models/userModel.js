const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
    },

    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },

    password: {
        type: String,
        required: [true, "Password is required"],
        minlength: 6,
        select: false,
    },

    mobileNo: {
        type: String,
        required: true,
    },

    employeeId: {
        type: String,
        unique: true,
        sparse: true,
        trim: true,
        set: value => value === "" || value === null ? undefined : value,
    },

    designation: {
        type: String,
        required: false,
        trim: true,
    },

    joiningDate: {
        type: Date,
        required: false,
    },

    department: {
        type: String,
        required: false,
        default: "",
        trim: true,
    },

    role: {
        type: String,
        trim: true,
        lowercase: true,
        default: "employee",
    },

    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
        default: null,
        set: value => value === "" ? null : value,
    },
    membershipStatus: { type: String, enum: ["active", "suspended"], default: "active" },

    employeeRef: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        set: value => value === "" ? null : value,
    },

    avatar: {
        type: String,
        default: null,
    },

    isActive: {
        type: Boolean,
        default: true,
    },

    isSystemBot: {
        type: Boolean,
        default: false,
        index: true,
    },

    // Session and lockout fields are selected explicitly by the auth controller.
    // They must be part of the schema; otherwise Mongoose strict mode silently
    // drops them and refresh-token rotation can never succeed.
    refreshToken: {
        type: String,
        select: false,
        default: null,
    },
    refreshTokenVersion: {
        type: Number,
        select: false,
        default: 0,
    },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpire: { type: Date, select: false },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpire: { type: Date, select: false },
    emailVerified: { type: Boolean, default: false },
    failedLoginAttempts: {
        type: Number,
        default: 0,
    },
    lockUntil: {
        type: Date,
        default: null,
    },
    lastLogin: {
        type: Date,
        default: null,
    },
    loginCount: {
        type: Number,
        default: 0,
    },
}, { timestamps: true });

userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();

    this.password = await bcrypt.hash(this.password, 12);
    next();
});

// Proper duplicate error messages
function handleDuplicateKeyError(error, doc, next) {
    if (error.code === 11000) {
        const field = Object.keys(error.keyValue)[0];

        if (field === "employeeId") {
            return next(new Error("Employee ID already exists"));
        }

        if (field === "email") {
            return next(new Error("Email already exists"));
        }
    }

    next(error);
}

userSchema.post("save", handleDuplicateKeyError);
userSchema.post("findOneAndUpdate", handleDuplicateKeyError);
userSchema.post("updateOne", handleDuplicateKeyError);

userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.isLocked = function () {
    return !!(this.lockUntil && this.lockUntil > Date.now());
};

userSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    delete obj.refreshToken;
    delete obj.resetPasswordToken;
    delete obj.emailVerificationToken;
    delete obj.twoFactorSecret;
    return obj;
};

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
