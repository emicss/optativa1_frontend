import LoginPage from "./pages/LoginPage.jsx";
import Workspace from "./components/layout/BillingWorkspace.jsx";
import { useAuth } from "./context/AuthContext.jsx";
export default function App() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Workspace /> : <LoginPage />;
}
