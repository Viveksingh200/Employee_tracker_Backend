import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import sendEmail from "../utils/sendEmail.js";
import fs from "fs";
import path from "path";

export const createUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        const exists = await User.findOne({ email });

        if (!name || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        if (exists) {
            return res.status(400).json({ message: "User already Exists" });
        }

        const plainPassword = password;
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role
        });

        // 📩 SEND EMAIL HERE ✅
        const htmlContent = `
          <h2>Welcome ${name} 🎉</h2>
          <p>Your account has been created by admin.</p>

          <h3>Login Details:</h3>
          <ul>
            <li><b>Email:</b> ${email}</li>
            <li><b>Password:</b> ${plainPassword}</li>
            <li><b>Role:</b> ${role}</li>
          </ul>

          <p>You can now login to employee panel.</p>
        `;

        await sendEmail(email, "Employee Account Created", htmlContent);

        return res.status(201).json({
            success: true,
            user,
            message: "User created & email sent successfully"
        });

    } catch (error) {
        console.log(error, "Email failed but user created");
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

export const getUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password");
        
        return res.status(200).json({
            success: true,
            users
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }
}

export const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select("-password");

        if(!user) {
            return res.status(404).json({message: "User not found"});
        }

        return res.status(200).json({
            success: true,
            user
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }
}

/* ================================
   UPDATE OWN PROFILE (SETTINGS)
================================ */
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const { name, email, currentPassword, newPassword } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // ✅ update basic info
    if (name) user.name = name;
    if (email) user.email = email;

    // 🔐 password change logic
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          message: "Current password is required",
        });
      }

      const isMatch = await bcrypt.compare(
        currentPassword,
        user.password
      );

      if (!isMatch) {
        return res.status(400).json({
          message: "Current password is incorrect",
        });
      }

      user.password = await bcrypt.hash(newPassword, 10);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
    });

  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

export const uploadProfilePhoto = async (req, res) => {
  try {
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const filePath = `/uploads/it/${req.file.filename}`;

    // 🔍 Find user first
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // 🗑 DELETE OLD IMAGE (IMPORTANT)
    if (user.profilePhoto) {
      const oldPath = path.join(
        process.cwd(),
        user.profilePhoto
      );

      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    // ✅ Update new photo
    user.profilePhoto = filePath;
    await user.save();

    return res.status(200).json({
      success: true,
      profilePhoto: user.profilePhoto,
      user,
      message: "Profile photo updated successfully",
    });

  } catch (error) {
    console.log("UPLOAD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Upload failed",
    });
  }
};


/* ================================
   ADMIN UPDATE ANY USER
================================ */
export const updateUserByAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, isActive, newPassword } = req.body;

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // update fields
    if (name) user.name = name;
    if (email) user.email = email;
    if (role) user.role = role;
    if (typeof isActive === "boolean") user.isActive = isActive;

    // admin password reset
    if (newPassword && newPassword.trim() !== "") {
  user.password = await bcrypt.hash(newPassword, 10);
}

    await user.save();
console.log("UPDATED USER:", user);
   return res.status(200).json({
  success: true,
  user: {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  },
  message: "User updated by admin",
});

  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

export const deleteUser = async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);

        if(!user) {
            return res.status(404).json({messaeg: "User not found"});
        }

        return res.status(200).json({
            success: true,
            message: "User deleted successfully"
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({message: "Internal Server Error"});
    }
}