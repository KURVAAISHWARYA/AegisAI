import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { Landing } from '@/pages/Landing';
import { Dashboard } from '@/pages/Dashboard';
import { SubmitIssue } from '@/pages/SubmitIssue';
import { IssueList } from '@/pages/IssueList';
import { Investigation } from '@/pages/Investigation';
import { Settings } from '@/pages/Settings';

function App() {
  useEffect(() => {
    const saved = localStorage.getItem('issuemate-theme');
    if (saved === 'dark') document.documentElement.classList.add('dark');
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/submit" element={<SubmitIssue />} />
          <Route path="/issues" element={<IssueList />} />
          <Route path="/issues/:id" element={<Investigation />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
