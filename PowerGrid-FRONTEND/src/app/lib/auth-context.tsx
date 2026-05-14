import { createContext, useContext, useState, ReactNode } from "react";

export type UserRole = "customer" | "staff" | "supervisor" | "manager" | "administrator";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => boolean;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Demo user database
const demoUsers: Record<string, { password: string; user: User }> = {
  "customer@demo.com": {
    password: "customer123",
    user: {
      id: "user-001",
      name: "John Customer",
      email: "customer@demo.com",
      role: "customer",
      phone: "+250 788 123 456",
    },
  },
  "staff@demo.com": {
    password: "staff123",
    user: {
      id: "user-002",
      name: "Sarah Staff",
      email: "staff@demo.com",
      role: "staff",
      department: "Field Operations",
      phone: "+250 788 234 567",
    },
  },
  "supervisor@demo.com": {
    password: "supervisor123",
    user: {
      id: "user-003",
      name: "Michael Supervisor",
      email: "supervisor@demo.com",
      role: "supervisor",
      department: "Operations",
      phone: "+250 788 345 678",
    },
  },
  "manager@demo.com": {
    password: "manager123",
    user: {
      id: "user-004",
      name: "Emily Manager",
      email: "manager@demo.com",
      role: "manager",
      department: "Management",
      phone: "+250 788 456 789",
    },
  },
  "admin@demo.com": {
    password: "admin123",
    user: {
      id: "user-005",
      name: "David Administrator",
      email: "admin@demo.com",
      role: "administrator",
      department: "IT & Administration",
      phone: "+250 788 567 890",
    },
  },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem("auth_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = (email: string, password: string): boolean => {
    const userRecord = demoUsers[email.toLowerCase()];
    
    if (userRecord && userRecord.password === password) {
      setUser(userRecord.user);
      localStorage.setItem("auth_user", JSON.stringify(userRecord.user));
      return true;
    }
    
    return false;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("auth_user");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
