import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Alert, AlertDescription } from "../components/ui/alert";
import { Zap, Info, AlertCircle } from "lucide-react";
import { useAuth } from "../lib/auth-context";

export default function Login() {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();
  const [language, setLanguage] = useState("en");
  const [showDemoCredentials, setShowDemoCredentials] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, navigate]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    const success = login(email, password);
    
    if (success) {
      // Navigation will be handled by Root component based on role
      navigate("/");
    } else {
      setError("Invalid email or password. Please try again.");
    }
  };

  const demoCredentials = [
    { role: "Customer", username: "customer@demo.com", password: "customer123", color: "bg-[#EAF3FC] border-gray-200" },
    { role: "Staff", username: "staff@demo.com", password: "staff123", color: "bg-green-50 border-green-200" },
    { role: "Supervisor", username: "supervisor@demo.com", password: "supervisor123", color: "bg-purple-50 border-purple-200" },
    { role: "Manager", username: "manager@demo.com", password: "manager123", color: "bg-orange-50 border-orange-200" },
    { role: "Administrator", username: "admin@demo.com", password: "admin123", color: "bg-red-50 border-gray-200" },
  ];

  const fillCredentials = (username: string, pass: string) => {
    setEmail(username);
    setPassword(pass);
    setError("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#005BAA] to-[#003F7D] flex items-center justify-center p-4">
      <div className="w-full max-w-5xl flex flex-col lg:flex-row gap-6">
        {/* Demo Credentials Panel */}
        {showDemoCredentials && (
          <Card className="w-full lg:w-96 self-start">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Info className="w-5 h-5 text-[#005BAA]" />
                  Demo Credentials
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDemoCredentials(false)}
                  className="h-8 px-2"
                >
                  Hide
                </Button>
              </div>
              <CardDescription>Click on any role to auto-fill login credentials</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {demoCredentials.map((cred) => (
                <div
                  key={cred.role}
                  className={`p-3 rounded-lg border cursor-pointer hover:shadow-md transition-shadow ${cred.color}`}
                  onClick={() => fillCredentials(cred.username, cred.password)}
                >
                  <div className="font-semibold text-sm text-gray-900">{cred.role}</div>
                  <div className="text-xs text-gray-600 mt-1">
                    <div>Username: <span className="font-mono">{cred.username}</span></div>
                    <div>Password: <span className="font-mono">{cred.password}</span></div>
                  </div>
                </div>
              ))}
              <Alert className="mt-4">
                <AlertDescription className="text-xs">
                  This is a prototype system. All credentials are for demonstration purposes only.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        )}

        {/* Login Card */}
        <Card className="w-full lg:flex-1">
          <CardHeader className="space-y-1 text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-[#005BAA] rounded-full flex items-center justify-center">
                <Zap className="w-8 h-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-2xl">PowerGrid AI</CardTitle>
            <CardDescription>AI-Powered Incident Reporting System</CardDescription>
          </CardHeader>
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {!showDemoCredentials && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDemoCredentials(true)}
                  className="w-full mb-2"
                >
                  <Info className="w-4 h-4 mr-2" />
                  Show Demo Credentials
                </Button>
              )}
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="rw">Kinyarwanda</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email or Username</Label>
                <Input
                  id="email"
                  type="text"
                  placeholder="Enter your email or username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    to="/forgot-password"
                    className="text-sm text-[#005BAA] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button type="submit" className="w-full">
                Sign In
              </Button>
              <p className="text-sm text-center text-gray-600">
                Don't have an account?{" "}
                <Link to="/register" className="text-[#005BAA] hover:underline">
                  Register here
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}