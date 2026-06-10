import { useEffect } from "react";
import { useNavigate } from "react-router";

/** Legacy route  -  opens forgot-password modal on the login page */
export function ForgotPasswordPage() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/login", { replace: true, state: { openForgot: true } });
  }, [navigate]);

  return null;
}
