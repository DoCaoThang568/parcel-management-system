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
 * Description: Retrieves all parcels from the database and returns them as JSON.
 * Purpose: Initial testing of database connectivity and data retrieval.
 */
app.get('/', async (req, res) => {
    try {
        // Fetch all documents from the 'buu_pham' collection
        const parcels = await db.collection('buu_pham').find({}).toArray();
        
        // Render the 'index.ejs' template and pass the data object 'parcels'
        res.render('index', { parcels: parcels });
    } catch (error) {
        console.error('Error rendering homepage:', error);
        res.status(500).send('Internal Server Error');
    }
});

/**
 * Route: POST /create
 * Description: Handles the form submission, constructs the parcel object, and inserts it into MongoDB.
 */
app.post('/create', async (req, res) => {
    try {
        // Construct the document object from form data
        const newParcel = {
            ma_don_hang: req.body.ma_don_hang,
            ten_san_pham: req.body.ten_san_pham,
            khoi_luong: parseFloat(req.body.khoi_luong),
            phi_van_chuyen: parseInt(req.body.phi_van_chuyen),
            tien_thu_ho_COD: 0, // Default value
            
            // Embedded Object: Sender Information
            nguoi_gui: {
                ho_ten: req.body.gui_ten,
                sdt: req.body.gui_sdt,
                dia_chi: req.body.gui_diachi
            },
            
            // Embedded Object: Receiver Information
            nguoi_nhan: {
                ho_ten: req.body.nhan_ten,
                sdt: req.body.nhan_sdt,
                dia_chi: req.body.nhan_diachi
            },
            
            trang_thai_hien_tai: "Chờ lấy hàng", // Initial status
            
            // Embedded Array: Tracking History (Initialize with creation event)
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

        // Insert the new document into the collection
        await db.collection('buu_pham').insertOne(newParcel);
        
        console.log(`>>> Created new parcel: ${newParcel.ma_don_hang}`);
        
        // Redirect user back to the homepage
        res.redirect('/');
        
    } catch (error) {
        console.error('Error creating parcel:', error);
        res.status(500).send('Error creating parcel');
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

// Start the server
app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});

/**
 * Route: GET /create
 * Description: Renders the form to create a new parcel order.
 */
app.get('/create', (req, res) => {
    res.render('create');
});