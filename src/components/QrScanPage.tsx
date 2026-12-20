import { useState } from "react";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { qrScan } from "../api/qrAuthApi";

export default function QrScanPage() {
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const [msg, setMsg] = useState("");

  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <div style={{ textAlign: "center", padding: 24 }}>
        <h3>Google account se verify karo</h3>
        <GoogleLogin
          onSuccess={async (cred) => {
            try {
              await qrScan(token, cred.credential!);
              setMsg("✅ Verified. Ab laptop pe OTP dekho.");
            } catch (e: any) {
              setMsg("❌ " + e.message);
            }
          }}
          onError={() => setMsg("Google login fail")}
        />
        <p>{msg}</p>
      </div>
    </GoogleOAuthProvider>
  );
}