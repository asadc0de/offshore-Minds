import { createBrowserRouter, RouterProvider, ScrollRestoration, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
import ProtectedRoute from './components/admin/ProtectedRoute';
import { useTheme } from './context/ThemeContext';

// Lazy Load Pages
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Services = lazy(() => import('./pages/Services'));
const WebsiteServices = lazy(() => import('./pages/WebsiteServices'));
const ServiceDetail = lazy(() => import('./pages/ServiceDetail'));
const SubServiceDetail = lazy(() => import('./pages/SubServiceDetail'));
const CaseStudies = lazy(() => import('./pages/CaseStudies'));
const Blogs = lazy(() => import('./pages/Blogs'));
const BlogDetail = lazy(() => import('./pages/BlogDetail'));
const CaseStudyDetail = lazy(() => import('./pages/CaseStudyDetail'));
const Careers = lazy(() => import('./pages/Careers'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const Terms = lazy(() => import('./pages/Terms'));
const Disclaimers = lazy(() => import('./pages/Disclaimers'));
const Login = lazy(() => import('./pages/admin/Login'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const OffshoreMindsAI = lazy(() => import('./pages/OffshoreMindsAI'));
const DynamicPage = lazy(() => import('./pages/DynamicPage'));

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <Suspense fallback={<div className="min-h-screen bg-bloom-dark" />}>
        <ScrollRestoration />
        <Layout />
      </Suspense>
    ),
    children: [
      { index: true, element: <Home /> },
      { path: "about", element: <About /> },
      { path: "contact", element: <Contact /> },
      { path: "services", element: <Services /> },
      { path: "services/website-services", element: <WebsiteServices /> },
      { path: "services/:serviceId", element: <ServiceDetail /> },
      { path: "services/:serviceId/sub/:subServiceId", element: <SubServiceDetail /> },
      { path: "services/:serviceId/:slug", element: <DynamicPage /> },
      { path: "case-studies", element: <CaseStudies /> },
      { path: "case-studies/:id", element: <CaseStudyDetail /> },
      { path: "blogs", element: <Blogs /> },
      { path: "blogs/:id", element: <BlogDetail /> },
      { path: "careers", element: <Careers /> },
      { path: "careers/:id", element: <Careers /> },
      {
        path: "admin",
        element: <ProtectedRoute />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: "dashboard", element: <Dashboard /> },
          { path: "pages", element: <Dashboard portal="pages" /> },
          { path: "blogs", element: <Dashboard portal="blogs" /> },
          { path: "jobs", element: <Dashboard portal="jobs" /> },
          { path: "case-studies", element: <Dashboard portal="case-studies" /> },
        ]
      },
      { path: "admin/login", element: <Login /> },
      { path: "p/:slug", element: <DynamicPage /> },
      { path: "page/:slug", element: <DynamicPage /> },
      { path: "about/:slug", element: <DynamicPage /> },
      { path: "privacy-policy", element: <PrivacyPolicy /> },
      { path: "terms-and-conditions", element: <Terms /> },
      { path: "disclaimers", element: <Disclaimers /> },
      { path: "offshoreminds-ai", element: <OffshoreMindsAI /> },
      { path: ":slug", element: <DynamicPage /> },
    ],
  },
]);

function App() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <>
      <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
          style: {
            background: isDark ? '#161331' : '#ffffff',
            color: isDark ? '#EAEAEA' : '#0f172a',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #e2e8f0',
            borderRadius: '1rem',
            padding: '1rem',
            backdropFilter: 'blur(10px)',
            boxShadow: isDark ? '0 10px 25px rgba(0,0,0,0.4)' : '0 10px 25px rgba(0,0,0,0.08)',
          },
          success: {
            iconTheme: {
              primary: '#5D5CDE',
              secondary: '#fff',
            },
          },
          loading: {
            iconTheme: {
              primary: '#5D5CDE',
              secondary: isDark ? '#161331' : '#ffffff',
            },
          }
        }}
      />
      <RouterProvider router={router} />
    </>
  );
}

export default App;
