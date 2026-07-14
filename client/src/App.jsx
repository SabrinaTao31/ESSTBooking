import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";

import Home from "./pages/user/Home";
import UserRooms from "./pages/user/Rooms";
import UserBookings from "./pages/user/Bookings";
import Notifications from "./pages/user/Notifications";
import Profile from "./pages/user/Profile";

import Dashboard from "./pages/admin/Dashboard";
import AdminRooms from "./pages/admin/Rooms";
import AdminBookings from "./pages/admin/Bookings";
import AdminAnnexes from "./pages/admin/Annexes";
import Statistics from "./pages/admin/Statistics";

import UserLayout from "./layouts/UserLayout";
import AdminLayout from "./layouts/AdminLayout";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<UserLayout />}>
          <Route path="/user/home" element={<Home />} />
          <Route path="/user/rooms" element={<UserRooms />} />
          <Route path="/user/bookings" element={<UserBookings />} />
          <Route
            path="/user/notifications"
            element={<Notifications />}
          />
          <Route path="/user/profile" element={<Profile />} />
        </Route>

        <Route element={<AdminLayout />}>
          <Route
            path="/admin/dashboard"
            element={<Dashboard />}
          />
          <Route path="/admin/rooms" element={<AdminRooms />} />
          <Route
            path="/admin/bookings"
            element={<AdminBookings />}
          />
          <Route
            path="/admin/annexes"
            element={<AdminAnnexes />}
          />
          <Route
            path="/admin/statistics"
            element={<Statistics />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;