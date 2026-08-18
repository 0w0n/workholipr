import { createBrowserRouter, Navigate } from "react-router";
import { Root } from "./components/Root";
import { Login } from "./components/Login";
import { SignUp } from "./components/SignUp";
import { PropertyDetail } from "./components/PropertyDetail";
import { Booking } from "./components/Booking";
import { Admin } from "./components/Admin";
import { MyBookings } from "./components/MyBookings";
import { NoticeDetail } from "./components/NoticeDetail";
import { WriteReview } from "./components/WriteReview";
import { AdminCalendar } from "./components/AdminCalendar";
import { ForgotPassword } from "./components/ForgotPassword";
import { ResetPassword } from "./components/ResetPassword";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, element: <Navigate to="/login" replace /> },
      { path: "login", Component: Login },
      { path: "forgot-password", Component: ForgotPassword },
      { path: "reset-password", Component: ResetPassword },
      { path: "property", Component: PropertyDetail },
      { path: "booking", Component: Booking },
      { path: "signup", Component: SignUp },
      { path: "admin", Component: Admin },
      { path: "mybookings", Component: MyBookings },
      { path: "notice/:id", Component: NoticeDetail },
      { path: "review/:id", Component: WriteReview },
      { path: "admin/calendar", Component: AdminCalendar },
    ],
  },
]);
