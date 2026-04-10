# InnoConnect React Frontend

This is the React frontend for InnoConnect application, converted from Flutter.

## Features

- 🔐 User & Company Authentication
- 📝 Post Creation & Management
- 💡 Idea Submission System
- ❤️ Like Posts
- 👤 User Profiles
- 🏢 Company Dashboards

## Project Structure

```
src/
├── components/          # Reusable components
│   ├── PostCard.js
│   └── BottomNavBar.js
├── screens/            # Main screens
│   ├── SplashScreen.js
│   ├── OverviewScreen.js
│   ├── LoginScreen.js
│   ├── RegisterScreen.js
│   ├── PostsScreen.js
│   └── UserProfileScreen.js
├── services/           # API and Auth services
│   ├── apiService.js
│   └── authService.js
├── models/             # Data models
│   ├── User.js
│   ├── Post.js
│   └── Company.js
├── App.js             # Main app with routing
└── index.js           # Entry point
```

## Setup & Installation

1. Install dependencies:
```bash
cd frontend-react
npm install
```

2. Make sure the backend server is running on `http://localhost:5000`

3. Start the React development server:
```bash
npm start
```

The app will open at `http://localhost:3000`

## Available Scripts

- `npm start` - Runs the app in development mode
- `npm build` - Builds the app for production
- `npm test` - Runs tests
- `npm eject` - Ejects from Create React App (one-way operation)

## API Integration

The app connects to the backend API at `http://localhost:5000`. All API calls are handled through the `apiService.js` which includes:

- Authentication (login, register, password reset)
- Post management (create, read, delete)
- Idea submission and management
- Like functionality
- User profile management

## Authentication Flow

1. **Guest Access**: Users can browse posts without logging in
2. **User Login**: Regular users can view all posts and submit ideas
3. **Company Login**: Companies can create posts and view only their posts
4. **Registration**: Separate flows for users and companies

## Key Features

### For Users:
- Browse all company posts
- Submit innovative ideas to posts
- Like posts
- View profile information

### For Companies:
- Create posts with images and descriptions
- View only their company posts
- Delete their own posts
- Manage ideas submitted by users

## Differences from Flutter Version

This React version maintains all functionality of the Flutter app with:
- Modern React hooks (useState, useEffect)
- React Router for navigation
- Axios for API calls
- CSS modules for styling
- Responsive design
- Modal dialogs for forms

## Browser Support

Works on all modern browsers:
- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Notes

- Make sure backend server is running before starting frontend
- Default backend URL is `http://localhost:5000`
- Images are served from backend `/uploads` directory
- Authentication tokens are stored in localStorage
