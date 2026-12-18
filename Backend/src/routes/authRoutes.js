import express from 'express';
import {
  registerUser,
  loginUser,
  refreshToken,
  logoutUser,
  updateProfile
} from '../controllers/public/authController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { upload } from '../middlewares/multer-middleware.js';

const AuthRouter = express.Router();

AuthRouter
.post('/register', registerUser)
.post('/login', loginUser)
.get('/refresh-token', refreshToken)
.post('/logout', logoutUser)
.patch('/profile', protect, upload.single('profilePic'), updateProfile)

export default AuthRouter;
