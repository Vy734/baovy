const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema({
    ten: { 
        type: String, 
        required: true 
    }, 
    trangthai: { 
        type: String, 
        enum: ['Đang mở', 'Đã đóng', 'Nháp'],
        default: 'Nháp' 
    },
    danhSachLop: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'LopHoc' 
    }]
}, { timestamps: true }); 

module.exports = mongoose.model('Khoahoc', CourseSchema);