# 🎓 LearnSphere – Student Learning & Performance Analytics Platform

**Learn. Grow. Achieve.**

LearnSphere is a web-based learning and performance analytics platform designed to improve the learning experience of students through smart assessments, AI-powered question generation, course management, and performance tracking.

The platform provides separate dashboards for Students, Instructors, and Administrators, making learning and academic management more organized and efficient.

## ✨ Key Features

### 👨‍🎓 Student Module
- Student registration and secure login.
- Explore available courses.
- Request course enrollment with instructor approval.
- Access enrolled courses and learning materials.
- Attend online assessments with a countdown timer.
- View assessment results and performance.
- Track learning progress.

### 👨‍🏫 Instructor Module
- Instructor dashboard.
- Create and manage courses.
- Approve or reject student enrollment requests.
- Upload learning materials.
- Create and publish assessments.
- AI-powered question generation using Google Gemini.
- Review and approve AI-generated questions.
- Monitor student performance.

### 🛡️ Admin Module
- Admin authentication.
- Manage student accounts.
- Add and manage instructors.
- Manage courses.
- View platform statistics and reports.
- Monitor overall platform activity.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcrypt |
| AI Integration | Google Gemini API |
| Development Tools | Visual Studio Code, Git, GitHub |

## 📁 Project Structure

```text
LearnSphere/
│
├── Server/
│   ├── middleware/
│   ├── routes/
│   ├── uploads/
│   ├── db.js
│   ├── server.js
│   └── package.json
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   └── package.json
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/TanushkaVadapalli/LearnSphere.git
```

### 2. Navigate to the Project

```bash
cd LearnSphere
```

### 3. Backend Setup

```bash
cd Server
npm install
```

Create a `.env` file inside the `Server` folder and configure the following variables:

```env
PORT=5000
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=your_database_name
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```

Configure your MySQL database and create the required tables.

Start the backend:

```bash
npm run dev
```

### 4. Frontend Setup

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the local development URL displayed in your terminal, usually:

```text
http://localhost:5173
```

## 🔐 Security

- Password hashing for secure user credentials.
- JWT-based authentication.
- Role-based access control.
- Environment variables for sensitive configuration.
- Protected backend routes.

**Important:** Never upload your `.env` file or expose API keys, database passwords, or JWT secrets.

## 🎯 Project Objective

The main objective of LearnSphere is to create an integrated digital learning environment where students can access learning resources, participate in assessments, and monitor their academic progress, while instructors and administrators can efficiently manage the learning process.

## 🚀 Future Enhancements

- Advanced learning analytics and visual reports.
- Personalized learning recommendations.
- More AI-powered learning features.
- Enhanced student progress predictions.
- Improved mobile responsiveness.

## 👩‍💻 Developed By

**Tanushka Vadapalli**

GitHub: [@TanushkaVadapalli](https://github.com/TanushkaVadapalli)

---

⭐ If you find this project interesting, consider giving this repository a star!

**LearnSphere – Learn. Grow. Achieve.**
