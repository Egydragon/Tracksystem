import React, { useEffect, useMemo, useRef, useState } from "react";

const ADMIN_PASSWORD = "matrixai";
const STORAGE_KEY = "matrix-team-members-js";
const SESSION_KEY = "matrix-team-sessions-js";

const adminAccounts = [
  "camachokamel09@gmail.com",
  "mandotvmandotv38@gmail.com",
];

const defaultMembers = [
  {
    email: "yousef07854@outlook.sa",
    accountName: "Yousef Main",
    project: "Aether",
    trackType: "Aether Multi",
    requiredHours: 10,
    taskerName: "",
  },
  {
    email: "demo-oh@matrix.team",
    accountName: "Demo OH",
    project: "Aether",
    trackType: "Aether OH",
    requiredHours: null,
    taskerName: "",
  },
];

function loadMembers() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return defaultMembers;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaultMembers;
  } catch {
    return defaultMembers;
  }
}

function saveMembers(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadSessions() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

function saveSessions(data) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(data));
}

function formatDuration(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getInstruction(member) {
  if (!member) return "—";
  return member.trackType === "Aether Multi"
    ? `You must complete ${member.requiredHours || 10} hours`
    : "Work until you finish your allowed time.";
}

function getMemberLimitLabel(member) {
  if (!member) return "—";
  return member.trackType === "Aether Multi"
    ? `${member.requiredHours || 10} hours required`
    : "Allowed time mode";
}

function isAllowedMemberEmail(email, members) {
  const normalized = String(email || "").trim().toLowerCase();
  return members.some((member) => member.email.toLowerCase() === normalized);
}

function buildSessionRecord(member, taskerName, accountName, totalTrackedSeconds, isRunning) {
  return {
    email: member.email,
    taskerName: taskerName || member.taskerName || "",
    accountName: accountName || member.accountName || "",
    totalTrackedSeconds,
    isRunning,
    lastSeen: new Date().toLocaleString(),
  };
}

function cardStyle() {
  return {
    background: "rgba(12,23,38,0.82)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 24,
    boxShadow: "0 10px 35px rgba(0,0,0,0.25)",
  };
}

function inputStyle() {
  return {
    width: "100%",
    height: 46,
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "#0b1624",
    color: "white",
    padding: "0 14px",
    outline: "none",
    fontSize: 14,
    boxSizing: "border-box",
  };
}

function primaryButtonStyle(color) {
  return {
    height: 46,
    borderRadius: 14,
    border: "none",
    padding: "0 18px",
    background: color,
    color: "white",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 14,
  };
}

function ghostButtonStyle() {
  return {
    height: 46,
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.15)",
    padding: "0 18px",
    background: "rgba(255,255,255,0.05)",
    color: "white",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 14,
  };
}

function infoCard(title, value, extra) {
  return (
    <div style={{ ...cardStyle(), padding: 20 }}>
      <div style={{ fontSize: 13, color: "#cbd5e1", marginBottom: 10 }}>{title}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color: "white" }}>{value}</div>
      {extra ? <div style={{ marginTop: 8, color: "#cbd5e1", fontSize: 13 }}>{extra}</div> : null}
    </div>
  );
}

export default function App() {
  const [portalMode, setPortalMode] = useState("member");
  const [members, setMembers] = useState(defaultMembers);
  const [sessions, setSessions] = useState({});

  const [memberEmail, setMemberEmail] = useState("");
  const [memberTaskerName, setMemberTaskerName] = useState("");
  const [memberAccountName, setMemberAccountName] = useState("");
  const [loggedInMember, setLoggedInMember] = useState(null);

  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loggedInAdmin, setLoggedInAdmin] = useState(null);

  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberAccount, setNewMemberAccount] = useState("");
  const [newMemberTaskerName, setNewMemberTaskerName] = useState("");
  const [newMemberType, setNewMemberType] = useState("Aether Multi");
  const [newMemberRequiredHours, setNewMemberRequiredHours] = useState("10");
  const [adminSearch, setAdminSearch] = useState("");

  const [timerRunning, setTimerRunning] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const timerRef = useRef(null);
  const [warning, setWarning] = useState("");
  const [statusMessage, setStatusMessage] = useState("Ready.");

  const [showStopModal, setShowStopModal] = useState(false);
  const [showConfirmExit, setShowConfirmExit] = useState(false);

  useEffect(() => {
    setMembers(loadMembers());
    setSessions(loadSessions());
  }, []);

  useEffect(() => {
    saveMembers(members);
  }, [members]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    if (!timerRunning || !loggedInMember) return;
    timerRef.current = setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerRunning, loggedInMember]);

  useEffect(() => {
    if (!loggedInMember) return;
    const session = sessions[loggedInMember.email];
    if (!session) {
      setTimerRunning(false);
      setSessionSeconds(0);
      return;
    }
    setTimerRunning(Boolean(session.isRunning));
    setSessionSeconds(session.totalTrackedSeconds || 0);
  }, [loggedInMember, sessions]);

  const currentMemberData = useMemo(() => {
    if (!loggedInMember) return null;
    return members.find((member) => member.email === loggedInMember.email) || null;
  }, [loggedInMember, members]);

  const trackedHours = sessionSeconds / 3600;
  const memberProgress = currentMemberData && currentMemberData.requiredHours
    ? Math.min((trackedHours / currentMemberData.requiredHours) * 100, 100)
    : Math.min((trackedHours / 8) * 100, 100);

  const filteredMembers = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter((member) => {
      const session = sessions[member.email];
      return (
        member.email.toLowerCase().includes(q) ||
        member.accountName.toLowerCase().includes(q) ||
        (session?.taskerName || member.taskerName || "").toLowerCase().includes(q)
      );
    });
  }, [members, sessions, adminSearch]);

  const dashboardStats = useMemo(() => {
    const total = members.length;
    const working = members.filter((member) => sessions[member.email]?.isRunning).length;
    const offline = total - working;
    const tracked = members.reduce((sum, member) => sum + (sessions[member.email]?.totalTrackedSeconds || 0), 0);
    return { total, working, offline, tracked };
  }, [members, sessions]);

  const handleMemberLogin = () => {
    const normalizedEmail = memberEmail.trim().toLowerCase();
    if (!isAllowedMemberEmail(normalizedEmail, members)) {
      setWarning("This email is not registered in the system.");
      return;
    }

    const found = members.find((member) => member.email.toLowerCase() === normalizedEmail);
    if (!found) {
      setWarning("This email is not registered in the system.");
      return;
    }

    const updatedMember = {
      ...found,
      taskerName: memberTaskerName.trim(),
      accountName: memberAccountName.trim() || found.accountName,
    };

    setMembers((prev) =>
      prev.map((item) =>
        item.email === found.email
          ? {
              ...item,
              taskerName: memberTaskerName.trim() || item.taskerName,
              accountName: memberAccountName.trim() || item.accountName,
            }
          : item
      )
    );

    const existingSession = sessions[found.email];
    const initialSeconds = existingSession?.totalTrackedSeconds || 0;

    setSessionSeconds(initialSeconds);
    setTimerRunning(false);
    setLoggedInMember(updatedMember);
    setSessions((prev) => ({
      ...prev,
      [found.email]: buildSessionRecord(
        updatedMember,
        memberTaskerName.trim(),
        memberAccountName.trim() || found.accountName,
        initialSeconds,
        false
      ),
    }));
    setWarning("");
    setStatusMessage("Login successful. Your dashboard is ready.");
  };

  const handleAdminLogin = () => {
    const normalized = adminEmail.trim().toLowerCase();
    if (!adminAccounts.includes(normalized) || adminPassword !== ADMIN_PASSWORD) {
      setWarning("Invalid admin email or password.");
      return;
    }
    setLoggedInAdmin({ email: normalized });
    setWarning("");
    setStatusMessage("Admin access granted.");
  };

  const handleStart = () => {
    if (!loggedInMember) return;
    setTimerRunning(true);
    setSessions((prev) => ({
      ...prev,
      [loggedInMember.email]: buildSessionRecord(
        loggedInMember,
        memberTaskerName,
        memberAccountName,
        sessionSeconds,
        true
      ),
    }));
    setWarning("");
    setStatusMessage("Tracking is now active.");
  };

  const handleStop = () => {
    setShowStopModal(true);
  };

  const handleContinue = () => {
    setShowStopModal(false);
    setTimerRunning(true);
    setStatusMessage("Continue working...");
  };

  const handleExit = () => {
    setShowStopModal(false);
    setShowConfirmExit(true);
  };

  const stopAndSave = () => {
    if (!loggedInMember) return;
    setTimerRunning(false);
    setSessions((prev) => ({
      ...prev,
      [loggedInMember.email]: buildSessionRecord(
        loggedInMember,
        memberTaskerName,
        memberAccountName,
        sessionSeconds,
        false
      ),
    }));
  };

  const handleFinalYes = () => {
    setShowConfirmExit(false);
    stopAndSave();
    setStatusMessage("Tracking stopped.");
  };

  const handleFinalNo = () => {
    setShowConfirmExit(false);
    stopAndSave();
    setWarning("A deduction may be applied if you do not complete your work.");
  };

  const handleMemberLogout = () => {
    stopAndSave();
    setLoggedInMember(null);
    setMemberEmail("");
    setMemberTaskerName("");
    setMemberAccountName("");
    setShowStopModal(false);
    setShowConfirmExit(false);
    setWarning("");
    setStatusMessage("You have been logged out.");
  };

  const handleAdminLogout = () => {
    setLoggedInAdmin(null);
    setAdminEmail("");
    setAdminPassword("");
    setWarning("");
    setStatusMessage("Admin logged out.");
  };

  const handleAddMember = () => {
    const normalizedEmail = newMemberEmail.trim().toLowerCase();
    const normalizedAccount = newMemberAccount.trim();
    const normalizedTasker = newMemberTaskerName.trim();

    if (!normalizedEmail || !normalizedAccount) {
      setWarning("Please enter both email and account name.");
      return;
    }
    if (adminAccounts.includes(normalizedEmail)) {
      setWarning("This email cannot be added as a member.");
      return;
    }
    if (members.some((member) => member.email.toLowerCase() === normalizedEmail)) {
      setWarning("This member email already exists.");
      return;
    }

    const parsedHours = Number(newMemberRequiredHours || 10);
    const requiredHours = newMemberType === "Aether Multi"
      ? (Number.isFinite(parsedHours) ? parsedHours : 10)
      : null;

    const newMember = {
      email: normalizedEmail,
      accountName: normalizedAccount,
      project: "Aether",
      trackType: newMemberType,
      requiredHours,
      taskerName: normalizedTasker,
    };

    setMembers((prev) => [...prev, newMember]);
    setNewMemberEmail("");
    setNewMemberAccount("");
    setNewMemberTaskerName("");
    setNewMemberType("Aether Multi");
    setNewMemberRequiredHours("10");
    setWarning("");
    setStatusMessage("New member added successfully.");
  };

  const appStyle = {
    minHeight: "100vh",
    background: "linear-gradient(180deg,#06101d,#0d1a2b)",
    color: "white",
    padding: 24,
    boxSizing: "border-box",
    fontFamily: "Arial, sans-serif",
  };

  if (!loggedInMember && !loggedInAdmin) {
    return (
      <div style={appStyle}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gap: 24, gridTemplateColumns: "1.1fr 0.9fr" }}>
          <div style={{ ...cardStyle(), padding: 32 }}>
            <div style={{ marginBottom: 24 }}>
              <div style={{ color: "#34d399", fontSize: 12, marginBottom: 10 }}>Matrix Team Portal</div>
              <h1 style={{ fontSize: 46, margin: 0, marginBottom: 12 }}>Welcome To Track System</h1>
              <p style={{ color: "#cbd5e1", margin: 0 }}>
                Secure member and admin portal with isolated access and live activity tracking.
              </p>
            </div>

            <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
              <button onClick={() => setPortalMode("member")} style={portalMode === "member" ? primaryButtonStyle("#10b981") : ghostButtonStyle()}>
                Member Login
              </button>
              <button onClick={() => setPortalMode("admin")} style={portalMode === "admin" ? primaryButtonStyle("#06b6d4") : ghostButtonStyle()}>
                Admin Login
              </button>
            </div>

            {portalMode === "member" ? (
              <div style={{ display: "grid", gap: 14 }}>
                <input style={inputStyle()} value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="Your Email" />
                <input style={inputStyle()} value={memberTaskerName} onChange={(e) => setMemberTaskerName(e.target.value)} placeholder="Tasker Name" />
                <input style={inputStyle()} value={memberAccountName} onChange={(e) => setMemberAccountName(e.target.value)} placeholder="Account Name" />
                <button style={primaryButtonStyle("#10b981")} onClick={handleMemberLogin}>Enter Member Dashboard</button>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                <input style={inputStyle()} value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="Admin Email" />
                <input style={inputStyle()} type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="Password" />
                <button style={primaryButtonStyle("#06b6d4")} onClick={handleAdminLogin}>Enter Admin Dashboard</button>
              </div>
            )}

            {warning ? (
              <div style={{ marginTop: 16, padding: 14, borderRadius: 14, border: "1px solid rgba(245,158,11,0.3)", background: "rgba(245,158,11,0.12)", color: "#fde68a" }}>
                {warning}
              </div>
            ) : null}
          </div>

          <div style={{ ...cardStyle(), padding: 32, display: "grid", gap: 16 }}>
            <div>
              <h2 style={{ marginTop: 0 }}>Team Tracking Portal</h2>
              <p style={{ color: "#cbd5e1" }}>
                Members only see their own tracking page. Admins get a separate dashboard for monitoring and adding registered members.
              </p>
            </div>
            <div style={{ ...cardStyle(), padding: 18 }}>
              <div style={{ color: "#cbd5e1", fontSize: 13 }}>Project Scope</div>
              <div style={{ fontSize: 22, fontWeight: 700, marginTop: 8 }}>Aether</div>
            </div>
            <div style={{ ...cardStyle(), padding: 18 }}>
              <div style={{ color: "#cbd5e1", fontSize: 13 }}>Member Access</div>
              <div style={{ marginTop: 8, color: "#e2e8f0" }}>Only registered member emails can log in.</div>
            </div>
            <div style={{ ...cardStyle(), padding: 18 }}>
              <div style={{ color: "#cbd5e1", fontSize: 13 }}>Privacy</div>
              <div style={{ marginTop: 8, color: "#e2e8f0" }}>Admin emails and admin capabilities are not shown inside the member dashboard.</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loggedInMember) {
    return (
      <div style={appStyle}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ ...cardStyle(), padding: 24, marginBottom: 24, display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
            <div>
              <div style={{ color: "#34d399", fontSize: 12, marginBottom: 10 }}>Member Dashboard</div>
              <h1 style={{ margin: 0, fontSize: 46 }}>Welcome, {memberTaskerName || currentMemberData?.taskerName || "Member"}</h1>
              <div style={{ color: "#cbd5e1", marginTop: 8 }}>Only your own tracking information is visible here.</div>
            </div>
            <button style={ghostButtonStyle()} onClick={handleMemberLogout}>Log Out</button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 14, marginBottom: 24 }}>
            {infoCard("Your Email", loggedInMember.email)}
            {infoCard("Tasker Name", memberTaskerName || currentMemberData?.taskerName || "—")}
            {infoCard("Account Name", memberAccountName || currentMemberData?.accountName || "—")}
            <div style={{ ...cardStyle(), padding: 20 }}>
              <div style={{ fontSize: 13, color: "#cbd5e1", marginBottom: 10 }}>Project Type</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "white" }}>{currentMemberData?.project || "Aether"}</div>
              <div style={{ display: "inline-block", marginTop: 10, fontSize: 12, padding: "4px 10px", borderRadius: 999, background: "rgba(6,182,212,0.15)", color: "#67e8f9", border: "1px solid rgba(6,182,212,0.3)" }}>
                {currentMemberData?.trackType}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
            <div style={{ ...cardStyle(), padding: 20 }}>
              <h2 style={{ marginTop: 0 }}>Tracking Overview</h2>
              <div style={{ ...cardStyle(), padding: 18, marginBottom: 18 }}>
                <div style={{ color: "#cbd5e1", fontSize: 13 }}>Instruction</div>
                <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>{getInstruction(currentMemberData)}</div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#e2e8f0", marginBottom: 8 }}>
                  <span>Progress</span>
                  <span>{memberProgress.toFixed(0)}%</span>
                </div>
                <div style={{ width: "100%", height: 10, background: "rgba(255,255,255,0.12)", borderRadius: 999 }}>
                  <div style={{ width: `${memberProgress}%`, height: "100%", background: "#10b981", borderRadius: 999 }} />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                {infoCard("Tracked Time", formatDuration(sessionSeconds))}
                {infoCard("Current Status", timerRunning ? "Working" : "Stopped")}
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <button style={primaryButtonStyle("#10b981")} onClick={handleStart}>Start Track Time</button>
                <button style={ghostButtonStyle()} onClick={handleStop}>Stop</button>
              </div>
            </div>

            <div style={{ ...cardStyle(), padding: 20 }}>
              <h2 style={{ marginTop: 0 }}>Live Status</h2>
              <div style={{ ...cardStyle(), padding: 18, marginBottom: 14 }}>
                <div style={{ color: "#cbd5e1", fontSize: 13 }}>System Message</div>
                <div style={{ marginTop: 8, fontWeight: 700 }}>{statusMessage}</div>
              </div>
              {warning ? (
                <div style={{ borderRadius: 18, border: "1px solid rgba(245,158,11,0.3)", background: "rgba(245,158,11,0.12)", padding: 18, color: "#fde68a", marginBottom: 14 }}>
                  {warning}
                </div>
              ) : null}
              <div style={{ ...cardStyle(), padding: 18 }}>
                <div style={{ color: "#cbd5e1", fontSize: 13 }}>Required Target</div>
                <div style={{ marginTop: 8, fontWeight: 700 }}>{getMemberLimitLabel(currentMemberData)}</div>
              </div>
            </div>
          </div>
        </div>

        {showStopModal ? (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}>
            <div style={{ width: "100%", maxWidth: 380, ...cardStyle(), padding: 24 }}>
              <h2 style={{ marginTop: 0 }}>Stop Tracking</h2>
              <p style={{ color: "#cbd5e1", marginBottom: 18 }}>You have worked {formatDuration(sessionSeconds)} so far.</p>
              <div style={{ display: "flex", gap: 10 }}>
                <button style={{ ...primaryButtonStyle("#10b981"), flex: 1 }} onClick={handleContinue}>Continue</button>
                <button style={{ ...primaryButtonStyle("#ef4444"), flex: 1 }} onClick={handleExit}>Exit</button>
              </div>
            </div>
          </div>
        ) : null}

        {showConfirmExit ? (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}>
            <div style={{ width: "100%", maxWidth: 380, ...cardStyle(), padding: 24 }}>
              <h2 style={{ marginTop: 0 }}>Confirm Exit</h2>
              <p style={{ color: "#cbd5e1", marginBottom: 18 }}>Are your tasks finished?</p>
              <div style={{ display: "flex", gap: 10 }}>
                <button style={{ ...primaryButtonStyle("#10b981"), flex: 1 }} onClick={handleFinalYes}>Yes</button>
                <button style={{ ...primaryButtonStyle("#eab308"), flex: 1, color: "black" }} onClick={handleFinalNo}>No</button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div style={appStyle}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ ...cardStyle(), padding: 24, marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <div>
            <div style={{ color: "#67e8f9", fontSize: 12, marginBottom: 10 }}>Admin Dashboard</div>
            <h1 style={{ margin: 0, fontSize: 40 }}>Live Team Monitoring</h1>
            <div style={{ color: "#cbd5e1", marginTop: 8 }}>Watch member activity and manage the registered member list.</div>
          </div>
          <button style={ghostButtonStyle()} onClick={handleAdminLogout}>Log Out</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 14, marginBottom: 24 }}>
          {infoCard("Total Members", dashboardStats.total, "All registered members")}
          {infoCard("Working Now", dashboardStats.working, "Currently active now")}
          {infoCard("Offline", dashboardStats.offline, "Currently not active")}
          {infoCard("Total Tracked Time", formatDuration(dashboardStats.tracked), "Combined tracked time")}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 16 }}>
          <div style={{ ...cardStyle(), padding: 20 }}>
            <h2 style={{ marginTop: 0 }}>Member Activity Table</h2>
            <input style={{ ...inputStyle(), marginBottom: 14 }} value={adminSearch} onChange={(e) => setAdminSearch(e.target.value)} placeholder="Search by email, account, or tasker name..." />
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {['Email','Tasker','Account','Type','Status','Tracked Time','Limit','Last Seen'].map((h) => (
                      <th key={h} style={{ textAlign: 'left', padding: '12px 10px', borderBottom: '1px solid rgba(255,255,255,0.12)', color: '#cbd5e1', fontSize: 13 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((member) => {
                    const session = sessions[member.email];
                    const status = session?.isRunning ? 'Working' : 'Offline';
                    return (
                      <tr key={member.email}>
                        <td style={{ padding: '12px 10px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>{member.email}</td>
                        <td style={{ padding: '12px 10px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>{session?.taskerName || member.taskerName || '—'}</td>
                        <td style={{ padding: '12px 10px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>{session?.accountName || member.accountName || '—'}</td>
                        <td style={{ padding: '12px 10px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>{member.trackType}</td>
                        <td style={{ padding: '12px 10px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>{status}</td>
                        <td style={{ padding: '12px 10px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>{formatDuration(session?.totalTrackedSeconds || 0)}</td>
                        <td style={{ padding: '12px 10px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>{getMemberLimitLabel(member)}</td>
                        <td style={{ padding: '12px 10px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>{session?.lastSeen || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ ...cardStyle(), padding: 20 }}>
            <h2 style={{ marginTop: 0 }}>Add Member</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              <input style={inputStyle()} value={newMemberEmail} onChange={(e) => setNewMemberEmail(e.target.value)} placeholder="Member Email" />
              <input style={inputStyle()} value={newMemberAccount} onChange={(e) => setNewMemberAccount(e.target.value)} placeholder="Account Name" />
              <input style={inputStyle()} value={newMemberTaskerName} onChange={(e) => setNewMemberTaskerName(e.target.value)} placeholder="Default Tasker Name" />
              <select style={inputStyle()} value={newMemberType} onChange={(e) => setNewMemberType(e.target.value)}>
                <option>Aether Multi</option>
                <option>Aether OH</option>
              </select>
              {newMemberType === 'Aether Multi' ? (
                <input style={inputStyle()} value={newMemberRequiredHours} onChange={(e) => setNewMemberRequiredHours(e.target.value)} placeholder="Required Hours" />
              ) : null}
              <button style={primaryButtonStyle('#10b981')} onClick={handleAddMember}>Save Member</button>
            </div>
            <div style={{ marginTop: 14, padding: 14, borderRadius: 14, background: 'rgba(255,255,255,0.04)', color: '#cbd5e1', fontSize: 13 }}>
              Only registered member emails can log in. Admin emails cannot be added as members.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
