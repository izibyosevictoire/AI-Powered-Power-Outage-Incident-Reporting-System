import { useEffect } from "react";
import { useNavigate } from "react-router";

/** Opens report form on the dashboard */
export function ReportIncidentPage() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/dashboard", { replace: true, state: { openReport: true } });
  }, [navigate]);

  return null;
}
