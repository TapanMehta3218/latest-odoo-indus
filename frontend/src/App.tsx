import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import DashboardPage from "./pages/Dashboard";
import ProductsPage from "./pages/Products";
import StockPage from "./pages/Stock";
import LedgerPage from "./pages/Ledger";
import ReceiptsPage from "./pages/Receipts";
import DeliveriesPage from "./pages/Deliveries";
import TransfersPage from "./pages/Transfers";
import AdjustmentsPage from "./pages/Adjustments";
import WarehousesPage from "./pages/Warehouses";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/"            element={<DashboardPage />} />
            <Route path="/products"    element={<ProductsPage />} />
            <Route path="/stock"       element={<StockPage />} />
            <Route path="/ledger"      element={<LedgerPage />} />
            <Route path="/receipts"    element={<ReceiptsPage />} />
            <Route path="/deliveries"  element={<DeliveriesPage />} />
            <Route path="/transfers"   element={<TransfersPage />} />
            <Route path="/adjustments" element={<AdjustmentsPage />} />
            <Route path="/warehouses"  element={<WarehousesPage />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*"            element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
