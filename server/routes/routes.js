const router=require("express").Router()
const {registerUser,loginUser,getUser,getUsers,editUser,followUnfollowUser,changeUserAvatar}=require('../controllers/userController.js')
const authMiddleware = require('../middleware/authMiddleware');

// rute protejate
router.get('/users/:id', authMiddleware, getUser);
router.get('/users', authMiddleware, getUsers);
router.patch('/users/:id', authMiddleware, editUser);
router.get('/users/:id/follow-unfollow', authMiddleware, followUnfollowUser);
router.post('/users/avatar', authMiddleware, changeUserAvatar);

// rute neprotejate
router.post('/users/register', registerUser);
router.post('/users/login', loginUser);
module.exports=router;
