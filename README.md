# Parcel Delivery Management System (NoSQL Project)

This is a web application for managing parcel deliveries, built with **Node.js**, **Express**, and **MongoDB**.

## 1. Prerequisites

Before installing, ensure you have the following software installed:

- **Node.js**: (Version 14 or higher). Download at: [nodejs.org](https://nodejs.org/)
- **MongoDB**: (MongoDB Community Server). Download at: [mongodb.com](https://www.mongodb.com/try/download/community)
- **MongoDB Compass** (Optional): GUI tool for viewing database data.

## 2. Installation

1.  **Download Source Code**:
    Download or clone the project folder to your computer.

2.  **Open Terminal/Command Prompt**:
    Navigate to the project root directory (where `package.json` and `server.js` are located).

    ```bash
    cd d:\NoSQL\src
    ```

    _(Note: Adjust the path to where you saved the project)_

3.  **Install Dependencies**:
    Run the following command to install required libraries (`express`, `ejs`, `mongodb`):
    ```bash
    npm install
    ```

## 3. Database Configuration

1.  **Start MongoDB**:
    Ensure the MongoDB Service is running on your machine (usually on port `27017`).

2.  **Database Name**:
    The application is configured to connect to a database named **`GiaoNhanBuuPham`**.
    - You do not need to create the database manually. MongoDB will automatically create the database and collections when you insert data for the first time (e.g., creating a new order).

## 4. Running the Application

1.  **Start the Server**:
    In the project directory, run:

    ```bash
    node server.js
    ```

2.  **Success**:
    If successful, you will see the following message in the terminal:
    ```
    >>> Successfully connected to MongoDB.
    Server is running at http://localhost:3000
    ```

## 5. Usage

1.  Open a web browser (Chrome, Edge, Firefox...).
2.  Go to: [http://localhost:3000](http://localhost:3000)
3.  **Key Features**:
    - **Home**: View parcel list, search, view statistics.
    - **Create Order**: Click "Create New Order" to add a parcel.
    - **Detail & Update**: Click "View Detail" on an order to see journey history or update status/shipper.
    - **Shipper Management**: Access `/shippers` or the "Manage Staff" button to add delivery staff.

## 6. Project Structure

- `server.js`: Main backend file and database connection.
- `views/`: Contains UI templates (.ejs).
- `public/`: Contains static files (CSS, images).
- `package.json`: Library dependencies.
