const mongoose = require('mongoose');

const phongHocSchema = new mongoose.Schema({
    roomName: { type: String, required: true }, 
    roomType: { type: String, default: 'Thực hành' }, 
    capacity: { type: Number, required: true }, 
    area: { type: String, default: 'Khu A' }, 
    status: { type: String, default: 'Sẵn sàng' }, 
    note: { type: String } 
}, { timestamps: true });

module.exports = mongoose.model('PhongHoc', phongHocSchema);