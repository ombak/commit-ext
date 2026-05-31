import { useState } from "react";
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

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  return (
    <Router>
      <div className="flex flex-col h-screen bg-gray-50">
        {isLoggedIn && <Navbar />}
        <div className="flex-1 overflow-y-auto">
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
      </div>
    </Router>
  );
}

export default App;
