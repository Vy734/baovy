const express = require("express");
const router = express.Router();
const User = require("../models/user");
const LopHoc = require('../models/lopHoc'); 
const KhoaHoc = require('../models/khoahoc'); 
const XepLich = require('../models/xeplichgiangday');

// Trang danh sách 
router.get("/", async (req, res) => {
    try {
        const currentUser = req.session.user;
        let query = { role: "hocvien" };

        if (currentUser && currentUser.role === 'giangvien') {
            const myClasses = await LopHoc.find({ teacher: currentUser.fullname });
            const classNames = myClasses.map(c => c.className);
            
            query.className = { $in: classNames };
        }

        const students = await User.find(query).sort({ createdAt: -1 });
        res.render("hocvien", {
            title: "Quản lý học viên - Khai Trí",
            layout: "layouts/admin",
            students,
            currentUser: currentUser
        });
    } catch (err) {
        res.status(500).send("Lỗi tải danh sách");
    }
});

// API Lấy danh sách lớp theo ID khóa học 
router.get('/api/get-lops/:khId', async (req, res) => {
    try {
        const { khId } = req.params;
        const lops = await LopHoc.find({ courseId: khId }); 
        res.json(lops);
    } catch (err) {
        res.status(500).json({ error: "Lỗi rồi Vy ơi!" });
    }
});

// Mở trang thêm 
router.get("/them", async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.redirect("/hocvien");
        }
        const currentUser = req.session.user;
        const allCourses = await KhoaHoc.find();
        const allClasses = await LopHoc.find();
        res.render("themhocvien", {
            title: "Thêm học viên mới",
            layout: "layouts/admin",
            allCourses, allClasses, 
            currentUser
        });
    } catch (err) {
        res.status(500).send("Có lỗi xảy ra");
    }
});

// Thêm học viên mới
router.post("/them", async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send(`
                <script>
                    alert('Bạn không có quyền thực hiện thao tác này!');
                    window.location.href = "/hocvien";
                </script>
            `);
        }
        
        // 1. Lấy dữ liệu từ Form gửi lên
        const { fullname, email, phone, username, password, status, courseName, className, feeStatus, note } = req.body;
        
        // 2. Tìm tên khóa học thật từ cái ID (courseName lúc này là ID)
        const selectedCourse = await KhoaHoc.findById(courseName);
        const finalCourseName = selectedCourse ? selectedCourse.ten : courseName;

        // 3. Lưu vào Database với cái tên đã được dịch (finalCourseName)
        await User.create({
            fullname,
            email,
            phone,
            username,
            password,
            role: "hocvien",
            status: status || "open",
            courseName: finalCourseName, 
            className: className,        
            feeStatus: feeStatus || "Còn nợ", 
            note: note || "Học viên thuộc quản lý của hệ thống Khai Trí."
        });
        
        res.redirect("/hocvien");
    } catch (err) {
        console.log("Lỗi khi thêm học viên:", err);
        res.redirect("/hocvien");
    }
});

// Mở trang chỉnh sửa 
router.get("/sua/:id", async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.redirect("/hocvien"); 
        }
        const currentUser = req.session.user;
        const student = await User.findById(req.params.id);
        if (!student) {
            return res.status(404).send("Không tìm thấy học viên");
        }

        const allCourses = await KhoaHoc.find();
        const allClasses = await LopHoc.find();

        res.render("suahocvien", { 
            student: student,
            allCourses: allCourses, 
            allClasses: allClasses, 
            title: "Chỉnh sửa học viên",
            layout: "layouts/admin",
            currentUser
        });
    } catch (error) {
        console.error("Lỗi khi load trang sửa:", error);
        res.status(500).send("Lỗi hệ thống");
    }
});

// Xử lý lưu sau khi Sửa
router.post("/sua", async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền cập nhật thông tin học viên!");
        }
        
        const { id, fullname, email, phone, status, courseName, className, feeStatus, note } = req.body;

        const selectedCourse = await KhoaHoc.findById(courseName);
        const finalCourseName = selectedCourse ? selectedCourse.ten : courseName;

        await User.findByIdAndUpdate(id, { 
            fullname, 
            email, 
            phone,           
            status, 
            courseName: finalCourseName, 
            className,       
            feeStatus, 
            note
        });

        res.redirect("/hocvien");
    } catch (err) {
        console.error("Lỗi khi cập nhật học viên:", err);
        res.redirect("/hocvien");
    }
});

// Thông tin chi tiết 
router.get("/chitiet/:id", async (req, res) => {
    try {
        const currentUser = req.session.user;
        
        const student = await User.findById(req.params.id);
        
        if (!student) {
            return res.status(404).send("Không tìm thấy học viên");
        }

        res.render("thongtinhocvien", { 
            student: student,
            title: "Thông tin học viên",
            layout: "layouts/admin",
            currentUser: currentUser
        });
    } catch (error) {
        console.error("Lỗi Router chi tiết:", error);
        res.status(500).send("Lỗi hệ thống");
    }
});

// Chi tiết thanh toán
router.get("/thanhtoan/:id", async (req, res) => {
    try {
        const currentUser = req.session.user;
        const student = await User.findById(req.params.id);
        if (!student) return res.status(404).send("Không thấy học viên");

        res.render("chitietthanhtoan", { 
            student: student,
            title: "Chi tiết thanh toán",
            layout: "layouts/admin",
            currentUser: currentUser
        });
    } catch (error) {
        res.status(500).send("Lỗi hệ thống");
    }
});

// Xoá học viên
router.post("/xoa", async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role !== 'admin') {
            return res.status(403).send("Bạn không có quyền thực hiện thao tác này");
        }
        
        const { id } = req.body;

        await User.findByIdAndDelete(id);
        res.redirect("/hocvien");
    } catch (err) {
        res.redirect("/hocvien");
    }
});

// Trang chủ
router.get('/trang-chu-ca-nhan', async (req, res) => {
    try {
        const currentUser = req.session.user;

        if (!currentUser || currentUser.role !== 'hocvien') {
            return res.redirect('/login');
        }

        const lopHoc = await LopHoc.findOne({ className: currentUser.className }).populate('courseId');

        let lichHoc = [];
        if (lopHoc) {
            lichHoc = await XepLich.find({ classId: lopHoc._id })
                .populate('phongHocId')
                .populate('giangVien')
                .sort({ thuTrongTuan: 1 })
                .limit(5);
        }

        const thongKe = {
            soKhoaHoc: currentUser.courseName ? 1 : 0,
            tenLop: currentUser.className || "Chưa xếp lớp",
            hocPhi: currentUser.feeStatus, 
            trangThai: currentUser.status === 'active' || currentUser.status === 'open' ? 'Đang học' : 'Tạm dừng'
        };

        res.render('trangchu_hocvien', {
            title: 'Trang chủ của tôi',
            layout: 'layouts/admin', 
            currentUser,
            lichHoc,
            thongKe,
            lopHoc
        });
    } catch (err) {
        console.error("Lỗi Dashboard học viên:", err);
        res.status(500).send("Lỗi hệ thống khi tải trang chủ");
    }
});

// Đường dẫn để hiện trang lịch học cho học viên
router.get('/lichhoc', async (req, res) => {
    try {
        const currentUser = req.session.user; 
        if (!currentUser) return res.redirect('/login');

        // Tìm lớp của học viên dựa trên className lưu trong session
        const lopHoc = await LopHoc.findOne({ className: currentUser.className });
        
        let dsLichHoc = [];
        if (lopHoc) {
            dsLichHoc = await XepLich.find({ classId: lopHoc._id })
                .populate('phongHocId')
                .populate('giangVien')
                .sort({ thuTrongTuan: 1 });
        }

        res.render('lichhoc_hocvien', { 
            title: 'Lịch học của tôi',
            lichHoc: dsLichHoc, 
            currentUser: currentUser,
            path: '/hocvien/lichhoc', 
            layout: 'layouts/admin' 
        });
    } catch (err) {
        console.error("Lỗi GET /lichhoc:", err);
        res.status(500).send("Lỗi server rồi Vy ơi!");
    }
});

// Trang học phí cá nhân của học viên
router.get('/hocphi', async (req, res) => {
    try {
        const currentUser = req.session.user;
        if (!currentUser) return res.redirect('/login');

        // Lấy thông tin mới nhất của học viên từ DB
        const student = await User.findById(currentUser._id);

        res.render('hocphi_hocvien', { 
            title: 'Học phí của tôi',
            student: student, 
            currentUser: currentUser,
            path: '/hocvien/hocphi',
            layout: 'layouts/admin' 
        });
    } catch (err) {
        console.error("Lỗi trang học phí:", err);
        res.status(500).send("Lỗi hệ thống rồi Vy ơi!");
    }
});

module.exports = router;