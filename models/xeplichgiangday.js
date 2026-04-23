const mongoose = require('mongoose');

const xepLichSchema = new mongoose.Schema({
    classId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'LopHoc', 
        required: true
    },
    phongHocId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PhongHoc', 
        required: true
    },
    giangVien: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User',
        required: true 
    },
    thuTrongTuan: { 
        type: String, 
        required: true 
    },
    caHoc: { 
        type: String, 
        required: true 
    },
    ngayBatDau: {
        type: Date,
        required: true
    },
    ngayKetThuc: {
        type: Date,
        required: true
    },
}, { timestamps: true });

module.exports = mongoose.models.XepLichGiangDay || mongoose.model('XepLichGiangDay', xepLichSchema);