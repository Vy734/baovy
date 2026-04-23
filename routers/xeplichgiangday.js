const express = require('express');
const router = express.Router();
const XepLich = require('../models/xeplichgiangday');
const LopHoc = require('../models/lophoc');
const PhongHoc = require('../models/phonghoc');
const User = require('../models/user');

// Trang danh sách lịch học 
router.get('/', async (req, res) => {
    try {
        let query = {};
        const currentUser = req.session.user;

        if (currentUser && currentUser.role === 'giangvien') {
            query = { giangVien: currentUser._id };
        }

        const lichHoc = await XepLich.find(query)
            .populate('giangVien')
            .populate('classId')
            .populate('phongHocId')
            .sort({ thuTrongTuan: 1 });

        const danhSachLop = await LopHoc.find();
        const danhSachPhong = await PhongHoc.find();

        res.render('xeplichgiangday', {
            title: 'Xếp lịch giảng dạy - Khai Trí',
            layout: 'layouts/admin',
            lichHoc,
            danhSachLop,
            danhSachPhong,
            currentUser: currentUser
        });
    } catch (err) {
        console.error("Lỗi load lịch:", err);
        res.status(500).send("Lỗi tải lịch học");
    }
});

// Hiển thị giao diện trang thêm lịch 
router.get('/them', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.redirect('/xeplichgiangday');
        }

        const [danhSachPhong, danhSachLop, danhSachGiangVien] = await Promise.all([
            PhongHoc.find().sort({ roomName: 1 }),
            LopHoc.find().sort({ className: 1 }),
            User.find({ role: 'giangvien' }).sort({ fullname: 1 })
        ]);

        res.render('themlichgiangday', {
            title: 'Thêm Lịch Giảng Dạy',
            layout: 'layouts/admin',
            listPhong: danhSachPhong,
            listLop: danhSachLop,
            listGiangVien: danhSachGiangVien,
            currentUser: req.session.user 
        });
    } catch (err) {
        console.error("Lỗi trang thêm lịch:", err);
        res.status(500).send("Lỗi tải trang thêm lịch");
    }
});

// Thêm lịch và Chống trùng lịch
router.post('/them', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Không có quyền");
        }

        const { classId, phongHocId, giangVien, thuTrongTuan, caHoc, ngayBatDau, ngayKetThuc } = req.body;

        const checkTrung = await XepLich.findOne({
            $or: [
                { phongHocId: phongHocId, thuTrongTuan: thuTrongTuan, caHoc: caHoc },
                { giangVien: giangVien, thuTrongTuan: thuTrongTuan, caHoc: caHoc }
            ]
        });

        if (checkTrung) {
            return res.send(`
                <script>
                    alert('Lỗi: Phòng này đã có lớp khác học vào ${thuTrongTuan} - ${caHoc}!');
                    window.history.back();
                </script>
            `);
        }

        const lichMoi = new XepLich({
            classId,
            phongHocId,
            giangVien,
            thuTrongTuan,
            caHoc,
            ngayBatDau,
            ngayKetThuc
        });

        await lichMoi.save();
        res.redirect('/xeplichgiangday');
    } catch (err) {
        console.error("Lỗi khi lưu lịch:", err);
        res.status(500).send("Lỗi khi xếp lịch");
    }
});

// Xóa lịch học
router.get('/xoa/:id', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền!");
        }
        
        await XepLich.findByIdAndDelete(req.params.id);
        res.redirect('/xeplichgiangday');
    } catch (err) {
        res.status(500).send("Lỗi khi xóa");
    }
});

module.exports = router;