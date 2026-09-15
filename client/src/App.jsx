import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import QuizPage from './pages/QuizPage.jsx';
import ResultPage from './pages/ResultPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AttemptDetailPage from './pages/AttemptDetailPage.jsx';
import ManageContentPage from './pages/ManageContentPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/quiz" element={<QuizPage />} />
        <Route path="/result" element={<ResultPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/attempts/:id" element={<AttemptDetailPage />} />
        <Route path="/admin/content" element={<ManageContentPage />} />
        <Route path="/admin/questions" element={<Navigate to="/admin/content" replace />} />
        <Route path="/admin/login" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
