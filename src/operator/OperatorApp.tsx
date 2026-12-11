import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { OperatorSessionProvider, RequireOperator } from "./session";
import { ToastProvider } from "./ui";
import SignIn from "./SignIn";
import Editor from "./Editor";
import Security from "./Security";
import Submissions from "./Submissions";

/** Everything under /operator. Loaded on demand, so public visitors never download it. */
export default function OperatorApp() {
  useEffect(() => {
    document.title = "Operator · E-Cell RVCE";
    const meta = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, nofollow" });
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
  return (
    <ToastProvider>
      <OperatorSessionProvider>
        <Routes>
          <Route path="sign-in" element={<SignIn />} />
          <Route path="" element={<RequireOperator><Editor /></RequireOperator>} />
          <Route path="security" element={<RequireOperator conveners><Security /></RequireOperator>} />
          <Route path="submissions" element={<RequireOperator conveners><Submissions /></RequireOperator>} />
          <Route path="*" element={<RequireOperator><Editor /></RequireOperator>} />
        </Routes>
      </OperatorSessionProvider>
    </ToastProvider>
  );
}
