const {Schema,model}=require("mongoose");
const userSchema=new Schema({
    fullName:{type:String,required:true},
    email:{type:String,required:true},
    password:{type:String,required:true},
    profilePhoto:{type:String,default:"https://www.google.com/url?sa=i&url=https%3A%2F%2Fcommons.wikimedia.org%2Fwiki%2FFile%3ASample_User_Icon.png&psig=AOvVaw0pd9QeS_5T1lrb5X_dRGjW&ust=1745883378973000&source=images&cd=vfe&opi=89978449&ved=0CBEQjRxqFwoTCICBgL2w-YwDFQAAAAAdAAAAABAE"},
    bio:{type:String,default:"No bio yet"},
    followers:[{type:Schema.Types.ObjectId,ref:"User"}],
    following:[{type:Schema.Types.ObjectId,ref:"User"}],
    bookmarks:[{type:Schema.Types.ObjectId,ref:"Post"}],
    posts:[{type:Schema.Types.ObjectId,ref:"Post"}],
},{timestamps:true})

module.exports=model("User",userSchema)