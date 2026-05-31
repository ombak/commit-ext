import { useState, useEffect } from "react";
import {
  HashRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import CommentManager from "./pages/CommentManager";
import Categories from "./pages/Categories";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Navbar from "./components/Navbar";
import { getAuthToken } from "./services/authService";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    getAuthToken()
      .then(() => setIsLoggedIn(true))
      .catch(() => {})
      .finally(() => setIsChecking(false));
  }, []);

  if (isChecking) return null;

  return (
    <Router>
      <div className="app-container">
        <div className="app-content">
          <Routes>
            <Route
              path="/"
              element={
                isLoggedIn ? (
                  <Navigate to="/dashboard" />
                ) : (
                  <Login setIsLoggedIn={setIsLoggedIn} />
                )
              }
            />
            <Route
              path="/dashboard"
              element={isLoggedIn ? <Dashboard /> : <Navigate to="/" />}
            />
            <Route
              path="/comments"
              element={isLoggedIn ? <CommentManager /> : <Navigate to="/" />}
            />
            <Route
              path="/categories"
              element={isLoggedIn ? <Categories /> : <Navigate to="/" />}
            />
            <Route
              path="/analytics"
              element={isLoggedIn ? <Analytics /> : <Navigate to="/" />}
            />
            <Route
              path="/settings"
              element={
                isLoggedIn ? (
                  <Settings setIsLoggedIn={setIsLoggedIn} />
                ) : (
                  <Navigate to="/" />
                )
              }
            />
          </Routes>
        </div>
        {isLoggedIn && <Navbar />}
      </div>
    </Router>
  );
}

export default App;
