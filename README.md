# Expo Router Padel App Starter

This project is a mobile app starter built with [Expo Router](https://expo.dev/router) and [React Native], set up with a basic **authentication flow**, route protection, and theming system.

---

## 🔧 Tech Stack

- **Expo SDK 53**
- **Expo Router v5**
- **React Native**
- **Context-based Authentication**
- **Secure persistent session** with `expo-secure-store`
- **Dynamic theming** using custom `Text` and `View` components
- **Expo Fonts + FontAwesome icons**

---

## ✅ Features Implemented

- 🔐 **Auth Flow**: Context + `SessionProvider` that persists sessions securely
- 🛡️ **Protected Routes**: `(app)/_layout.tsx` guards access to tabs with redirects
- 🧭 **Tab Navigation**: Inside `(app)/(tabs)/_layout.tsx` using `<Tabs />`
- 🎨 **Consistent UI**: Custom themed `Text`, `View`, and `Screen` wrappers
- 🚪 **Sign In/Out**: Minimal sign-in screen + logout options in multiple tabs
- 📂 **Organized Routing**: Clean folder structure using route groups

---

## 🛠 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/your-repo-name.git
cd your-repo-name

2. Install dependencies
bash
Copy
Edit
npm install
3. Run the app
bash
Copy
Edit
npx expo start
If you see warnings about incompatible versions, run npx expo install to fix them.

🔁 Keeping Dependencies Updated
This app uses Expo-managed versions. To align packages with the current Expo SDK:

bash
Copy
Edit
npx expo install
To update manually:

bash
Copy
Edit
npx expo install expo@latest expo-router@latest
