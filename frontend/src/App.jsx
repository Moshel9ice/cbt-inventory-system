import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './Login';
import Layout from './Layout';
import Director from './Director';
import Cashier from './Cashier';
import Transactions from './Transactions';
import Services from './Services';
import Users from './Users';
import Approvals from './Approvals';
import Expenses from './Expenses';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route element={<Layout />}>
          <Route path="/director" element={<Director />} />
          <Route path="/cashier" element={<Cashier />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/services" element={<Services />} />
          <Route path="/users" element={<Users />} />
          <Route path="/approvals" element={<Approvals />} />
          <Route path="/expenses" element={<Expenses />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
