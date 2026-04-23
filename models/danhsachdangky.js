const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
    // Kết nối với bảng Học viên 
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', 
        required: true
    },
    // Kết nối với bảng Lớp học
    classId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'LopHoc', 
        required: true
    },
    // Ngày đăng ký 
    registrationDate: {
        type: Date,
        default: Date.now
    },
    // Trạng thái thanh toán 
    tuitionStatus: {
        type: String,
        enum: ['Còn nợ', 'Đã hoàn thành'],
        default: 'Còn nợ'
    },
    paidAmount: { type: Number, default: 0 },
    paymentMethod: { type: String }, 
    feeNote: { type: String },
    
    // Trạng thái đăng ký 
    registrationStatus: {
        type: String,
        enum: ['Chờ duyệt', 'Đã duyệt', 'Từ chối'],
        default: 'Chờ duyệt'
    }
}, { 
    timestamps: true 
});

module.exports = mongoose.model('Registration', registrationSchema);