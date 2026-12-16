import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import Login from './features/authentication/Login';
import Cards from './pages/Cards';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import Friends from './pages/Friends';
import Portfolio from './pages/Portfolio';
import WeeklyReport from './pages/WeeklyReport';
import GlobalStyles from './styles/GlobalStyles';
import Header from './ui/Header';
import ProtectedRoute from './ui/ProtectedRoute';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
    },
  },
});

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ReactQueryDevtools />
      <GlobalStyles>
        <BrowserRouter>
          <Header />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/expenses" element={<Expenses />} />
              <Route path="/reports/weekly" element={<WeeklyReport />} />
              <Route path="/friends" element={<Friends />} />
              <Route path="/cards" element={<Cards />} />
              <Route path="/portfolio" element={<Portfolio />} />
            </Route>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </GlobalStyles>
      <Toaster
        position="top-center"
        gutter={12}
        containerStyle={{ margin: '8px' }}
        toastOptions={{
          success: {
            duration: 3000,
          },
          error: {
            duration: 5000,
          },
          style: {
            fontSize: '16px',
            maxWidth: '500px',
            padding: '16px 24px',
            backgroundColor: '#FFFFFF',
            color: '#374151',
          },
        }}
      />
    </QueryClientProvider>
  );
};

export default App;
