const express = require('express');
const router = express.Router();
const PhongHoc = require('../models/phonghoc');

// Trang danh sách phòng học
router.get('/', async (req, res) => {
    try {
        const rooms = await PhongHoc.find().sort({ roomName: 1 });
        res.render('phonghoc', { 
            rooms: rooms,
            layout: 'layouts/admin' 
        }); 
    } catch (err) {
        res.status(500).send("Lỗi máy chủ");
    }
});

// Xử lý cập nhật thông tin phòng học
router.post('/sua', async (req, res) => {
    try {
        const { id, roomName, roomType, capacity, status, area } = req.body;
        
        await PhongHoc.findByIdAndUpdate(id, {
            roomName,
            roomType,
            capacity,
            status,
            area
        });
        
        res.redirect('/phonghoc');
    } catch (err) {
        console.error(err);
        res.status(500).send("Không thể cập nhật thông tin phòng học");
    }
});

// Xử lý xóa phòng học
router.post('/xoa', async (req, res) => {
    try {
        const { id } = req.body; 
        
        await PhongHoc.findByIdAndDelete(id);
        
        res.redirect('/phonghoc');
    } catch (err) {
        console.error(err);
        res.status(500).send("Lỗi: Không thể xóa phòng học này");
    }
});

// Hiển thị trang Form thêm phòng học mới
router.get('/them', async (req, res) => {
    res.render('themphonghoc', { 
        layout: 'layouts/admin' 
    });
});

// Xử lý lưu dữ liệu 
router.post('/them', async (req, res) => {
    try {
        const newRoom = new PhongHoc(req.body);
        await newRoom.save();
        res.redirect('/phonghoc');
    } catch (err) {
        res.status(500).send("Không thể thêm phòng");
    }
});

module.exports = router;