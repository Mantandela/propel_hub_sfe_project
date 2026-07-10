import React, { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import LandlordOverview from "../components/LandlordOverview";
import ManageProperties from "../components/ManageProperties";
import UploadProperty from "../components/UploadProperty";
import LandlordChats from "../components/LandlordChats";

export default function LandlordDashboard() {
  const [activeTab, setActiveTab] = useState("manage"); // Options: 'manage', 'upload', 'chats'
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Grab the currently logged-in user session from Supabase
    const getUserSession = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (user) {
        // Assuming your 'users' or 'profiles' table stores metadata like names
        const { data: profile } = await supabase
          .from("users")
          .select("*")
          .eq("id", user.id)
          .single();
          
        setCurrentUser(profile || { id: user.id, email: user.email, name: "Jane Kamau" });
      }
      setLoading(false);
    };

    getUserSession();
  }, []);

  if (loading) {
    return <div style={{ padding: "40px", fontFamily: "sans-serif", color: "#64748b" }}>Loading workspace profiles...</div>;
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#f8fafc", fontFamily: "sans-serif" }}>
      
      {/* 1. Left Sidebar Navigation */}
      <div style={{ width: "240px", backgroundColor: "#0f172a", color: "#f8fafc", padding: "24px 16px", display: "flex", flexDirection: "column", gap: "24px" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: "700", color: "#fff" }}>Propel Hub</h2>
          <span style={{ fontSize: "0.75rem", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "1px" }}>Apartment Finder</span>
        </div>

        {/* Persona Control Switcher Mock */}
        <div style={{ backgroundColor: "#1e293b", padding: "8px", borderRadius: "8px", fontSize: "0.8rem" }}>
          <div style={{ color: "#94a3b8", marginBottom: "6px", fontSize: "0.7rem" }}>ACTIVE PERSONA</div>
          <div style={{ display: "flex", gap: "4px" }}>
            <span style={{ padding: "4px 8px", color: "#94a3b8" }}>Tenant</span>
            <span style={{ padding: "4px 8px", backgroundColor: "#10b981", color: "#fff", borderRadius: "4px", fontWeight: "600" }}>Owner</span>
          </div>
        </div>

        {/* Sidebar Navigation Items */}
        <nav style={{ display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
          <button 
            onClick={() => setActiveTab("manage")}
            style={{ width: "100%", textAlign: "left", padding: "12px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "0.9rem", backgroundColor: activeTab === "manage" ? "#10b981" : "transparent", color: activeTab === "manage" ? "#fff" : "#94a3b8" }}
          >
            📁 Manage Houses
          </button>
          <button 
            onClick={() => setActiveTab("upload")}
            style={{ width: "100%", textAlign: "left", padding: "12px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "0.9rem", backgroundColor: activeTab === "upload" ? "#10b981" : "transparent", color: activeTab === "upload" ? "#fff" : "#94a3b8" }}
          >
            ➕ Upload Property
          </button>
          <button 
            onClick={() => setActiveTab("chats")}
            style={{ width: "100%", textAlign: "left", padding: "12px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "0.9rem", backgroundColor: activeTab === "chats" ? "#10b981" : "transparent", color: activeTab === "chats" ? "#fff" : "#94a3b8", display: "flex", justifyContent: "space-between" }}
          >
            💬 Tenant Chats
            <span style={{ backgroundColor: "#ef4444", color: "#fff", fontSize: "0.75rem", padding: "2px 6px", borderRadius: "10px" }}>4</span>
          </button>
        </nav>

        {/* Bottom Profile Footer Container */}
        <div style={{ borderTop: "1px solid #334155", paddingTop: "16px", display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: "36px", height: "36px", borderRadius: "50%", backgroundColor: "#10b981", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold" }}>JK</div>
          <div>
            <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>{currentUser?.name || "Jane Kamau"}</div>
            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Owner Account</div>
          </div>
        </div>
      </div>

      {/* 2. Main Body Working Board Content */}
      <div style={{ flex: 1, padding: "32px", overflowY: "auto" }}>
        
        {/* Workspace Title Greetings */}
        <div style={{ marginBottom: "24px" }}>
          <h1 style={{ margin: 0, fontSize: "1.75rem", color: "#0f172a", fontWeight: "700" }}>🧑‍💼 Landlord Workspace</h1>
          <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "0.9rem" }}>Welcome back, Landlord. Review tenant inquiries, update unit availability, or list new rentals.</p>
        </div>

        {/* Top Analytics Component Shared Row */}
        <LandlordOverview currentUserId={currentUser?.id} />

        {/* Tab Context Segment Navigation Tabs */}
        <div style={{ display: "flex", gap: "24px", borderBottom: "1px solid #e2e8f0", marginBottom: "24px", marginTop: "32px" }}>
          <button onClick={() => setActiveTab("manage")} style={{ paddingBottom: "12px", border: "none", background: "none", cursor: "pointer", fontSize: "0.95rem", fontWeight: "600", color: activeTab === "manage" ? "#2563eb" : "#64748b", borderBottom: activeTab === "manage" ? "2px solid #2563eb" : "none" }}>📋 Manage Properties</button>
          <button onClick={() => setActiveTab("upload")} style={{ paddingBottom: "12px", border: "none", background: "none", cursor: "pointer", fontSize: "0.95rem", fontWeight: "600", color: activeTab === "upload" ? "#2563eb" : "#64748b", borderBottom: activeTab === "upload" ? "2px solid #2563eb" : "none" }}>📤 Upload New Property</button>
          <button onClick={() => setActiveTab("chats")} style={{ paddingBottom: "12px", border: "none", background: "none", cursor: "pointer", fontSize: "0.95rem", fontWeight: "600", color: activeTab === "chats" ? "#2563eb" : "#64748b", borderBottom: activeTab === "chats" ? "2px solid #2563eb" : "none" }}>💬 Messages with Tenants</button>
        </div>

        {/* Dynamic Inner Tab View Renders */}
        <div>
          {activeTab === "manage" && <ManageProperties currentUserId={currentUser?.id} />}
          {activeTab === "upload" && <UploadProperty currentUserId={currentUser?.id} onUploadSuccess={() => setActiveTab("manage")} />}
          {activeTab === "chats" && <LandlordChats currentUserId={currentUser?.id} />}
        </div>

      </div>
    </div>
  );
}