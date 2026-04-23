const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    fullname: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String }, 
    
    specialization: { type: String }, 
    
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }, 
    role: { 
        type: String, 
        enum: ["admin", "giangvien", "hocvien"], 
        default: "hocvien" 
    },
    status: { 
        type: String, 
        enum: ["open", "lock"], 
        default: "open" 
    },  
    
    courseName: { type: String, default: "" },
    className: { type: String, default: "" },
    feeStatus: { 
        type: String, 
        enum: ["Còn nợ", "Đã hoàn thành"], 
        default: "Còn nợ" 
    },
    
    note: { type: String, default: "Học viên thuộc quản lý của hệ thống Khai Trí." } 
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);