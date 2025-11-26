// src/App.tsx
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LoginPage from './pages/Login';
import CreateOrder from './pages/CreateOrder';
import OrdersListWithSocket from './pages/OrdersListWithSocket';
import UserOrder from './pages/UserOrder';
import OrdersListWithSocketMonthly from './pages/monthlyData';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage/>} />
        <Route path="/create" element={<CreateOrder/>} />
        <Route path="/orders" element={<OrdersListWithSocket/>} />
        <Route path="/user-order" element={<UserOrder/>} />
        <Route path="/monthly-data" element={<OrdersListWithSocketMonthly/>} />
      </Routes>
    </BrowserRouter>
  );
}
