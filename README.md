# Backend-ledger
# 🧾 Backend Ledger API

A backend application to manage ledger transactions using **Node.js, Express, and MongoDB**.
This API allows users to create, read, update, and delete transaction records.

---

## 🚀 Features

* ➕ Add new transactions
* 📄 View all transactions
* ✏️ Update transaction details
* ❌ Delete transactions
* 🔗 RESTful API structure

---

## 🛠️ Tech Stack

* Node.js
* Express.js
* MongoDB
* Mongoose
* dotenv

---

## 📂 Project Structure

```
backend-ledger/
│
├── src/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   └── app.js / server.js
│
├── .env
├── package.json
└── README.md
```

---

## ⚙️ Installation & Setup

### 1. Clone the repository

```
git clone https://github.com/Luckyraj2608/backend-ledger.git
cd backend-ledger
```

### 2. Install dependencies

```
npm install
```

### 3. Setup environment variables

Create a `.env` file in root folder and add:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

---

## ▶️ Run the Server

```
npm start
```

OR (for development)

```
npm run dev
```

---

## 🔗 API Endpoints

| Method | Endpoint              | Description          |
| ------ | --------------------- | -------------------- |
| GET    | /api/transactions     | Get all transactions |
| POST   | /api/transactions     | Add new transaction  |
| PUT    | /api/transactions/:id | Update transaction   |
| DELETE | /api/transactions/:id | Delete transaction   |

---

## 📌 Example Request (POST)

```
POST /api/transactions
```

```
{
  "title": "Grocery",
  "amount": 500,
  "type": "expense"
}
```

---

## ⚠️ Notes

* Make sure MongoDB is running or use MongoDB Atlas
* Do not upload `.env` file to GitHub
* Add `.env` in `.gitignore`

---

## 👨‍💻 Author

**Lucky Raj**
GitHub: https://github.com/Luckyraj2608

---

## ⭐ Support

If you like this project, give it a ⭐ on GitHub!
