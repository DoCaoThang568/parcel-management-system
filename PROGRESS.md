# Progress Tracker - Dashboard & Shipper Assignment

## Completed ✅

### Phase 1: Dashboard Statistics

- [x] **Step 1:** Backend calculation (calculate stats in server.js)
- [x] **Step 2:** Frontend display (4 stat cards on homepage)

### Phase 2: Shipper Assignment (Create Flow)

- [x] **Step 3:** Backend preparation - fetch shippers in GET /create
- [x] **Step 4:** Frontend selection - add shipper dropdown in create.ejs
- [x] **Step 5:** Backend saving - save shipper to database + fix validation errors

### Phase 4: Display Shipper Info

- [x] **Step 9:** Homepage display - add "Shipper" column to parcel list table

## In Progress 🚧

### Phase 3: Shipper Assignment (Update Flow)

- [ ] **Step 6:** Backend preparation - fetch shippers in GET /update/:id
- [ ] **Step 7:** Frontend selection - add shipper dropdown in update.ejs (pre-select current)
- [ ] **Step 8:** Backend saving - update shipper in POST /update/:id

### Phase 4: Display Shipper Info (Continued)

- [ ] **Step 10:** Detail page display - show shipper info in detail.ejs

## Notes

- Dashboard stats: Total, Delivering (Đang vận chuyển), Completed (Giao thành công), Pending (Chờ lấy hàng)
- Shipper data saved as snapshot: `{ id, ho_ten }` in parcel document
- Validation error handling: Always pass `shippers` array when re-rendering create form
