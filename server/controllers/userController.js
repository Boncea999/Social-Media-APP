const HttpError = require("../models/errorModels");
const UserModel = require("../models/userModel");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const uuid = require("uuid").v4;
const fs = require("fs");
const path = require("path");
const cloudinary = require("../utils/cloudinary");
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new HttpError("Fill in all fields", 422));
    }

    // make email lowercased
    const lowerCasedEmail = email.toLowerCase();

    // fetch user from the DB
    const user = await UserModel.findOne({ email: lowerCasedEmail });
    if (!user) {
      return next(new HttpError("Invalid Credential", 422));
    }

    // compare passwords
    const comparedPass = await bcrypt.compare(password, user?.password);
    if (!comparedPass) {
      return next(new HttpError("Invalid Credential", 422));
    }

    const { password: uPassword, ...userInfo } = user._doc;
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    res.status(200).json({ token, ...userInfo });
  } catch (error) {
    return next(new HttpError(error));
  }
};
const registerUser = async (req, res, next) => {
  try {
    const { fullName, email, password, confirmPassword } = req.body;
    const lowerCasedEmail = email.toLowerCase();

    if (!fullName || !email || !password || !confirmPassword) {
      return next(new HttpError("Fill in all fields", 422));
    }
    const emailExists = await UserModel.findOne({ email: lowerCasedEmail });
    if (emailExists) {
      return next(new HttpError("Email already exists", 422));
    }
    if (password != confirmPassword) {
      return next(new HttpError("Passwords do not match", 422));
    }
    if (password.length < 6) {
      return next(
        new HttpError("Password should be at least 6 characters", 422),
      );
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const newUser = await UserModel.create({
      fullName,
      email: lowerCasedEmail,
      password: hashedPassword,
    });
    res.status(201).json(newUser);
  } catch (error) {
    return next(new HttpError(error));
  }
};
const getUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await UserModel.findById(id);
    if (!user) {
      return next(new HttpError("User not found", 422));
    }
    res.status(200).json(user);
  } catch (error) {
    return next(new HttpError(error));
  }
};
const getUsers = async (req, res, next) => {
  try {
    const users = await UserModel.find().limit(10).sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    return next(new HttpError(error));
  }
};
const editUser = async (req, res, next) => {
  try {
    const { fullName, bio } = req.body;
    const editedUser = await UserModel.findByIdAndUpdate(
      req.user.id,
      { fullName, bio },
      { new: true },
    );
    res.status(200).json(editedUser);
  } catch (error) {
    return next(new HttpError(error));
  }
};
const followUnfollowUser = async (req, res, next) => {
    try {
        const userToFollowId = req.params.id;
        if (req.user.id == userToFollowId) {
            return next(new HttpError("You can't follow/unfollow yourself", 422));
        }

        const currentUser = await UserModel.findById(req.user.id);
        const isFollowing = currentUser?.following?.includes(userToFollowId);

        // follow if not following, else unfollow if already following
        if (!isFollowing) {
            const updatedUser = await UserModel.findByIdAndUpdate(
                userToFollowId,
                { $push: { followers: req.user.id } },
                { new: true }
            );
            await UserModel.findByIdAndUpdate(
                req.user.id,
                { $push: { following: userToFollowId } },
                { new: true }
            );
            res.json(updatedUser);
        } else {
            // unfollow
            await UserModel.findByIdAndUpdate(
                userToFollowId,
                { $pull: { followers: req.user.id } },
                { new: true }
            );
            await UserModel.findByIdAndUpdate(
                req.user.id,
                { $pull: { following: userToFollowId } },
                { new: true }
            );
            res.json({ message: "Unfollowed successfully" });
        }
    } catch (error) {
        return next(new HttpError(error));
    }
}
// POST : api/users/avatar
// PROTECTED
const changeUserAvatar = async (req, res, next) => {
    try {
        if (!req.files.avatar) {
            return next(new HttpError("Please choose an image", 422));
        }

        const { avatar } = req.files;

        // check file size
        if (avatar.size > 500000) {
            return next(new HttpError("Profile picture too big. Should be less than 500kb"));
        }

        let fileName = avatar.name;
        let splittedFilename = fileName.split(".");
        let newFileName = splittedFilename[0] + uuid() + "." + splittedFilename[splittedFilename.length - 1];

        avatar.mv(path.join(__dirname, "..", "uploads", newFileName), async (err) => {
            if (err) {
                return next(new HttpError(err));
            }

            // store image on cloudinary
            const result = await cloudinary.uploader.upload(path.join(__dirname, "..", "uploads", newFileName), {
                resource_type: "image"
            });

            if (!result.secure_url) {
                return next(new HttpError("Couldn't upload image to cloudinary", 422));
            }

            const updatedUser = await UserModel.findByIdAndUpdate(
                req.user.id,
                { profilePhoto: result?.secure_url },
                { new: true }
            );
            res.status(200).json(updatedUser);
        });
    } catch (error) {
        return next(new HttpError(error));
    }
}
module.exports = {
  registerUser,
  loginUser,
  getUser,
  getUsers,
  editUser,
  followUnfollowUser,
  changeUserAvatar,
};
