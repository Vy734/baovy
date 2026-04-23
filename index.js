const express = require('express');
const mongoose = require('mongoose'); 
const session = require('express-session');
const expressLayouts = require('express-ejs-layouts');
const path = require('path');
const app = express();

app.use(session({
    secret: 'khaitri_secret_key', 
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } 
}));

app.use((req, res, next) => {
    res.locals.title = "Khai Trí";
    res.locals.currentUser = req.session.user || null; 
    next();
});

const User = require('./models/User');

const uri = 'mongodb+srv://baovy5345_db_user:user1234567@cluster0.umke25y.mongodb.net/QLTrungTamKhaiTri?retryWrites=true&w=majority';

mongoose.connect(uri)
    .then(() => console.log('Kết nối MongoDB thành công'))
    .catch(err => console.log(err));

// Cấu hình view engine
app.set('view engine', 'ejs');
app.set('views', './views');
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.use(express.static('public'));

// Config
app.use(express.urlencoded({ extended: true }));

// Router
app.use('/thanhvien', require('./routers/thanhvien'));
app.use('/hocvien', require('./routers/hocvien'));
app.use('/khoahoc', require('./routers/khoahoc'));
app.use('/lophoc', require('./routers/lophoc'));
app.use('/phonghoc', require('./routers/phonghoc'));
app.use('/danhsachdangky', require('./routers/danhsachdangky'));
app.use('/xeplichgiangday', require('./routers/xeplichgiangday'));
app.use('/baocaovanhanh', require('./routers/baocaovanhanh'));

// Trang hồ sơ
app.get('/profile', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }
    
    res.render('profile', { 
        title: 'Hồ sơ cá nhân - Khai Trí',
        user: req.session.user, 
        currentUser: req.session.user, 
        layout: 'layouts/admin' 
    });
});

// Trang chủ
app.get('/', (req, res) => {
    res.render('home', { title: 'Trang Chủ - Khai Trí' });
});

// Trang đăng nhập
app.get('/login', (req, res) => {
    res.render('login', { title: 'Đăng nhập - Khai Trí' });
});

// Xử lý đăng nhập 
app.post('/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        const user = await User.findOne({ username, password });

        if (user) {
            req.session.user = user;
            
            return req.session.save(() => {
                if (user.role === 'admin') {
                    return res.redirect('/thanhvien'); 
                } 
                else if (user.role === 'giangvien') { 
                    return res.redirect('/xeplichgiangday'); 
                }
                else if (user.role === 'nhanvien') {
                    return res.redirect('/thanhvien'); 
                }
                else if (user.role === 'hocvien') {
                    return res.redirect('/hocvien/trang-chu-ca-nhan'); 
                }
                else {
                    return res.redirect('/');
                }
            });
        }

        return res.render('login', { 
            title: 'Đăng nhập - Khai Trí',
            error: 'Tài khoản hoặc mật khẩu không đúng!'
        });
    } catch (err) {
        res.status(500).send("Lỗi server");
    }
});

// Trang nhập thông tin quên mật khẩu
app.get('/quen-mat-khau', (req, res) => {
    res.render('quenmatkhau', { title: 'Lấy lại mật khẩu', error: null });
});

// Xử lý kiểm tra và cập nhật mật khẩu mới 
app.post('/quen-mat-khau', async (req, res) => {
    const { username, email, phone, newPassword, confirmPassword } = req.body;
    
    try {
        // 1. Kiểm tra mật khẩu nhập lại
        if (newPassword !== confirmPassword) {
            return res.render('quenmatkhau', { title: 'Lấy lại mật khẩu', error: 'Mật khẩu xác nhận không khớp!' });
        }

        // 2. Tìm User dựa trên Username trước để biết họ là ai
        const user = await User.findOne({ username });

        if (!user) {
            return res.render('quenmatkhau', { title: 'Lấy lại mật khẩu', error: 'Tên đăng nhập không tồn tại!' });
        }

        // 3. Phân loại
        if (user.role === 'hocvien') {
            if (user.email !== email) {
                return res.render('quenmatkhau', { title: 'Lấy lại mật khẩu', error: 'Email học viên không chính xác!' });
            }
        } else {
            if (user.email !== email || user.phone !== phone) {
                return res.render('quenmatkhau', { 
                    title: 'Lấy lại mật khẩu', 
                    error: 'Thông tin xác minh nhân sự (Email/SĐT) không chính xác!' 
                });
            }
        }

        // 4. Cập nhật mật khẩu mới
        user.password = newPassword;
        await user.save();

        res.render('login', { 
            title: 'Đăng nhập', 
            error: '<span class="text-success">Đổi mật khẩu thành công! Bạn có thể đăng nhập ngay.</span>' 
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Lỗi hệ thống");
    }
});

// Xử lý đổi mật khẩu
app.post('/doi-mat-khau', async (req, res) => {
    try {
        const { oldPassword, newPassword, confirmPassword } = req.body;
        const user = req.session.user;

        if (!user) {
            return res.send('<script>alert("Hết phiên đăng nhập!"); window.location.href="/login";</script>');
        }

        const currentUser = await User.findById(user._id);

        if (currentUser.password !== oldPassword) {
            return res.send('<script>alert("Mật khẩu cũ không đúng!"); window.history.back();</script>');
        }

        if (newPassword !== confirmPassword) {
            return res.send('<script>alert("Xác nhận mật khẩu mới không khớp!"); window.history.back();</script>');
        }
        currentUser.password = newPassword;
        await currentUser.save();

        res.send('<script>alert("Đổi mật khẩu thành công!"); window.location.href = document.referrer || "/profile";</script>');

    } catch (err) {
        console.error(err);
        res.status(500).send("Lỗi hệ thống");
    }
});

// Trang thành viên 
app.get('/thanhvien', (req, res) => {
    res.render('admin', { 
        title: 'Trang thành viên - Khai Trí',
        layout: 'layouts/admin'
    });
});

app.get('/dangxuat', (req, res) => {
    if (req.session) {
        req.session.destroy(); 
    }
    
    res.redirect('/'); 
});

/*
User.create({
    fullname: "Nguyễn Bảo Vy",
    email: "admin@khaitri.edu.vn",
    username: "adminVy",
    password: "1234567",
    role: "admin",
    status: "open"
}).then(() => console.log("Đã tạo user admin mẫu!"))
  .catch(err => console.log("User đã tồn tại hoặc lỗi:", err.message));
*/

// Chạy server
app.listen(3000, () => {
    console.log('Server chạy tại http://localhost:3000');
});
