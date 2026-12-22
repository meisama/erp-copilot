import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AppLayout from './layout/AppLayout'
import Dashboard from './pages/Dashboard'
import RfqList from './pages/RfqList'
import RfqDetail from './pages/RfqDetail'
import QuotesList from './pages/QuotesList'
import QuoteDraft from './pages/QuoteDraft'
import Catalog from './pages/Catalog'
import Customers from './pages/Customers'
import CustomerDetail from './pages/CustomerDetail'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="rfqs" element={<RfqList />} />
          <Route path="rfqs/:id" element={<RfqDetail />} />
          <Route path="quotes" element={<QuotesList />} />
          <Route path="quotes/:id" element={<QuoteDraft />} />
          <Route path="catalog" element={<Catalog />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
