// Import required modules
const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');

// Initialize Express application
const app = express();
const port = 3000;

// Configuration for View Engine and Middleware
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies (for form data)
app.use(express.static('public')); // Serve static files

// MongoDB Connection Settings
const url = 'mongodb://localhost:27017';
const dbName = 'GiaoNhanBuuPham';
let db;

// --- HELPER FUNCTIONS ---

/**
 * Validates if a phone number is valid (digits only, 10-11 characters).
 * @param {string} phone - The phone number to check.
 * @returns {boolean} - True if valid, False otherwise.
 */
function isValidPhone(phone) {
    const phoneRegex = /^[0-9]{10,11}$/;
    return phoneRegex.test(phone);
}

/**
 * Establishes a connection to the MongoDB database.
 * Logs a success message upon connection or an error message on failure.
 */
async function connectDB() {
    try {
        const client = new MongoClient(url);
        await client.connect();
        console.log('>>> Successfully connected to MongoDB.');
        db = client.db(dbName);
    } catch (error) {
        console.error('Failed to connect to MongoDB:', error);
        process.exit(1); // Exit process on connection failure
    }
}

// Initialize database connection
connectDB();

// --- ROUTE DEFINITIONS ---

/**
 * Route: GET /
 * Description: Retrieves parcels with optional search functionality.
 * Operations: Uses $or and $regex to search across multiple fields (Code, Sender Name, Address).
 */
app.get('/', async (req, res) => {
    try {
        const searchQuery = req.query.q;
        let filter = {};

        if (searchQuery) {
            // Create a case-insensitive regular expression
            const regex = new RegExp(searchQuery, 'i');
            
            // Search in Order Code, Sender Name, or Sender Address (as per report section 4.3.2)
            filter = {
                $or: [
                    { ma_don_hang: regex },
                    { "nguoi_gui.ho_ten": regex },
                    { "nguoi_gui.dia_chi": regex }
                ]
            };
        }

        // Fetch documents matching the filter
        const parcels = await db.collection('buu_pham').find(filter).toArray();
                
        // Calculate Dashboard Stats
        const totalOrders = await db.collection('buu_pham').countDocuments({});
        const deliveringOrders = await db.collection('buu_pham').countDocuments({ trang_thai_hien_tai: "Đang vận chuyển" });
        const completedOrders = await db.collection('buu_pham').countDocuments({ trang_thai_hien_tai: "Giao thành công" });
        const pendingOrders = await db.collection('buu_pham').countDocuments({ trang_thai_hien_tai: "Chờ lấy hàng" });
        
        const stats = { totalOrders, deliveringOrders, completedOrders, pendingOrders };
        console.log('>>> [STEP 1] Stats calculated:', stats);
        
        // Render view with parcels and the current search query (to keep it in the input box)
        res.render('index', { parcels: parcels, query: searchQuery, stats: stats });
        
    } catch (error) {
        console.error('Error rendering homepage:', error);
        res.status(500).send('Internal Server Error');
    }
});

/**
 * Route: GET /create
 * Description: Renders the form to create a new parcel order.
 */
app.get('/create', async (req, res) => {
    try {
        const shippers = await db.collection('nhan_vien_giao_hang').find({}).toArray();
        console.log('>>> [STEP 3] Shippers found:', shippers.length);
        res.render('create', { shippers: shippers });
    } catch (error) {
        console.error('Error loading create page:', error);
        res.status(500).send('Internal Server Error');
    }
});

/**
 * Route: POST /create
 * Description: Handles parcel creation with VALIDATION.
 */
app.post('/create', async (req, res) => {
    try {
        // 1. Validate Required Fields
        if (!req.body.ma_don_hang || !req.body.ten_san_pham || 
            !req.body.gui_ten || !req.body.gui_diachi || 
            !req.body.nhan_ten || !req.body.nhan_diachi) {
            const shippers = await db.collection('nhan_vien_giao_hang').find({}).toArray();
            return res.render('create', { shippers: shippers, error: 'Vui lòng điền đầy đủ thông tin bắt buộc (Mã đơn, Tên SP, Người gửi/nhận, Địa chỉ)!' });
        }

        // 2. Validate Numeric Values
        const gia_tri = parseInt(req.body.gia_tri) || 0;
        const phi_van_chuyen = parseInt(req.body.phi_van_chuyen) || 0;
        
        if (gia_tri < 0 || phi_van_chuyen < 0) {
            const shippers = await db.collection('nhan_vien_giao_hang').find({}).toArray();
            return res.render('create', { shippers: shippers, error: 'Giá trị đơn hàng và phí vận chuyển không được là số âm!' });
        }

        // 3. Validate Phone Numbers
        if (!isValidPhone(req.body.gui_sdt) || !isValidPhone(req.body.nhan_sdt)) {
            const shippers = await db.collection('nhan_vien_giao_hang').find({}).toArray();
            return res.render('create', { shippers: shippers, error: 'Số điện thoại người gửi hoặc người nhận không hợp lệ (phải là 10-11 số)!' });
        }

        // 4. Check for Duplicate Order Code (Async check)
        const existingParcel = await db.collection('buu_pham').findOne({ ma_don_hang: req.body.ma_don_hang });
        if (existingParcel) {
            const shippers = await db.collection('nhan_vien_giao_hang').find({}).toArray();
            return res.render('create', { shippers: shippers, error: `Mã đơn hàng '${req.body.ma_don_hang}' đã tồn tại! Vui lòng chọn mã khác.` });
        }

        // 5. Construct Data Object (Sanitize data)
        const newParcel = {
            ma_don_hang: req.body.ma_don_hang.trim(), // Remove extra spaces
            ten_san_pham: req.body.ten_san_pham.trim(),
            khoi_luong: parseFloat(req.body.khoi_luong) || 0,
            gia_tri: gia_tri,
            phi_van_chuyen: phi_van_chuyen,
            tien_thu_ho_COD: 0,
            
            nguoi_gui: {
                ho_ten: req.body.gui_ten.trim(),
                sdt: req.body.gui_sdt.trim(),
                dia_chi: req.body.gui_diachi.trim()
            },
            
            nguoi_nhan: {
                ho_ten: req.body.nhan_ten.trim(),
                sdt: req.body.nhan_sdt.trim(),
                dia_chi: req.body.nhan_diachi.trim()
            },
            
            shipper: req.body.shipper_id ? {
                id: req.body.shipper_id,
                ho_ten: req.body.shipper_name
            } : null,
            
            trang_thai_hien_tai: "Chờ lấy hàng",
            hanh_trinh: [
                {
                    trang_thai: "Đã tạo đơn hàng",
                    vi_tri: "Hệ thống",
                    thoi_gian: new Date()
                }
            ],
            ngay_tao: new Date(),
            ngay_cap_nhat: new Date()
        };

        await db.collection('buu_pham').insertOne(newParcel);
        console.log(`>>> Created new parcel: ${newParcel.ma_don_hang}`);
        
        // Success: Redirect to homepage
        res.redirect('/');
        
    } catch (error) {
        console.error('Error creating parcel:', error);
        const shippers = await db.collection('nhan_vien_giao_hang').find({}).toArray();
        res.render('create', { shippers: shippers, error: 'Lỗi hệ thống: Không thể tạo đơn hàng.' });
    }
});

/**
 * Route: GET /detail/:id
 * Description: Retrieves a specific parcel by its ID and renders the detail view.
 * Purpose: Show full details including the journey history (hanh_trinh).
 */
app.get('/detail/:id', async (req, res) => {
    try {
        const parcelId = req.params.id;
        
        // Find the document using its unique _id
        const parcel = await db.collection('buu_pham').findOne({ _id: new ObjectId(parcelId) });
        
        if (!parcel) {
            return res.status(404).send('Parcel not found');
        }

        // Render 'detail.ejs' and pass the parcel data
        res.render('detail', { parcel: parcel });
    } catch (error) {
        console.error('Error retrieving parcel details:', error);
        res.status(500).send('Internal Server Error');
    }
});

/**
 * Route: GET /update/:id
 * Description: Renders the status update form for a specific parcel.
 */
app.get('/update/:id', async (req, res) => {
    try {
        const parcelId = req.params.id;
        const parcel = await db.collection('buu_pham').findOne({ _id: new ObjectId(parcelId) });
        
        if (!parcel) return res.status(404).send('Parcel not found');
        
        const shippers = await db.collection('nhan_vien_giao_hang').find({}).toArray();
        console.log('>>> [STEP 6] Shippers found for update:', shippers.length);

        res.render('update', { parcel: parcel, shippers: shippers });
    } catch (error) {
        console.error('Error loading update page:', error);
        res.status(500).send('Internal Server Error');
    }
});

/**
 * Route: POST /update/:id
 * Description: Updates the parcel's current status and appends a new entry to the journey history.
 * Operations: Uses $set to update 'trang_thai_hien_tai' and $push to add to 'hanh_trinh'.
 */
app.post('/update/:id', async (req, res) => {
    try {
        const parcelId = req.params.id;
        const newStatus = req.body.trang_thai;
        const currentLocation = req.body.vi_tri;

        await db.collection('buu_pham').updateOne(
            { _id: new ObjectId(parcelId) },
            {
                // Update the current status field and modification date
                $set: {
                    trang_thai_hien_tai: newStatus,
                    shipper: req.body.shipper_id ? {
                        id: req.body.shipper_id,
                        ho_ten: req.body.shipper_name
                    } : null,
                    ngay_cap_nhat: new Date()
                },
                // Add a new record to the journey history array
                $push: {
                    hanh_trinh: {
                        trang_thai: newStatus,
                        vi_tri: currentLocation,
                        thoi_gian: new Date()
                    }
                }
            }
        );

        console.log(`>>> Updated status for parcel ID: ${parcelId}`);
        
        // Redirect back to the detail page to show the new history
        res.redirect(`/detail/${parcelId}`);
        
    } catch (error) {
        console.error('Error updating parcel:', error);
        res.status(500).send('Error updating parcel');
    }
});

/**
 * Route: POST /delete/:id
 * Description: Deletes a specific parcel from the database by its ID.
 * Operations: Uses deleteOne to remove the document.
 */
app.post('/delete/:id', async (req, res) => {
    try {
        const parcelId = req.params.id;

        // Execute the delete operation
        await db.collection('buu_pham').deleteOne({ _id: new ObjectId(parcelId) });

        console.log(`>>> Deleted parcel ID: ${parcelId}`);

        // Redirect user back to the homepage after deletion
        res.redirect('/');
        
    } catch (error) {
        console.error('Error deleting parcel:', error);
        res.status(500).send('Error deleting parcel');
    }
});

/**
 * Route: GET /shippers
 * Description: Retrieves and displays the list of delivery staff (shippers).
 */
app.get('/shippers', async (req, res) => {
    try {
        // Fetch all documents from 'nhan_vien_giao_hang' collection
        const shippers = await db.collection('nhan_vien_giao_hang').find({}).toArray();
        res.render('shippers', { shippers: shippers });
    } catch (error) {
        console.error('Error fetching shippers:', error);
        res.status(500).send('Internal Server Error');
    }
});

/**
 * Route: POST /shippers
 * Description: Adds a new delivery staff member with VALIDATION.
 */
app.post('/shippers', async (req, res) => {
    try {
        // Fetch list first to re-render if error occurs
        const shippers = await db.collection('nhan_vien_giao_hang').find({}).toArray();

        // 1. Validate Required Fields
        if (!req.body.ma_nhan_vien || !req.body.ho_ten || !req.body.khu_vuc_hoat_dong) {
            return res.render('shippers', { shippers: shippers, error: 'Vui lòng điền đầy đủ thông tin (Mã NV, Họ tên, Khu vực)!' });
        }

        // 2. Validate Phone Number
        if (!isValidPhone(req.body.sdt)) {
            return res.render('shippers', { shippers: shippers, error: 'Số điện thoại nhân viên không hợp lệ!' });
        }

        // 3. Check Duplicate Staff Code
        const existingShipper = await db.collection('nhan_vien_giao_hang').findOne({ ma_nhan_vien: req.body.ma_nhan_vien });
        if (existingShipper) {
            return res.render('shippers', { shippers: shippers, error: `Mã nhân viên '${req.body.ma_nhan_vien}' đã tồn tại!` });
        }

        const newShipper = {
            ma_nhan_vien: req.body.ma_nhan_vien.trim(),
            ho_ten: req.body.ho_ten.trim(),
            sdt: req.body.sdt.trim(),
            khu_vuc_hoat_dong: req.body.khu_vuc_hoat_dong.trim()
        };

        await db.collection('nhan_vien_giao_hang').insertOne(newShipper);
        console.log(`>>> Added new shipper: ${newShipper.ma_nhan_vien}`);
        
        res.redirect('/shippers');

    } catch (error) {
        console.error('Error adding shipper:', error);
        res.status(500).send('Error adding shipper');
    }
});

// Start the server
app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});