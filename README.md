# DaffaHub - Modern Web Management Dashboard

<div align="center">
  
  ![DaffaHub](https://img.shields.io/badge/DaffaHub-v1.0.0-2563EB?style=for-the-badge&logo=react&logoColor=white)
  ![React](https://img.shields.io/badge/React-18.2-61DAFB?style=flat-square&logo=react)
  ![Vite](https://img.shields.io/badge/Vite-5.0-646CFF?style=flat-square&logo=vite)
  ![Tailwind](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=flat-square&logo=tailwindcss)
  ![Express](https://img.shields.io/badge/Express-4.18-000000?style=flat-square&logo=express)
  ![SQLite](https://img.shields.io/badge/SQLite-3-003B57?style=flat-square&logo=sqlite)
  
</div>

## ✨ Features

- 🎨 **Modern UI/UX** - Beautiful interface inspired by Linear & Notion with smooth animations
- 🌓 **Dark Mode** - Full dark mode support with system preference detection
- 🔐 **Authentication** - Secure JWT authentication with access & refresh tokens
- 👥 **Role-based Access** - Admin and Demo user roles with different permissions
- 📊 **Dashboard** - Interactive stats and charts with real-time data
- 📝 **Notes Management** - CRUD operations with auto-save, tags, and favorites
- 📁 **Projects Tracking** - Grid/Table views, filters, progress tracking
- 💰 **Clients & Finance** - Financial overview, payment tracking, sortable datatable

## 🖼️ Screenshots

### Login Page
Clean login interface with dual credential buttons for quick access.

### Dashboard
Beautiful stats cards with animated charts showing project and income analytics.

### Notes
Two-column layout with search, filters, and auto-saving editor.

### Projects
Grid and table views with status filters and progress tracking.

### Clients
Financial overview cards with sortable datatable.

## 🚀 Tech Stack

### Frontend
- **React 18** - Modern React with hooks
- **Vite** - Lightning fast build tool
- **Tailwind CSS** - Utility-first styling
- **Framer Motion** - Smooth animations
- **Recharts** - Beautiful charts
- **React Query** - Server state management
- **React Router v6** - Client-side routing
- **Headless UI** - Accessible UI components
- **Heroicons** - Beautiful icons

### Backend
- **Express.js** - Fast, minimal web framework
- **better-sqlite3** - Synchronous SQLite for Node.js
- **JWT** - JSON Web Tokens for authentication
- **bcryptjs** - Password hashing
- **Zod** - Schema validation

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn

### 1. Clone the repository
```bash
git clone https://github.com/daffa-aditya-p/Sistem-Monitoring-.git
cd Sistem-Monitoring-
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
# Edit .env file with your configuration
```

### 4. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### 5. Start Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 6. Access the Application
Open http://localhost:5173 in your browser.

---

## 📱 Running on Termux (Android)

DaffaHub is fully compatible with Termux! Follow these steps:

### 1. Install Required Packages
```bash
pkg update && pkg upgrade
pkg install nodejs git python make clang
```

### 2. Clone and Setup
```bash
git clone https://github.com/daffa-aditya-p/Sistem-Monitoring-.git
cd Sistem-Monitoring-
```

### 3. Install Backend
```bash
cd backend
npm install
cp .env.example .env
```

### 4. Install Frontend
```bash
cd ../frontend
npm install
```

### 5. Run the Application

**Terminal 1 (Backend):**
```bash
cd backend && npm run dev
```

**Terminal 2 (Frontend) - Use `--host` for mobile access:**
```bash
cd frontend && npm run dev -- --host
```

### 6. Access from Browser
- Open your Android browser
- Go to `http://localhost:5173` or the network URL shown in terminal

### Termux Tips:
- Use `termux-wake-lock` to prevent Termux from sleeping
- Split terminal with `Ctrl+Alt+←/→` in Termux
- For production, build frontend with `npm run build` and serve static files

## 🔑 Default Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | daffaaditya@daffadev.my.id | daffajago123 |
| **Demo** | demo@daffadev.my.id | demo123 |

> **Note:** Demo users can only view the dashboard. Admin users have full access to all features.

## 🏗️ Project Structure

```
daffahub/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js       # SQLite configuration
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js
│   │   │   ├── validate.middleware.js
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── notes.routes.js
│   │   │   ├── projects.routes.js
│   │   │   └── clients.routes.js
│   │   └── server.js
│   ├── data/                     # SQLite database
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/           # Reusable UI components
│   │   │   ├── layout/           # Layout components
│   │   │   └── charts/           # Dashboard charts
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── pages/
│   │   │   ├── Auth/
│   │   │   ├── Dashboard/
│   │   │   ├── Notes/
│   │   │   ├── Projects/
│   │   │   └── Clients/
│   │   ├── services/
│   │   │   └── api.js            # Axios configuration
│   │   ├── utils/
│   │   │   └── helpers.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
│
└── README.md
```

## 🎨 Design System

### Colors
- **Primary:** Blue gradient (`#2563EB` to `#1E40AF`)
- **Background Light:** `#F8FAFC`
- **Background Dark:** `#0F172A`

### Typography
- **Font:** Inter (Google Fonts)
- **Sizes:** 12px - 32px with consistent scale

### Components
- **Border Radius:** 12px (cards), 8px (inputs), 24px (badges)
- **Shadows:** Subtle shadows with dark mode variants
- **Animations:** Framer Motion with spring physics

## 📜 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | User logout |
| GET | `/api/auth/me` | Get current user |

### Notes
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notes` | Get all notes |
| GET | `/api/notes/:id` | Get single note |
| POST | `/api/notes` | Create note |
| PUT | `/api/notes/:id` | Update note |
| DELETE | `/api/notes/:id` | Delete note |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | Get all projects |
| GET | `/api/projects/stats` | Get project statistics |
| GET | `/api/projects/:id` | Get single project |
| POST | `/api/projects` | Create project |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |

### Clients
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/clients` | Get all clients |
| GET | `/api/clients/stats` | Get client statistics |
| GET | `/api/clients/:id` | Get single client |
| POST | `/api/clients` | Create client |
| PUT | `/api/clients/:id` | Update client |
| DELETE | `/api/clients/:id` | Delete client |

## 🧪 Development

### Available Scripts

**Backend:**
```bash
npm run dev      # Start development server with nodemon
npm start        # Start production server
```

**Frontend:**
```bash
npm run dev      # Start Vite dev server
npm run build    # Build for production
npm run preview  # Preview production build
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Daffa Aditya**
- Website: [daffadev.my.id](https://daffadev.my.id)
- Email: daffaaditya@daffadev.my.id

---

<div align="center">
  Made with ❤️ by Daffa Aditya
</div>
