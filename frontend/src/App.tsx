import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home                from "./pages/Home";
import BatchPublicPage     from "./pages/BatchPublicPage";
import ProducerDashboard   from "./pages/ProducerDashboard";
import ProcessorDashboard  from "./pages/ProcessorDashboard";
import LogisticianDashboard from "./pages/LogisticianDashboard";
import DistributorDashboard from "./pages/DistributorDashboard";
import AdminDashboard      from "./pages/AdminDashboard";

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/"              element={<Home />} />
          <Route path="/batch/:id"     element={<BatchPublicPage />} />
          <Route path="/producer"      element={<ProducerDashboard />} />
          <Route path="/processor"     element={<ProcessorDashboard />} />
          <Route path="/logistician"   element={<LogisticianDashboard />} />
          <Route path="/distributor"   element={<DistributorDashboard />} />
          <Route path="/admin"         element={<AdminDashboard />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
