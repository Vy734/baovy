const express = require('express');
const router = express.Router();
const Registration = require('../models/danhsachdangky'); 
const User = require('../models/User');
const LopHoc = require('../models/lophoc'); 
const KhoaHoc = require('../models/khoahoc');
const ExcelJS = require('exceljs');

router.get('/', async (req, res) => {
    try {
        const { classId, courseId, status, search } = req.query;
        let conditions = [];

        if (classId) {
            conditions.push({ classId: classId }); 
        }

        if (courseId) {
            const classesInCourse = await LopHoc.find({ courseId: courseId }).select('_id');
            const classIds = classesInCourse.map(c => c._id);
            conditions.push({ classId: { $in: classIds } }); 
        }

        if (status) {
            conditions.push({ registrationStatus: status }); 
        }

        let query = conditions.length > 0 ? { $and: conditions } : {};

        let registrations = await Registration.find(query)
            .populate('studentId')
            .populate({
                path: 'classId',
                populate: { path: 'courseId' } 
            })
            .sort({ registrationDate: -1 }); 

        if (search && registrations) {
            const searchLower = search.toLowerCase();
            registrations = registrations.filter(reg => {
                const name = reg.studentId?.fullname?.toLowerCase() || "";
                const phone = reg.studentId?.phone || "";
                return name.includes(searchLower) || phone.includes(searchLower);
            });
        }

        const students = await User.find({ role: 'hocvien' }); 
        const classes = await LopHoc.find();
        const allCourses = await KhoaHoc.find(); 

        res.render('danhsachdangky', { 
            title: 'Danh sách đăng ký - Khai Trí',
            layout: 'layouts/admin', 
            registrations,
            students,   
            classes,
            allCourses, 
            filters: { classId, courseId, status, search } 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Lỗi lấy dữ liệu đăng ký");
    }
});

// Thêm trang mới
router.get('/them', async (req, res) => {
    try {
        const preSelectedStudent = req.query.studentId || "";

        const students = await User.find({ role: 'hocvien' });
        const classes = await LopHoc.find();
        const allCourses = await KhoaHoc.find();
        res.render('themghidanhmoi', { 
            title: 'Thêm ghi danh mới - Khai Trí',
            layout: 'layouts/admin',
            students: students,
            classes: classes,
            preSelectedStudent,
            allCourses: allCourses
        });
    } catch (err) {
        console.error("Lỗi khi load trang thêm ghi danh:", err);
        res.status(500).send("Không thể load trang thêm mới");
    }
});

// Xử lý thêm mới 
router.post('/them', async (req, res) => {
    try {
        const { 
            studentId, 
            classId, 
            registrationStatus, 
            paidAmount, 
            paymentMethod, 
            feeNote 
        } = req.body;
        
        const cleanAmount = typeof paidAmount === 'string' ? paidAmount.replace(/\./g, '') : paidAmount;

        let tuitionStatusValue = 'Còn nợ';
        if (registrationStatus === 'Đã duyệt') {
            tuitionStatusValue = 'Đã hoàn thành';
        }

        const newReg = new Registration({
            studentId,
            classId,
            registrationStatus: registrationStatus,
            tuitionStatus: tuitionStatusValue,      
            paidAmount: Number(cleanAmount) || 0,
            paymentMethod: paymentMethod,
            feeNote: feeNote
        });
        
        await newReg.save();
        res.redirect('/danhsachdangky');
    } catch (err) {
        console.error("Lỗi:", err);
        res.status(500).send("Lỗi lưu dữ liệu. Vui lòng kiểm tra lại các trường.");
    }
});

// Route Duyệt ghi danh
router.get('/duyet/:id', async (req, res) => {
    try {
        await Registration.findByIdAndUpdate(req.params.id, { 
            registrationStatus: 'Đã duyệt',
            tuitionStatus: 'Đã hoàn thành' 
        });
        res.redirect('/danhsachdangky');
    } catch (err) {
        console.error(err);
        res.status(500).send("Lỗi khi duyệt hồ sơ");
    }
});

// Route Từ chối ghi danh
router.get('/tuchoi/:id', async (req, res) => {
    try {
        await Registration.findByIdAndUpdate(req.params.id, { 
            registrationStatus: 'Từ chối' 
        });
        res.redirect('/danhsachdangky');
    } catch (err) {
        console.error(err);
        res.status(500).send("Lỗi khi từ chối hồ sơ");
    }
});

// Route Xóa hồ sơ
router.get('/xoa/:id', async (req, res) => {
    try {
        await Registration.findByIdAndDelete(req.params.id);
        res.redirect('/danhsachdangky');
    } catch (err) {
        console.error(err);
        res.status(500).send("Lỗi khi xóa hồ sơ");
    }
});

router.get('/in-phieu/:id', async (req, res) => {
    try {
        const registration = await Registration.findById(req.params.id)
            .populate('studentId')
            .populate({
                path: 'classId',
                populate: { path: 'courseId' } 
            });

        if (!registration) return res.status(404).send("Không tìm thấy hồ sơ");

        res.render('inphieuxacnhan', {
            reg: registration,
            layout: false 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Lỗi tạo phiếu in");
    }
});

router.get('/export-excel', async (req, res) => {
    try {
        const { classId, courseId, status } = req.query;
        let conditions = [];

        if (classId) conditions.push({ classId });
        if (status) conditions.push({ registrationStatus: status });
        if (courseId) {
            const classesInCourse = await LopHoc.find({ courseId }).select('_id');
            conditions.push({ classId: { $in: classesInCourse.map(c => c._id) } });
        }
        let query = conditions.length > 0 ? { $and: conditions } : {};

        const registrations = await Registration.find(query)
            .populate('studentId')
            .populate('classId');

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Danh sách học viên');

        worksheet.columns = [
            { header: 'STT', key: 'stt', width: 8 },
            { header: 'HỌC VIÊN', key: 'name', width: 25 },
            { header: 'SỐ ĐIỆN THOẠI', key: 'phone', width: 15 },
            { header: 'LỚP HỌC', key: 'class', width: 35 },
            { header: 'NGÀY ĐĂNG KÝ', key: 'date', width: 15 },
            { header: 'SỐ TIỀN ĐÃ ĐÓNG', key: 'amount', width: 20 },
            { header: 'TRẠNG THÁI', key: 'status', width: 15 }
        ];

        worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF4F81BD' } 
        };
        worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

        registrations.forEach((reg, index) => {
            const row = worksheet.addRow({
                stt: index + 1,
                name: reg.studentId?.fullname || 'N/A',
                phone: reg.studentId?.phone || 'Chưa có',
                class: reg.classId?.className || 'N/A',
                date: reg.registrationDate.toLocaleDateString('vi-VN'),
                amount: reg.paidAmount.toLocaleString('vi-VN') + 'đ',
                status: reg.registrationStatus
            });
            // Căn giữa STT và Ngày tháng cho dễ nhìn
            row.getCell('stt').alignment = { horizontal: 'center' };
            row.getCell('date').alignment = { horizontal: 'center' };
        });

        // Xuất file
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=Danh-Sach-Hoc-Vien-Khai-Tri.xlsx');

        await workbook.xlsx.write(res);
        res.end();
    } catch (err) {
        console.error("Lỗi xuất Excel:", err);
        res.status(500).send("Không thể xuất file lúc này.");
    }
});

module.exports = router;