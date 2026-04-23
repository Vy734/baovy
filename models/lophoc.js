const mongoose = require('mongoose');

const lopHocSchema = new mongoose.Schema({
    classCode: { type: String, required: true },
    className: { type: String, required: true },
    
    fee: { type: Number, default: 0 },         
    schedule: { type: String },                
    maxStudents: { type: Number, default: 30 },
    currentStudents: { type: Number, default: 0 },
    startDate: { type: String },
    status: { type: String, default: 'Sắp mở' },
    
    trangThaiLop: { type: String, enum: ['Hiện', 'Ẩn'], default: 'Hiện' },
    hinhThucLop: { type: String, enum: ['Trực tiếp', 'Online'], default: 'Trực tiếp' },

    subjects: [{
        code: String,
        name: String,
        teacher: String,
        lessons: Number,
        status: String
    }],

    courseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Khoahoc', 
        required: true
    }
}, { timestamps: true }); 

module.exports = mongoose.models.LopHoc || mongoose.model('LopHoc', lopHocSchema);