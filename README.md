# TimeWalk AI - Complete Project

## 🚀 Quick Start

Follow these steps to run the project on your PC.

### Step 1: Install Dependencies

Open a terminal in this folder and run:

```bash
npm install
```

### Step 2: Setup Database

```bash
npx prisma db push
npx prisma generate
```

### Step 3: Run the App

```bash
npm run dev
```

### Step 4: Open in Browser

Go to: **http://localhost:3000**

---

## 🎮 How to Use

1. Enter any location (e.g., "Paris, France")
2. Select a year using the slider (1900-2024)
3. Click "Begin Journey"
4. View the AI-generated historical scene and narrative!

---

## 📁 Project Structure

```
timewalk-ai/
├── prisma/
│   └── schema.prisma       # Database schema
├── src/
│   ├── app/
│   │   ├── api/timewalk/   # API endpoint
│   │   ├── globals.css     # Global styles
│   │   ├── layout.tsx      # Root layout
│   │   └── page.tsx        # Main application
│   ├── components/ui/      # UI components
│   └── lib/
│       ├── db.ts           # Database connection
│       └── utils.ts        # Utility functions
├── .env                    # Environment variables
├── package.json
└── ...
```

---

## 🔧 Requirements

- Node.js 18 or higher
- npm or bun

---

## ❓ Troubleshooting

### Module not found error
```bash
npm install
```

### Database error
```bash
npx prisma db push
npx prisma generate
```

### Port 3000 in use
```bash
npm run dev -- -p 3001
```

---

## 🏆 AINC'26 Innovation Challenge

**TimeWalk AI** - Travel Through Time, Not Just Space

Good luck! 🚀
