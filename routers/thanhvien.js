const express = require('express');
const router = express.Router();
const User = require('../models/user');
const LopHoc = require('../models/lopHoc'); 

// Trang danh sách thành viên
router.get('/', async (req, res) => {
    try {
        let users = await User.find({ role: { $ne: 'hocvien' } }).lean();

        const getFirstName = (fullname) => {
            if (!fullname) return "";
            const parts = fullname.trim().split(" ");
            return parts[parts.length - 1].toLowerCase(); 
        };

        users.sort((a, b) => {
            if (a.role === 'admin' && b.role !== 'admin') return -1;
            if (a.role !== 'admin' && b.role === 'admin') return 1;

            const nameA = getFirstName(a.fullname);
            const nameB = getFirstName(b.fullname);
            
            return nameA.localeCompare(nameB, 'vi', { sensitivity: 'base' });
        });

        res.render('admin', {
            title: "Thành viên hệ thống - Khai Trí",
            layout: 'layouts/admin',
            users: users
        });
    } catch (err) {
        console.error("Lỗi tải danh sách:", err);
        res.redirect('/');
    }
});

// Hiển thị trang Form thêm thành viên mới
router.get('/them', async (req, res) => {
    try {
        const listLopHoc = await LopHoc.find(); 

        res.render('themthanhvien', { 
            layout: 'layouts/admin',
            listLopHoc: listLopHoc 
        });
    } catch (err) {
        console.error("Lỗi khi lấy danh sách lớp:", err);
        res.status(500).send("Không thể tải danh sách lớp học");
    }
});

// Thêm thành viên mới 
router.post('/them', async (req, res) => {
    try {
        const { fullname, email, phone, username, password, role, status, spec_class, spec_subjects } = req.body;
        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            console.error("Lỗi: Tên đăng nhập hoặc Email đã tồn tại!");
            return res.redirect('/thanhvien/them'); 
        }

        let finalSpecialization = "";
        if (role === 'giangvien' && spec_class) {
            const specs = [];
            const classes = Array.isArray(spec_class) ? spec_class : [spec_class];
            const subjects = Array.isArray(spec_subjects) ? spec_subjects : [spec_subjects];

            for (let i = 0; i < classes.length; i++) {
                if (classes[i] && classes[i].trim() !== "") { 
                    specs.push(`${classes[i]}: ${subjects[i] || ''}`);
                }
            }
            finalSpecialization = specs.join(' | ');
        }

        await User.create({
            fullname,
            email,
            phone,
            specialization: finalSpecialization, 
            username,
            password,
            role,
            status
        });

        res.redirect('/thanhvien');
    } catch (err) {
        console.error("Lỗi khi thêm:", err);
        res.redirect('/thanhvien');
    }
});

// Sửa thành viên
router.get('/sua/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        const listLopHoc = await LopHoc.find(); 

        if (!user) return res.redirect('/thanhvien');
        
        res.render('suathanhvien', { 
            layout: 'layouts/admin',
            user: user,
            listLopHoc: listLopHoc 
        });
    } catch (err) {
        console.error("Lỗi khi tải trang sửa:", err);
        res.redirect('/thanhvien');
    }
});

// Cập nhật thành viên 
router.post('/sua/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { fullname, email, phone, role, status, spec_class, spec_subjects, password } = req.body;

        let finalSpecialization = "";
        if (role === 'giangvien' && spec_class) {
            const specs = [];
            const classes = Array.isArray(spec_class) ? spec_class : [spec_class];
            const subjects = Array.isArray(spec_subjects) ? spec_subjects : [spec_subjects];

            for (let i = 0; i < classes.length; i++) {
                if (classes[i] && classes[i].trim() !== "") {
                    specs.push(`${classes[i]}: ${subjects[i] || ''}`);
                }
            }
            finalSpecialization = specs.join(' | ');
        }

        const updateData = {
            fullname,
            email,
            phone,           
            specialization: finalSpecialization, 
            role,
            status
        };

        if (password && password.trim() !== "") {
            updateData.password = password;
        }

        await User.findByIdAndUpdate(id, updateData);

        res.redirect('/thanhvien');
    } catch (err) {
        console.error("Lỗi cập nhật:", err);
        res.redirect('/thanhvien');
    }
});

// Xóa thành viên 
router.post('/xoa', async (req, res) => {
    try {
        const id = req.body.id; 
        const user = await User.findById(id);

        if (user && user.role === "admin") {
            return res.redirect('/thanhvien');
        }

        await User.findByIdAndDelete(id);
        res.redirect('/thanhvien');
    } catch (err) {
        console.error("Lỗi khi xóa:", err);
        res.redirect('/thanhvien');
    }
});

module.exports = router;