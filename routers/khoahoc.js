const express = require('express');
const router = express.Router();
const KhoaHoc = require('../models/khoahoc');
const LopHoc = require('../models/lopHoc'); 

// Hàm tạo mã
const generateClassCode = async (offset = 0) => {
    const count = await LopHoc.countDocuments(); 
    const nextNumber = (count + 1 + offset).toString().padStart(2, '0'); 
    return `KT${nextNumber}`; 
};

// Trang danh sách 
router.get('/', async (req, res) => {
    try {
        const currentUser = req.session.user;
        const data = await KhoaHoc.find().populate('danhSachLop').sort({ createdAt: -1 });
        res.render('khoahoc', {
            title: "Quản lý khóa học",
            layout: "layouts/admin",
            data,
            currentUser: currentUser
        });
    } catch (err) {
        console.error("Lỗi lấy dữ liệu:", err);
        res.status(500).send("Lỗi hệ thống");
    }
});

// Form thêm
router.get('/them', (req, res) => {
    if (!req.session.user || req.session.user.role !== 'admin') {
        return res.redirect('/khoahoc'); 
    }

    const currentUser = req.session.user;

    res.render('themkhoahoc', {
        title: "Thêm khóa học",
        layout: "layouts/admin",
        currentUser 
    });
});

// Lưu khoá học mới
router.post('/them', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }

        const { ten, trangthai, tenLop, hocPhiLop, chiTieuLop } = req.body;
        const newKH = new KhoaHoc({ ten, trangthai });
        const savedKH = await newKH.save();

        let idCacLopMoi = [];
        if (tenLop) {
            const tenLopArr = Array.isArray(tenLop) ? tenLop : [tenLop];
            const hocPhiArr = Array.isArray(hocPhiLop) ? hocPhiLop : [hocPhiLop];
            const chiTieuArr = Array.isArray(chiTieuLop) ? chiTieuLop : [chiTieuLop];

            for (let i = 0; i < tenLopArr.length; i++) {
                const newCode = await generateClassCode(i);
                const newLop = new LopHoc({
                    classCode: newCode, 
                    className: tenLopArr[i],
                    fee: Number(String(hocPhiArr[i]).replace(/\./g, '')) || 0,
                    maxStudents: parseInt(chiTieuArr[i]) || 30,
                    status: 'Sắp mở',
                    courseId: savedKH._id 
                });
                const savedLop = await newLop.save();
                idCacLopMoi.push(savedLop._id);
            }
        }
        savedKH.danhSachLop = idCacLopMoi;
        await savedKH.save();
        res.redirect('/khoahoc'); 
    } catch (err) {
        res.status(500).send("Lỗi khi lưu khóa học");
    }
});

// Form sửa 
router.get('/sua/:id', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.redirect('/khoahoc');
        }
        const currentUser = req.session.user;

        const data = await KhoaHoc.findById(req.params.id).populate('danhSachLop');
        res.render('suakhoahoc', {
            title: "Sửa khóa học",
            layout: "layouts/admin",
            khoahoc: data,
            currentUser
        });
    } catch (err) {
        res.redirect('/khoahoc');
    }
});

// Cập nhật khoá học
router.post('/sua/:id', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }
        const { ten, trangthai, tenLop, hocPhiLop, chiTieuLop } = req.body;
        const khId = req.params.id;
        await LopHoc.deleteMany({ courseId: khId });

        let idCacLopCapNhat = [];
        if (tenLop) {
            const tenLopArr = Array.isArray(tenLop) ? tenLop : [tenLop];
            const hocPhiArr = Array.isArray(hocPhiLop) ? hocPhiLop : [hocPhiLop];
            const chiTieuArr = Array.isArray(chiTieuLop) ? chiTieuLop : [chiTieuLop];

            for (let i = 0; i < tenLopArr.length; i++) {
                const newCode = await generateClassCode(i);
                const newLop = new LopHoc({
                    classCode: newCode,
                    className: tenLopArr[i],
                    fee: Number(String(hocPhiArr[i]).replace(/\./g, '')) || 0,
                    maxStudents: parseInt(chiTieuArr[i]) || 30,
                    courseId: khId,
                    status: 'Sắp mở'
                });
                const savedLop = await newLop.save();
                idCacLopCapNhat.push(savedLop._id);
            }
        }
        await KhoaHoc.findByIdAndUpdate(khId, {
            ten,
            trangthai,
            danhSachLop: idCacLopCapNhat
        });
        res.redirect('/khoahoc');
    } catch (err) {
        res.status(500).send("Lỗi cập nhật");
    }
});

// Chi tiết khoá học 
router.get('/chitiet/:id', async (req, res) => {
    try {
        const currentUser = req.session.user;
        const data = await KhoaHoc.findById(req.params.id).populate('danhSachLop');
        if (!data) return res.status(404).send("Không tìm thấy");

        res.render('chitietkhoahoc', {
            title: "Chi tiết khóa học",
            layout: "layouts/admin",
            khoahoc: data,
            currentUser
        });
    } catch (err) {
        res.status(500).send("Lỗi máy chủ");
    }
});

// Xóa khóa học và các lớp liên quan
router.get('/xoa/:id', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }

        const khId = req.params.id;
        await LopHoc.deleteMany({ courseId: khId });
        await KhoaHoc.findByIdAndDelete(khId);
        res.redirect('/khoahoc');
    } catch (err) {
        res.status(500).send("Lỗi khi xóa");
    }
});

module.exports = router;