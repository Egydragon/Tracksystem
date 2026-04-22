import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import {
  Mail,
  User,
  ShieldCheck,
  Clock3,
  BriefcaseBusiness,
  LogIn,
  LogOut,
  PlayCircle,
  PauseCircle,
  AlertTriangle,
  Users,
  UserPlus,
  Eye,
  Search,
  Activity,
  Lock,
} from "lucide-react";

type TrackType = "Aether Multi" | "Aether OH";

type Member = {
  email: string;
  accountName: string;
  project: "Aether";
  trackType: TrackType;
  requiredHours: number | null;
  taskerName: string;
};

type SessionData = {
  email: string;
  taskerName: string;
  accountName: string;
  totalTrackedSeconds: number;
  isRunning: boolean;
  lastSeen: string;
};

type SessionMap = Record<string, SessionData>;

type AdminUser = {
  email: string;
};

const ADMIN_PASSWORD = "matrixai";
const STORAGE_KEY = "matrix-team-members-v8";
const SESSION_KEY = "matrix-team-sessions-v8";

const adminAccounts: string[] = [
  "camachokamel09@gmail.com",
  "mandotvmandotv38@gmail.com",
];

const defaultMembers: Member[] = [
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

function loadMembers(): Member[] {
  if (typeof window === "undefined") return defaultMembers;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return defaultMembers;

  try {
    const parsed = JSON.parse(raw) as Member[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaultMembers;
  } catch {
    return defaultMembers;
  }
}

function saveMembers(data: Member[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadSessions(): SessionMap {
  if (typeof window === "undefined") return {};
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return {};

  try {
    return (JSON.parse(raw) as SessionMap) || {};
  } catch {
    return {};
  }
}

function saveSessions(data: SessionMap): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(data));
}

function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

function getInstruction(member: Member): string {
  return member.trackType === "Aether Multi"
    ? `You must complete ${member.requiredHours ?? 10} hours`
    : "Work until you finish your allowed time.";
}

function getMemberLimitLabel(member: Member | null): string {
  if (!member) return "—";
  if (member.trackType === "Aether Multi") return `${member.requiredHours ?? 10} hours required`;
  return "Allowed time mode";
}

function getStatusFromSession(session?: SessionData): "Working" | "Offline" {
  return session?.isRunning ? "Working" : "Offline";
}

function isAllowedMemberEmail(email: string, members: Member[]): boolean {
  const normalized = email.trim().toLowerCase();
  return members.some((member) => member.email.toLowerCase() === normalized);
}

function buildSessionRecord(
  member: Member,
  taskerName: string,
  accountName: string,
  totalTrackedSeconds: number,
  isRunning: boolean
): SessionData {
  return {
    email: member.email,
    taskerName: taskerName || member.taskerName || "",
    accountName: accountName || member.accountName || "",
    totalTrackedSeconds,
    isRunning,
    lastSeen: new Date().toLocaleString(),
  };
}

function runUtilityTests(): void {
  console.assert(formatDuration(0) === "00:00:00", "formatDuration zero failed");
  console.assert(formatDuration(3661) === "01:01:01", "formatDuration 3661 failed");
  console.assert(
    getMemberLimitLabel(defaultMembers[0]) === "10 hours required",
    "limit label multi failed"
  );
  console.assert(
    getMemberLimitLabel(defaultMembers[1]) === "Allowed time mode",
    "limit label oh failed"
  );
  console.assert(getStatusFromSession(undefined) === "Offline", "status undefined failed");
  console.assert(
    isAllowedMemberEmail("yousef07854@outlook.sa", defaultMembers) === true,
    "allowed email failed"
  );
  console.assert(
    isAllowedMemberEmail("notfound@example.com", defaultMembers) === false,
    "blocked email failed"
  );
  console.assert(
    getInstruction(defaultMembers[0]) === "You must complete 10 hours",
    "instruction multi failed"
  );
  console.assert(
    getInstruction(defaultMembers[1]) === "Work until you finish your allowed time.",
    "instruction oh failed"
  );
  console.assert(
    buildSessionRecord(defaultMembers[0], "Tasker", "Acc", 13, false).totalTrackedSeconds === 13,
    "session builder failed"
  );
  console.assert(getStatusFromSession({
    email: "a",
    taskerName: "b",
    accountName: "c",
    totalTrackedSeconds: 1,
    isRunning: true,
    lastSeen: "now",
  }) === "Working", "working status failed");
}

if (typeof window !== "undefined") {
  runUtilityTests();
}

export default function MatrixTeamOperationsDashboard(): React.JSX.Element {
  const [portalMode, setPortalMode] = useState<"member" | "admin">("member");
  const [members, setMembers] = useState<Member[]>(defaultMembers);
  const [sessions, setSessions] = useState<SessionMap>({});

  const [memberEmail, setMemberEmail] = useState("");
  const [memberTaskerName, setMemberTaskerName] = useState("");
  const [memberAccountName, setMemberAccountName] = useState("");
  const [loggedInMember, setLoggedInMember] = useState<Member | null>(null);

  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loggedInAdmin, setLoggedInAdmin] = useState<AdminUser | null>(null);

  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberAccount, setNewMemberAccount] = useState("");
  const [newMemberTaskerName, setNewMemberTaskerName] = useState("");
  const [newMemberType, setNewMemberType] = useState<TrackType>("Aether Multi");
  const [newMemberRequiredHours, setNewMemberRequiredHours] = useState("10");
  const [adminSearch, setAdminSearch] = useState("");

  const [timerRunning, setTimerRunning] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const timerRef = useRef<number | null>(null);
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

    timerRef.current = window.setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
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
  }, [loggedInMember]);

  const currentMemberData = useMemo(() => {
    if (!loggedInMember) return null;
    return members.find((member) => member.email === loggedInMember.email) ?? null;
  }, [loggedInMember, members]);

  const trackedHours = sessionSeconds / 3600;
  const memberProgress = currentMemberData?.requiredHours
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
    const tracked = members.reduce(
      (sum, member) => sum + (sessions[member.email]?.totalTrackedSeconds || 0),
      0
    );
    return { total, working, offline, tracked };
  }, [members, sessions]);

  const handleMemberLogin = (): void => {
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

    const updatedMember: Member = {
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

  const handleAdminLogin = (): void => {
    const normalized = adminEmail.trim().toLowerCase();
    const validEmail = adminAccounts.includes(normalized);
    const validPassword = adminPassword === ADMIN_PASSWORD;

    if (!validEmail || !validPassword) {
      setWarning("Invalid admin email or password.");
      return;
    }

    setLoggedInAdmin({ email: normalized });
    setWarning("");
    setStatusMessage("Admin access granted.");
  };

  const handleStart = (): void => {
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

  const handleStop = (): void => {
    setShowStopModal(true);
  };

  const handleContinue = (): void => {
    setShowStopModal(false);
    setTimerRunning(true);
    setStatusMessage("Continue working...");
  };

  const handleExit = (): void => {
    setShowStopModal(false);
    setShowConfirmExit(true);
  };

  const handleFinalYes = (): void => {
    setShowConfirmExit(false);
    setTimerRunning(false);

    if (loggedInMember) {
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
    }

    setStatusMessage("Tracking stopped.");
  };

  const handleFinalNo = (): void => {
    setShowConfirmExit(false);
    setWarning("A deduction may be applied if you do not complete your work.");
    setTimerRunning(false);

    if (loggedInMember) {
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
    }
  };

  const handleMemberLogout = (): void => {
    if (loggedInMember) {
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
    }

    setTimerRunning(false);
    setLoggedInMember(null);
    setMemberEmail("");
    setMemberTaskerName("");
    setMemberAccountName("");
    setShowStopModal(false);
    setShowConfirmExit(false);
    setWarning("");
    setStatusMessage("You have been logged out.");
  };

  const handleAdminLogout = (): void => {
    setLoggedInAdmin(null);
    setAdminEmail("");
    setAdminPassword("");
    setWarning("");
    setStatusMessage("Admin logged out.");
  };

  const handleAddMember = (): void => {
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
    const requiredHours =
      newMemberType === "Aether Multi" ? (Number.isFinite(parsedHours) ? parsedHours : 10) : null;

    const newMember: Member = {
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

  const loginView = (
    <div className="min-h-screen bg-[#06101d] text-slate-100">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,197,94,0.14),transparent_24%),radial-gradient(circle_at_bottom_left,rgba(96,165,250,0.18),transparent_26%),linear-gradient(to_bottom,#06101d,#0d1a2b)]" />
      <div className="relative mx-auto flex min-h-screen max-w-7xl items-center justify-center p-6 md:p-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid w-full gap-6 lg:grid-cols-[1.1fr_0.9fr]"
        >
          <Card className="rounded-[30px] border border-white/15 bg-[rgba(12,23,38,0.82)] shadow-2xl backdrop-blur-2xl">
            <CardContent className="p-8 md:p-10">
              <div className="mb-8">
                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> Matrix Team Portal
                </p>
                <h1 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
                  Welcome To Track System
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-200 md:text-base">
                  Secure member and admin portal with isolated access, live activity tracking, and a clean Aether workflow interface.
                </p>
              </div>

              <Tabs
                value={portalMode}
                onValueChange={(value) => setPortalMode(value as "member" | "admin")}
                className="space-y-5"
              >
                <TabsList className="grid w-full grid-cols-2 rounded-2xl bg-[#0b1624] p-1">
                  <TabsTrigger value="member" className="rounded-xl">
                    Member Login
                  </TabsTrigger>
                  <TabsTrigger value="admin" className="rounded-xl">
                    Admin Login
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="member">
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-200">Your Email:</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          value={memberEmail}
                          onChange={(e) => setMemberEmail(e.target.value)}
                          placeholder="Enter your registered email"
                          className="h-12 rounded-2xl border-white/15 bg-[#0b1624] pl-10 text-white placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-200">Tasker Name:</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          value={memberTaskerName}
                          onChange={(e) => setMemberTaskerName(e.target.value)}
                          placeholder="Enter tasker name"
                          className="h-12 rounded-2xl border-white/15 bg-[#0b1624] pl-10 text-white placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-200">Account Name:</label>
                      <div className="relative">
                        <ShieldCheck className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          value={memberAccountName}
                          onChange={(e) => setMemberAccountName(e.target.value)}
                          placeholder="Enter account name"
                          className="h-12 rounded-2xl border-white/15 bg-[#0b1624] pl-10 text-white placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                    <Button
                      onClick={handleMemberLogin}
                      className="h-12 w-full rounded-2xl bg-emerald-500 text-white hover:bg-emerald-600"
                    >
                      <LogIn className="mr-2 h-4 w-4" /> Enter Member Dashboard
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="admin">
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-200">Admin Email:</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          value={adminEmail}
                          onChange={(e) => setAdminEmail(e.target.value)}
                          placeholder="Enter admin email"
                          className="h-12 rounded-2xl border-white/15 bg-[#0b1624] pl-10 text-white placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-200">Password:</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          type="password"
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          placeholder="Enter password"
                          className="h-12 rounded-2xl border-white/15 bg-[#0b1624] pl-10 text-white placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                    <Button
                      onClick={handleAdminLogin}
                      className="h-12 w-full rounded-2xl bg-cyan-500 text-white hover:bg-cyan-600"
                    >
                      <Eye className="mr-2 h-4 w-4" /> Enter Admin Dashboard
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>

              {warning && (
                <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/12 p-4 text-sm text-amber-100">
                  {warning}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[30px] border border-white/15 bg-[rgba(12,23,38,0.82)] shadow-2xl backdrop-blur-2xl">
            <CardContent className="flex h-full flex-col justify-between p-8 md:p-10">
              <div>
                <h2 className="text-2xl font-semibold text-white">Team Tracking Portal</h2>
                <p className="mt-3 text-slate-200">
                  Members only see their own tracking page. Admins get a separate dashboard for monitoring and adding registered members.
                </p>
              </div>
              <div className="grid gap-4">
                <div className="rounded-3xl border border-white/15 bg-[#0c1726] p-5">
                  <p className="text-sm text-slate-300">Project Scope</p>
                  <h3 className="mt-2 flex items-center gap-2 text-xl font-semibold text-white">
                    <BriefcaseBusiness className="h-5 w-5 text-emerald-300" /> Aether
                  </h3>
                </div>
                <div className="rounded-3xl border border-white/15 bg-[#0c1726] p-5">
                  <p className="text-sm text-slate-300">Member Access</p>
                  <p className="mt-2 text-sm text-slate-100">
                    A member can enter only if the email is already registered in the stored member list.
                  </p>
                </div>
                <div className="rounded-3xl border border-white/15 bg-[#0c1726] p-5">
                  <p className="text-sm text-slate-300">Privacy</p>
                  <p className="mt-2 text-sm text-slate-100">
                    Admin emails and admin capabilities are not shown inside the member dashboard.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );

  const memberView = (
    <div className="min-h-screen bg-[#06101d] text-slate-100">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,197,94,0.14),transparent_24%),radial-gradient(circle_at_bottom_left,rgba(96,165,250,0.18),transparent_26%),linear-gradient(to_bottom,#06101d,#0d1a2b)]" />
      <div className="relative mx-auto max-w-7xl p-6 md:p-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 rounded-[28px] border border-white/15 bg-[rgba(12,23,38,0.82)] p-6 shadow-2xl backdrop-blur-2xl"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <User className="h-3.5 w-3.5" /> Member Dashboard
              </p>
              <h1 className="text-3xl font-bold text-white md:text-4xl">
                Welcome, {memberTaskerName || currentMemberData?.taskerName || "Member"}
              </h1>
              <p className="mt-2 text-slate-200">Only your own tracking information is visible here.</p>
            </div>
            <Button
              onClick={handleMemberLogout}
              variant="outline"
              className="rounded-2xl border-white/15 bg-white/5 text-white hover:bg-white/10"
            >
              <LogOut className="mr-2 h-4 w-4" /> Log Out
            </Button>
          </div>
        </motion.div>

        <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardContent className="p-5">
              <p className="text-sm text-slate-300">Your Email</p>
              <h3 className="mt-2 break-all text-lg font-semibold text-white">{loggedInMember?.email}</h3>
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardContent className="p-5">
              <p className="text-sm text-slate-300">Tasker Name</p>
              <h3 className="mt-2 text-lg font-semibold text-white">
                {memberTaskerName || currentMemberData?.taskerName || "—"}
              </h3>
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardContent className="p-5">
              <p className="text-sm text-slate-300">Account Name</p>
              <h3 className="mt-2 text-lg font-semibold text-white">
                {memberAccountName || currentMemberData?.accountName || "—"}
              </h3>
            </CardContent>
          </Card>
          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardContent className="p-5">
              <p className="text-sm text-slate-300">Project Type</p>
              <h3 className="mt-2 text-lg font-semibold text-white">{currentMemberData?.project || "Aether"}</h3>
              <Badge className="mt-3 border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
                {currentMemberData?.trackType}
              </Badge>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-xl text-white">Tracking Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="rounded-3xl border border-white/15 bg-[#0c1726] p-5">
                <p className="text-sm text-slate-300">Instruction</p>
                <h3 className="mt-2 text-lg font-semibold text-white">
                  {currentMemberData ? getInstruction(currentMemberData) : "—"}
                </h3>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between text-sm text-slate-200">
                  <span>Progress</span>
                  <span>{memberProgress.toFixed(0)}%</span>
                </div>
                <Progress value={memberProgress} className="h-3 rounded-full" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-3xl border border-white/15 bg-[#0c1726] p-5">
                  <p className="text-sm text-slate-300">Tracked Time</p>
                  <h3 className="mt-2 flex items-center gap-2 text-2xl font-bold text-white">
                    <Clock3 className="h-5 w-5 text-cyan-300" /> {formatDuration(sessionSeconds)}
                  </h3>
                </div>
                <div className="rounded-3xl border border-white/15 bg-[#0c1726] p-5">
                  <p className="text-sm text-slate-300">Current Status</p>
                  <h3 className={`mt-2 text-2xl font-bold ${timerRunning ? "text-emerald-300" : "text-amber-300"}`}>
                    {timerRunning ? "Working" : "Stopped"}
                  </h3>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={handleStart}
                  disabled={timerRunning}
                  className="h-12 rounded-2xl bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50"
                >
                  <PlayCircle className="mr-2 h-4 w-4" /> Start Track Time
                </Button>
                <Button
                  onClick={handleStop}
                  variant="outline"
                  className="h-12 rounded-2xl border-white/15 bg-white/5 text-white hover:bg-white/10"
                >
                  <PauseCircle className="mr-2 h-4 w-4" /> Stop
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardHeader>
              <CardTitle className="text-xl text-white">Live Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-3xl border border-white/15 bg-[#0c1726] p-5">
                <p className="text-sm text-slate-300">System Message</p>
                <h3 className="mt-2 text-sm font-medium text-slate-100">{statusMessage}</h3>
              </div>
              {warning && (
                <div className="rounded-3xl border border-amber-500/30 bg-amber-500/12 p-5">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-300" />
                    <p className="text-sm text-amber-100">{warning}</p>
                  </div>
                </div>
              )}
              <div className="rounded-3xl border border-white/15 bg-[#0c1726] p-5">
                <p className="text-sm text-slate-300">Required Target</p>
                <h3 className="mt-2 text-lg font-semibold text-white">
                  {getMemberLimitLabel(currentMemberData)}
                </h3>
              </div>
            </CardContent>
          </Card>
        </div>

        {showStopModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0c1726] p-6 shadow-2xl">
              <h2 className="mb-3 text-xl font-bold text-white">Stop Tracking</h2>
              <p className="mb-5 text-slate-200">
                You have worked {formatDuration(sessionSeconds)} so far.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={handleContinue}
                  className="flex-1 rounded-xl bg-emerald-500 py-2 text-white hover:bg-emerald-600"
                >
                  Continue
                </button>
                <button
                  onClick={handleExit}
                  className="flex-1 rounded-xl bg-red-500 py-2 text-white hover:bg-red-600"
                >
                  Exit
                </button>
              </div>
            </div>
          </div>
        )}

        {showConfirmExit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0c1726] p-6 shadow-2xl">
              <h2 className="mb-3 text-xl font-bold text-white">Confirm Exit</h2>
              <p className="mb-5 text-slate-200">Are your tasks finished?</p>
              <div className="flex gap-3">
                <button
                  onClick={handleFinalYes}
                  className="flex-1 rounded-xl bg-emerald-500 py-2 text-white hover:bg-emerald-600"
                >
                  Yes
                </button>
                <button
                  onClick={handleFinalNo}
                  className="flex-1 rounded-xl bg-yellow-500 py-2 text-black hover:bg-yellow-600"
                >
                  No
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const adminView = (
    <div className="min-h-screen bg-[#06101d] text-slate-100">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,197,94,0.14),transparent_24%),radial-gradient(circle_at_bottom_left,rgba(96,165,250,0.18),transparent_26%),linear-gradient(to_bottom,#06101d,#0d1a2b)]" />
      <div className="relative mx-auto max-w-7xl p-6 md:p-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 rounded-[28px] border border-white/15 bg-[rgba(12,23,38,0.82)] p-6 shadow-2xl backdrop-blur-2xl"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
                <Eye className="h-3.5 w-3.5" /> Admin Dashboard
              </p>
              <h1 className="text-3xl font-bold text-white md:text-4xl">Live Team Monitoring</h1>
              <p className="mt-2 text-slate-200">
                Watch member activity, current tracked time, and manage the registered member list.
              </p>
            </div>
            <Button
              onClick={handleAdminLogout}
              variant="outline"
              className="rounded-2xl border-white/15 bg-white/5 text-white hover:bg-white/10"
            >
              <LogOut className="mr-2 h-4 w-4" /> Log Out
            </Button>
          </div>
        </motion.div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-300">Total Members</p>
                  <h3 className="mt-2 text-3xl font-bold text-white">{dashboardStats.total}</h3>
                </div>
                <div className="rounded-2xl bg-[#0c1726] p-3">
                  <Users className="h-5 w-5 text-cyan-300" />
                </div>
              </div>
              <p className="text-sm text-slate-300">All registered members</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-300">Working Now</p>
                  <h3 className="mt-2 text-3xl font-bold text-emerald-300">{dashboardStats.working}</h3>
                </div>
                <div className="rounded-2xl bg-[#0c1726] p-3">
                  <Activity className="h-5 w-5 text-emerald-300" />
                </div>
              </div>
              <p className="text-sm text-slate-300">Currently active now</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-300">Offline</p>
                  <h3 className="mt-2 text-3xl font-bold text-amber-300">{dashboardStats.offline}</h3>
                </div>
                <div className="rounded-2xl bg-[#0c1726] p-3">
                  <PauseCircle className="h-5 w-5 text-amber-300" />
                </div>
              </div>
              <p className="text-sm text-slate-300">Currently not active</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-300">Total Tracked Time</p>
                  <h3 className="mt-2 text-2xl font-bold text-white">
                    {formatDuration(dashboardStats.tracked)}
                  </h3>
                </div>
                <div className="rounded-2xl bg-[#0c1726] p-3">
                  <Clock3 className="h-5 w-5 text-cyan-300" />
                </div>
              </div>
              <p className="text-sm text-slate-300">Combined tracked time</p>
            </CardContent>
          </Card>
        </div>

        <div className="mb-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardHeader>
              <CardTitle className="text-xl text-white">Member Activity Table</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4 relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Search by email, account, or tasker name..."
                  className="h-12 rounded-2xl border-white/15 bg-[#0b1624] pl-10 text-white placeholder:text-slate-400"
                />
              </div>
              <div className="overflow-x-auto rounded-2xl border border-white/15">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/15 hover:bg-transparent">
                      <TableHead className="text-slate-300">Email</TableHead>
                      <TableHead className="text-slate-300">Tasker</TableHead>
                      <TableHead className="text-slate-300">Account</TableHead>
                      <TableHead className="text-slate-300">Type</TableHead>
                      <TableHead className="text-slate-300">Status</TableHead>
                      <TableHead className="text-slate-300">Tracked Time</TableHead>
                      <TableHead className="text-slate-300">Limit</TableHead>
                      <TableHead className="text-slate-300">Last Seen</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMembers.map((member) => {
                      const session = sessions[member.email];
                      const status = getStatusFromSession(session);

                      return (
                        <TableRow key={member.email} className="border-white/15">
                          <TableCell className="max-w-[220px] break-all font-medium text-white">
                            {member.email}
                          </TableCell>
                          <TableCell className="text-slate-100">
                            {session?.taskerName || member.taskerName || "—"}
                          </TableCell>
                          <TableCell className="text-slate-100">
                            {session?.accountName || member.accountName || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge className="border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
                              {member.trackType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={`border ${
                                status === "Working"
                                  ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                                  : "border-amber-500/30 bg-amber-500/15 text-amber-300"
                              }`}
                            >
                              {status}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-semibold text-white">
                            {formatDuration(session?.totalTrackedSeconds || 0)}
                          </TableCell>
                          <TableCell className="text-slate-100">{getMemberLimitLabel(member)}</TableCell>
                          <TableCell className="text-slate-100">{session?.lastSeen || "—"}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-white/15 bg-[rgba(12,23,38,0.82)] shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl text-white">
                <UserPlus className="h-5 w-5 text-emerald-300" /> Add Member
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Member Email</label>
                <Input
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="Enter member email"
                  className="h-12 rounded-2xl border-white/15 bg-[#0b1624] text-white placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Account Name</label>
                <Input
                  value={newMemberAccount}
                  onChange={(e) => setNewMemberAccount(e.target.value)}
                  placeholder="Enter account name"
                  className="h-12 rounded-2xl border-white/15 bg-[#0b1624] text-white placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Default Tasker Name</label>
                <Input
                  value={newMemberTaskerName}
                  onChange={(e) => setNewMemberTaskerName(e.target.value)}
                  placeholder="Optional default tasker name"
                  className="h-12 rounded-2xl border-white/15 bg-[#0b1624] text-white placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Track Type</label>
                <Select value={newMemberType} onValueChange={(value) => setNewMemberType(value as TrackType)}>
                  <SelectTrigger className="h-12 rounded-2xl border-white/15 bg-[#0b1624] text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Aether Multi">Aether Multi</SelectItem>
                    <SelectItem value="Aether OH">Aether OH</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {newMemberType === "Aether Multi" && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-200">Required Hours</label>
                  <Input
                    value={newMemberRequiredHours}
                    onChange={(e) => setNewMemberRequiredHours(e.target.value)}
                    placeholder="10"
                    className="h-12 rounded-2xl border-white/15 bg-[#0b1624] text-white placeholder:text-slate-400"
                  />
                </div>
              )}
              <Button
                onClick={handleAddMember}
                className="h-12 w-full rounded-2xl bg-emerald-500 text-white hover:bg-emerald-600"
              >
                <UserPlus className="mr-2 h-4 w-4" /> Save Member
              </Button>
              <div className="rounded-2xl border border-white/15 bg-[#0c1726] p-4 text-sm text-slate-200">
                Only registered member emails can log in. Admin emails cannot be added as members.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  if (!loggedInMember && !loggedInAdmin) return loginView;
  if (loggedInMember) return memberView;
  return adminView;
}
