const express = require('express');
const router = express.Router();
const LopHoc = require('../models/lopHoc'); 
const KhoaHoc = require('../models/khoahoc'); 
const User = require('../models/user');
const XepLich = require('../models/xepLichGiangDay');

// Hàm tạo mã lớp 
const generateClassCode = async (offset = 0) => {
    const count = await LopHoc.countDocuments(); 
    const nextNumber = (count + 1 + offset).toString().padStart(2, '0'); 
    return `KT${nextNumber}`; 
};

// Trang danh sách lớp học 
router.get('/', async (req, res) => {
    try {
        const currentUser = req.session.user;
        let query = {};

        if (currentUser && currentUser.role === 'giangvien') {
            query = { "subjects.teacher": currentUser.fullname }; 
        }

        const classes = await LopHoc.find(query).populate('courseId').sort({ createdAt: -1 });

        const formattedClasses = classes.map(c => {
            const plainClass = c.toObject();
            if (plainClass.startDate) {
                plainClass.formattedDate = new Date(plainClass.startDate).toLocaleDateString('vi-VN');
            } else {
                plainClass.formattedDate = "Chưa cập nhật";
            }
            return plainClass;
        });

        res.render('lophoc', { 
            title: 'Quản lý lớp học - Khai Trí',
            layout: 'layouts/admin', 
            classes: formattedClasses,
            currentUser: currentUser
        });
    } catch (err) {
        console.error("Lỗi tại Route GET /lophoc:", err);
        res.status(500).send("Lỗi tải danh sách lớp");
    }
});

// Trang hiện form thêm lớp mới 
router.get('/them', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.redirect('/lophoc');
        }

        const currentUser = req.session.user;
        const danhSach = await KhoaHoc.find().sort({ ten: 1 });
        res.render('themlophoc', { 
            title: 'Thêm lớp mới - Khai Trí',
            layout: 'layouts/admin',
            listKhoaHoc: danhSach,
            currentUser: currentUser
        });
    } catch (err) {
        res.status(500).send("Không thể tải danh sách khóa học");
    }
});

// Xử lý lưu lớp mới 
router.post('/them', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }
        const { classCode, className, maxStudents, startDate, courseId } = req.body;
        
        let finalCode = classCode;
        if (!finalCode || finalCode.trim() === "") {
            finalCode = await generateClassCode();
        }

        const newLop = await LopHoc.create({
            classCode: finalCode,
            className,
            maxStudents: parseInt(maxStudents) || 30,
            startDate,
            currentStudents: 0,
            status: 'Sắp mở',
            courseId, 
            subjects: [] 
        });

        await KhoaHoc.findByIdAndUpdate(courseId, {
            $push: { danhSachLop: newLop._id }
        });

        res.redirect('/lophoc'); 
    } catch (err) {
        console.error("Lỗi tạo lớp:", err);
        res.status(500).send("Lỗi khi tạo lớp");
    }
});

// Trang chi tiết lớp học
router.get('/chitiet/:id', async (req, res) => {
    try {
        const currentUser = req.session.user;
        const classId = req.params.id;

        const classInfo = await LopHoc.findById(classId).populate('courseId');
        if (!classInfo) return res.status(404).send("Không tìm thấy lớp");

        const studentList = await User.find({ 
            role: 'hocvien', 
            className: classInfo.className 
        });

        const XepLich = require('../models/xepLichGiangDay');
        let scheduleQuery = { classId: classId };

        if (currentUser && currentUser.role === 'giangvien') {
            scheduleQuery.giangVien = currentUser._id; 
        }
        const scheduleList = await XepLich.find(scheduleQuery)
            .populate('giangVien')
            .populate('phongHocId')
            .sort({ thuTrongTuan: 1 });

        res.render('chitietlophoc', { 
            title: `Lớp ${classInfo.className} - Khai Trí`,
            layout: 'layouts/admin', 
            classInfo: classInfo,
            studentList: studentList, 
            scheduleList: scheduleList,
            currentUser: currentUser
        });
    } catch (err) {
        console.error("Lỗi:", err);
        res.status(500).send("Lỗi tải chi tiết");
    }
});

// Hiển thị trang nhập liệu
router.get('/them-hoc-phan/:id', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') { 
            return res.redirect('/lophoc');
        }
        const currentUser = req.session.user;
        const classInfo = await LopHoc.findById(req.params.id);
        if (!classInfo) return res.status(404).send("Không tìm thấy lớp");
        const teachers = await User.find({ role: 'giangvien' }).sort({ fullname: 1 });
        res.render('themhocphan', { 
            title: 'Thêm học phần - Khai Trí',
            layout: 'layouts/admin', 
            classInfo: classInfo,
            teachers: teachers,
            currentUser: currentUser
        });
    } catch (err) {
        res.status(500).send("Lỗi tải trang");
    }
});

// Thêm học phần
router.post('/them-hoc-phan', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }
        const { classId, subjectCode, subjectName, teacherName, lessons, status } = req.body;
        
        const newSubject = {
            code: subjectCode && subjectCode.trim() !== "" ? subjectCode : `MH-${Date.now()}`,
            name: subjectName, 
            teacher: teacherName || "Chưa phân công", 
            lessons: parseInt(lessons) || 0, 
            status: status || "Chưa bắt đầu"
        };

        await LopHoc.findByIdAndUpdate(classId, { 
            $push: { subjects: newSubject } 
        });
        res.redirect(`/lophoc/chitiet/${classId}`);
    } catch (err) {
        console.error(err);
        res.status(500).send("Lỗi thêm môn");
    }
});

// Cập nhật học phần
router.post('/sua-hoc-phan', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }
        const { classId, oldCode, subjectCode, subjectName, teacherName, lessons, status } = req.body;
        await LopHoc.updateOne(
            { _id: classId, "subjects.code": oldCode },
            {
                $set: {
                    "subjects.$.code": subjectCode,
                    "subjects.$.name": subjectName,
                    "subjects.$.teacher": teacherName,
                    "subjects.$.lessons": parseInt(lessons),
                    "subjects.$.status": status
                }
            }
        );
        res.redirect(`/lophoc/chitiet/${classId}`);
    } catch (err) {
        res.status(500).send("Không thể cập nhật môn học");
    }
});

// Gỡ môn học 
router.post('/go-hoc-phan', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }
        const { classId, subjectCode } = req.body;
        await LopHoc.findByIdAndUpdate(classId, {
            $pull: { subjects: { code: subjectCode } }
        });
        res.redirect(`/lophoc/chitiet/${classId}`);
    } catch (err) {
        res.status(500).send("Không thể gỡ môn học");
    }
});

// Sửa thông tin lớp
router.post('/sua-lop', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }
        const { id, className, maxStudents, status, startDate } = req.body;
        await LopHoc.findByIdAndUpdate(id, { 
            className, 
            maxStudents: parseInt(maxStudents), 
            status, 
            startDate 
        });
        res.redirect('/lophoc');
    } catch (err) {
        res.status(500).send("Lỗi cập nhật lớp");
    }
});

// Xoá lớp
router.post('/xoa-lop', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }
        const { id } = req.body;
        const lop = await LopHoc.findById(id);
        if (lop) {
            await KhoaHoc.findByIdAndUpdate(lop.courseId, {
                $pull: { danhSachLop: id }
            });
            await LopHoc.findByIdAndDelete(id);
        }
        res.redirect('/lophoc');
    } catch (err) {
        res.status(500).send("Lỗi khi xoá lớp");
    }
});

module.exports = router;