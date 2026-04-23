const express = require('express');
const router = express.Router();
const Registration = require('../models/danhsachdangky');
const LopHoc = require('../models/lophoc');

router.get('/', async (req, res) => {
    try {
        const classes = await LopHoc.find();
        const registrations = await Registration.find();

        const reports = classes.map(c => {
            const regInClass = registrations.filter(r => r.classId && r.classId.toString() === c._id.toString());
            
            const hocPhi = Number(c.hocPhiLop) || 0; 
            const thucThu = regInClass.reduce((sum, r) => sum + (Number(r.paidAmount) || 0), 0);
            const duKien = hocPhi * regInClass.length;
            const noPhi = duKien > thucThu ? (duKien - thucThu) : 0; 

            return {
                classId: c._id,
                className: c.tenLop || "Lớp chưa đặt tên",
                classCode: c._id.toString().slice(-6).toUpperCase(),
                fee: hocPhi,
                capacity: Number(c.chiTieuLop) || 30,
                currentStudents: regInClass.length,
                totalRevenue: thucThu,
                totalDebt: noPhi, 
                status: regInClass.length > 0 ? "active" : "pending" 
            };
        });

        res.render('baocaovanhanh', {
            title: 'Báo cáo vận hành - Khai Trí',
            layout: 'layouts/admin',
            reports: reports
        });

    } catch (err) {
        console.error("Lỗi báo cáo:", err);
        res.status(500).send("Không thể truy xuất dữ liệu báo cáo");
    }
});

module.exports = router;