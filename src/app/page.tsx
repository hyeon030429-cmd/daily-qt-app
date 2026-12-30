"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  BookOpen,
  Users,
  User,
  Heart,
  MessageCircle,
  Send,
  Trash2,
  LogOut,
  Loader2,
  CheckCircle2,
  Plus,
  Calendar,
  List,
  ChevronLeft,
  ChevronRight,
  Lock,
  ArrowLeft,
  Sparkles,
  PlusCircle,
  Settings,
  KeyRound,
  Share2,
  Smartphone,
  X,
  BarChart3,
  Download,
  Bell,
  UserCog,
  AlertTriangle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface Verse {
  num: number;
  text: string;
}

interface DailyQT {
  id: number;
  qt_date: string;
  title: string;
  passage: string;
  verses: Verse[];
  questions: string[];
}

interface Reflection {
  id: number;
  qt_date: string;
  author_name: string;
  group_name: string;
  highlight: string;
  content: string;
  amen_count: number;
  created_at: string;
}

interface ReflectionComment {
  id: number;
  reflection_id: number;
  author_name: string;
  group_name: string;
  content: string;
  created_at: string;
}

const GROUP_OPTIONS = [
  "김지우셀",
  "김한나셀",
  "이영은셀",
  "김병욱셀",
  "윤지희셀",
  "박한나셀",
  "서지원셀",
  "목회자",
  "간사",
];

type UserRole = "pastor" | "executive" | "leader" | "member";

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "pastor", label: "목회자" },
  { value: "executive", label: "임원단" },
  { value: "leader", label: "셀리더" },
  { value: "member", label: "셀원" },
];

const getRoleLabel = (role?: string) =>
  ROLE_OPTIONS.find((r) => r.value === role)?.label || "셀원";

const formatPhoneNumber = (value: string, prevValue = "") => {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  const isDeleting = value.length < prevValue.length;

  if (digits.length < 3) return digits;
  if (digits.length === 3) return isDeleting ? digits : `${digits}-`;
  if (digits.length < 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  if (digits.length === 7) {
    const base = `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return isDeleting ? base : `${base}-`;
  }
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
};

const getRoleBadgeClass = (role?: string) => {
  if (role === "pastor") return "bg-red-100 text-red-700";
  if (role === "executive") return "bg-blue-100 text-blue-700";
  if (role === "leader") return "bg-green-100 text-green-700";
  return "bg-slate-100 text-slate-600";
};

export default function DailyQTApp() {
  const getTodayDate = () => {
    const now = new Date();
    const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
    return kst.toISOString().split("T")[0];
  };

  const formatDateWithDay = (dateStr: string) => {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-").map(Number);
    const dateObj = new Date(year, month - 1, day);
    const days = ["주일", "월", "화", "수", "목", "금", "토"];
    return `${dateStr} (${days[dateObj.getDay()]})`;
  };

  const [todayDate, setTodayDate] = useState<string>(getTodayDate());
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDate());
  const dateInputRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<{
  name: string;
  group: string;
  isAdmin?: boolean;
  role?: UserRole;
} | null>(null);

// 등급별 권한 판별
const userRole: UserRole = user?.role || (user?.isAdmin ? "pastor" : "member");
const isPastor = userRole === "pastor" || user?.name === "김강현";
const isExecutive = userRole === "executive";
const isLeader = userRole === "leader";
const canManageAll = isPastor || isExecutive;
const canAccessAdminMenu = isPastor || isExecutive || isLeader;
  const [isSignUpMode, setIsSignUpMode] = useState(false);

  const [inviteCode, setInviteCode] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [groupInput, setGroupInput] = useState(GROUP_OPTIONS[0]);
  const [pinInput, setPinInput] = useState("");
  const [pinConfirmInput, setPinConfirmInput] = useState("");
  const [birthDateInput, setBirthDateInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<"qt" | "feed" | "my" | "admin">("qt");
  const [todayQT, setTodayQT] = useState<DailyQT | null>(null);
  const [isLoadingQT, setIsLoadingQT] = useState(true);
  const [selectedVerse, setSelectedVerse] = useState<string>("");
  const [myReflection, setMyReflection] = useState("");
  const [isPosting, setIsPosting] = useState(false);

  const [feedList, setFeedList] = useState<Reflection[]>([]);
  const [birthdayNames, setBirthdayNames] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<number[]>([]);
  const [filterMyGroup, setFilterMyGroup] = useState(false);
  const [historyViewMode, setHistoryViewMode] = useState<"calendar" | "list">("calendar");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [myHistoryDates, setMyHistoryDates] = useState<string[]>([]);
  const [myHistoryMap, setMyHistoryMap] = useState<Record<string, Reflection>>({});
  const [selectedHistoryDate, setSelectedHistoryDate] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [fontSize, setFontSize] = useState<"sm" | "base" | "lg">("base");
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [familyList, setFamilyList] = useState<{ name: string; group_name: string }[]>([]);
  const [isLoadingFamily, setIsLoadingFamily] = useState(false);
  const [familySearch, setFamilySearch] = useState("");

  // 청년부 가족 명단 불러오기 (이름, 소속 셀만 조회)
  const handleOpenFamilyModal = async () => {
    setIsSettingsOpen(false);
    setShowFamilyModal(true);
    setFamilySearch("");
    setIsLoadingFamily(true);

    const { data, error } = await supabase
      .from("qt_users")
      .select("name, group_name")
      .order("group_name")
      .order("name");

    if (error) {
      alert("명단을 불러오지 못했습니다: " + error.message);
    } else {
      setFamilyList(data || []);
    }
    setIsLoadingFamily(false);
  };
  // 관리자 전용 출석 통계 & 엑셀 다운로드 상태
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showNotiModal, setShowNotiModal] = useState(false);
  // 관리자 전용: 인원 및 알림 관리 모달 상태
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [membersList, setMembersList] = useState<any[]>([]);
  const [memberSubsMap, setMemberSubsMap] = useState<Record<string, any>>({});
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [memberForm, setMemberForm] = useState({
    name: "",
    group_name: GROUP_OPTIONS[0],
    phone: "",
    birth_date: "",
    is_admin: false,
    role: "member" as UserRole,
    notify_daily_qt: true,
    notify_comment: true,
    notify_my_group: false,
    notify_all_reflections: false,
  });
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [isSavingMember, setIsSavingMember] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [membersModalTab, setMembersModalTab] = useState<"members" | "stats">("members");

  // 인원 목록 + 알림 구독 정보 불러오기
  const handleOpenMembersModal = async (initialTab: "members" | "stats" = "members") => {
    setIsSettingsOpen(false);
    setMembersModalTab(initialTab);
    setShowMembersModal(true);
    setEditingMemberId(null);
    setIsLoadingMembers(true);

    const [
      { data: usersData, error: usersErr },
      { data: subsData },
      { data: reflectionsData },
    ] = await Promise.all([
      supabase.from("qt_users").select("*").order("group_name").order("name"),
      supabase.from("push_subscriptions").select("*").order("created_at", { ascending: false }),
      supabase.from("reflections").select("qt_date, author_name, group_name"),
    ]);

    if (usersErr) {
      alert("회원 목록을 불러오지 못했습니다: " + usersErr.message);
    } else {
      setMembersList(usersData || []);
    }

    if (reflectionsData) {
      setAllReflectionsForStats(reflectionsData);
    }

    const subMap: Record<string, any> = {};
    (subsData || []).forEach((s) => {
      if (!subMap[s.user_name]) subMap[s.user_name] = s;
    });
    setMemberSubsMap(subMap);
    setIsLoadingMembers(false);
  };

  // 특정 회원 편집 시작
  const startEditMember = (m: any) => {
    const sub = memberSubsMap[m.name];
    setEditingMemberId(m.id);
    setMemberForm({
      name: m.name || "",
      group_name: m.group_name || GROUP_OPTIONS[0],
      phone: m.phone || "",
      birth_date: m.birth_date || "",
      is_admin: Boolean(m.is_admin),
      role: (m.role as UserRole) || (m.is_admin ? "pastor" : "member"),
      notify_daily_qt: sub ? Boolean(sub.notify_daily_qt) : true,
      notify_comment: sub ? Boolean(sub.notify_comment) : true,
      notify_my_group: sub ? Boolean(sub.notify_my_group) : false,
      notify_all_reflections: sub ? Boolean(sub.notify_all_reflections) : false,
    });
  };

  // 수정 내용 저장 (qt_users + push_subscriptions 동시 업데이트)
  const handleSaveMember = async (originalMember: any) => {
    const newName = memberForm.name.trim();
    if (!newName) {
      alert("이름을 입력해주세요.");
      return;
    }

    setIsSavingMember(true);
    try {
      // 1) qt_users 업데이트
      const { error: userErr } = await supabase
        .from("qt_users")
        .update({
          name: newName,
          group_name: memberForm.group_name,
          phone: memberForm.phone.trim() || null,
          birth_date: memberForm.birth_date || null,
          role: memberForm.role,
          is_admin: memberForm.role === "pastor",
        })
        .eq("id", originalMember.id);

      if (userErr) throw userErr;

      // 2) push_subscriptions가 있으면 이름·셀·알림 설정도 같이 동기화
      const existingSub = memberSubsMap[originalMember.name];
      if (existingSub) {
        const { error: subErr } = await supabase
          .from("push_subscriptions")
          .update({
            user_name: newName,
            group_name: memberForm.group_name,
            notify_daily_qt: memberForm.notify_daily_qt,
            notify_comment: memberForm.notify_comment,
            notify_my_group: memberForm.notify_my_group,
            notify_all_reflections: memberForm.notify_all_reflections,
          })
          .eq("user_name", originalMember.name);

        if (subErr) throw subErr;
      }

      // 3) 만약 방금 수정한 사람이 현재 로그인한 본인이라면 화면 배지도 즉시 반영
      if (user && user.name === originalMember.name) {
        const updatedMe = {
          name: newName,
          group: memberForm.group_name,
          isAdmin: memberForm.role === "pastor",
          role: memberForm.role,
        };
        localStorage.setItem("qt_user", JSON.stringify(updatedMe));
        setUser(updatedMe);
      }

      alert("✅ 저장되었습니다!");
      setEditingMemberId(null);
      await handleOpenMembersModal();
      await fetchQTAndFeed();
    } catch (err: any) {
      alert("저장 중 오류가 발생했습니다: " + err.message);
    } finally {
      setIsSavingMember(false);
    }
  };

  // 회원 삭제
  const handleDeleteMember = async (m: any) => {
    if (!window.confirm(`${m.group_name} ${m.name}님을 정말 삭제하시겠습니까?\n(알림 구독 정보도 함께 삭제됩니다.)`)) {
      return;
    }
    const { error } = await supabase.from("qt_users").delete().eq("id", m.id);
    if (error) {
      alert("삭제 실패: " + error.message);
      return;
    }
    await supabase.from("push_subscriptions").delete().eq("user_name", m.name);
    await handleOpenMembersModal();
  };
  const [notiPrefs, setNotiPrefs] = useState({
    notify_daily_qt: true,
    notify_comment: true,
    notify_my_group: false,
    notify_all_reflections: false,
  });
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSavingNoti, setIsSavingNoti] = useState(false);

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
  };

  // 알림 모달 열기 (기존 설정 불러오기)
  const handleOpenNotiModal = async () => {
    setIsSettingsOpen(false);
    setShowNotiModal(true);
    if (!user) return;

    const { data } = await supabase
      .from("push_subscriptions")
      .select("*")
      .eq("user_name", user.name)
      .eq("group_name", user.group)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) {
      setIsSubscribed(true);
      setNotiPrefs({
        notify_daily_qt: Boolean(data.notify_daily_qt),
        notify_comment: Boolean(data.notify_comment),
        notify_my_group: Boolean(data.notify_my_group),
        notify_all_reflections: Boolean(data.notify_all_reflections),
      });
    }
  };

  // 웹 푸시 권한 요청 & DB 저장
  const handleSaveNotiSettings = async () => {
    if (!user) return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      alert("이 브라우저는 웹 푸시 알림을 지원하지 않습니다. (아이폰은 Safari에서 '홈 화면에 추가' 후 접속해주세요!)");
      return;
    }

    setIsSavingNoti(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        alert("알림 권한이 허용되지 않았습니다. 기기 설정에서 알림을 허용해주세요.");
        setIsSavingNoti(false);
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
        });
      }

      const subJson = subscription.toJSON();
      const { error } = await supabase.from("push_subscriptions").upsert(
        {
          user_name: user.name,
          group_name: user.group,
          endpoint: subJson.endpoint!,
          p256dh: subJson.keys!.p256dh!,
          auth: subJson.keys!.auth!,
          ...notiPrefs,
        },
        { onConflict: "endpoint" }
      );

      if (error) throw error;
      setIsSubscribed(true);
      alert("✅ 알림 설정이 저장되었습니다!");
      setShowNotiModal(false);
    } catch (err: any) {
      alert("알림 설정 중 오류가 발생했습니다: " + err.message);
    } finally {
      setIsSavingNoti(false);
    }
  };
  const [statsMonth, setStatsMonth] = useState<string>(getTodayDate().slice(0, 7)); // 예: "2026-12"
  const [allReflectionsForStats, setAllReflectionsForStats] = useState<
    { qt_date: string; author_name: string; group_name: string }[]
  >([]);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  // 출석 통계 모달 열기 + 전체 묵상 날짜 조회
  const handleOpenStatsModal = async () => {
    setIsSettingsOpen(false);
    setShowStatsModal(true);
    setIsLoadingStats(true);

    const { data, error } = await supabase
      .from("reflections")
      .select("qt_date, author_name, group_name");

    if (!error && data) {
      setAllReflectionsForStats(data);
    } else if (error) {
      alert("출석 데이터를 불러오지 못했습니다: " + error.message);
    }
    setIsLoadingStats(false);
  };

  // 사람별 월 출석일 & 총 누적 출석일 계산 (같은 날 중복 묵상은 1일로 계산)
  const attendanceStats = React.useMemo(() => {
    const userMap = new Map<
      string,
      {
        group_name: string;
        author_name: string;
        totalDates: Set<string>;
        monthDates: Set<string>;
      }
    >();

    allReflectionsForStats.forEach((row) => {
      if (isLeader && user && row.group_name !== user.group) return;
      const key = `${row.group_name}__${row.author_name}`;
      if (!userMap.has(key)) {
        userMap.set(key, {
          group_name: row.group_name,
          author_name: row.author_name,
          totalDates: new Set(),
          monthDates: new Set(),
        });
      }
      const entry = userMap.get(key)!;
      entry.totalDates.add(row.qt_date);
      if (statsMonth === "ALL" || row.qt_date.startsWith(statsMonth)) {
        entry.monthDates.add(row.qt_date);
      }
    });

    return Array.from(userMap.values())
      .map((entry) => ({
        group_name: entry.group_name,
        author_name: entry.author_name,
        monthCount: entry.monthDates.size,
        totalCount: entry.totalDates.size,
      }))
      .sort((a, b) => b.monthCount - a.monthCount || b.totalCount - a.totalCount);
  }, [allReflectionsForStats, statsMonth, isLeader, user]);

  // 한글 깨짐 방지(UTF-8 BOM) CSV 엑셀 다운로드
  const handleDownloadStatsCSV = () => {
    if (attendanceStats.length === 0) {
      alert("다운로드할 출석 데이터가 없습니다.");
      return;
    }

    const periodLabel = statsMonth === "ALL" ? "전체기간" : statsMonth;
    const headers = ["순위", "소속셀", "이름", `${periodLabel}_출석일수`, "총_누적_출석일수"];
    const rows = attendanceStats.map((item, idx) => [
      idx + 1,
      item.group_name,
      item.author_name,
      item.monthCount,
      item.totalCount,
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `송정청년부_QT출석통계_${periodLabel}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  const [commentsByReflection, setCommentsByReflection] = useState<Record<number, ReflectionComment[]>>({});
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({});
  const [openCommentsIds, setOpenCommentsIds] = useState<number[]>([]);

  const [adminDate, setAdminDate] = useState(getTodayDate());
  const [adminTitle, setAdminTitle] = useState("");
  const [adminPassage, setAdminPassage] = useState("");
  const [adminVersesRaw, setAdminVersesRaw] = useState("");
  const [adminQuestionsRaw, setAdminQuestionsRaw] = useState("");
  const [adminMsg, setAdminMsg] = useState("");

  useEffect(() => {
    const savedUser = localStorage.getItem("qt_user");
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setUser(parsed);

      // 앱 열 때마다 qt_users에서 최신 소속 셀·관리자 여부 자동 동기화
      supabase
        .from("qt_users")
        .select("name, group_name, is_admin, role")
        .eq("name", parsed.name)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            const freshUser = {
              name: data.name,
              group: data.group_name,
              isAdmin: Boolean(data.is_admin),
              role: (data.role as UserRole) || (data.is_admin ? "pastor" : "member"),
            };
            if (
              freshUser.group !== parsed.group ||
              freshUser.isAdmin !== parsed.isAdmin ||
              freshUser.role !== parsed.role
            ) {
              localStorage.setItem("qt_user", JSON.stringify(freshUser));
              setUser(freshUser);
            }
            supabase
                .from("push_subscriptions")
                .update({ group_name: freshUser.group })
                .eq("user_name", freshUser.name)
                .then(() => {});
          }
        });
    }
    const savedLikes = localStorage.getItem("qt_liked_ids");
    if (savedLikes) {
      setLikedIds(JSON.parse(savedLikes));
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchQTAndFeed();
    fetchMyHistory();
  }, [user, selectedDate]);

  const fetchQTAndFeed = async () => {
    setIsLoadingQT(true);
    const { data: qtData } = await supabase
      .from("daily_qts")
      .select("*")
      .eq("qt_date", selectedDate)
      .maybeSingle();
    // 오늘 생일인 회원 이름 목록 조회 (월-일 기준)
    const todayMMDD = todayDate.slice(5); // 예: "12-28"
    const { data: allBirthUsers, error: birthErr } = await supabase
      .from("qt_users")
      .select("name, birth_date")
      .not("birth_date", "is", null);

    console.log("생일 체크:", { todayMMDD, allBirthUsers, birthErr });

    if (allBirthUsers) {
      const bdays = allBirthUsers
        .filter((u) => u.birth_date && String(u.birth_date).trim().slice(5) === todayMMDD)
        .map((u) => u.name.trim());
      setBirthdayNames(bdays);
    }
    if (qtData) {
      setTodayQT(qtData);
      if (qtData.verses && qtData.verses.length > 0) {
        setSelectedVerse(`${qtData.verses[0].text} (${qtData.verses[0].num}절)`);
      }
      const { data: reflectionsData } = await supabase
        .from("reflections")
        .select("*")
        .eq("qt_date", qtData.qt_date)
        .order("created_at", { ascending: false });

      if (reflectionsData) {
        setFeedList(reflectionsData);

        const reflectionIds = reflectionsData.map((r) => r.id);
        if (reflectionIds.length > 0) {
          const { data: commentsData } = await supabase
            .from("reflection_comments")
            .select("*")
            .in("reflection_id", reflectionIds)
            .order("created_at", { ascending: true });

          if (commentsData) {
            const grouped: Record<number, ReflectionComment[]> = {};
            commentsData.forEach((c) => {
              if (!grouped[c.reflection_id]) grouped[c.reflection_id] = [];
              grouped[c.reflection_id].push(c);
            });
            setCommentsByReflection(grouped);
          }
        } else {
          setCommentsByReflection({});
        }
      }
    } else {
      setTodayQT(null);
      setSelectedVerse("");
      setFeedList([]);
      setCommentsByReflection({});
    }
    setIsLoadingQT(false);
  };

  const fetchMyHistory = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("reflections")
      .select("*")
      .eq("author_name", user.name)
      .eq("group_name", user.group)
      .order("qt_date", { ascending: false });

    if (data) {
      const map: Record<string, Reflection> = {};
      data.forEach((item) => {
        map[item.qt_date] = item;
      });
      setMyHistoryMap(map);
      setMyHistoryDates(Object.keys(map));
    }
  };

  // 로그인 처리 (기존 가입자 전용)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || pinInput.length !== 4) {
      setLoginError("이름과 숫자 4자리 비밀번호를 정확히 입력해주세요.");
      return;
    }

    setIsLoggingIn(true);
    setLoginError("");

    const cleanName = nameInput.trim();

    const { data: existingUser, error: fetchError } = await supabase
      .from("qt_users")
      .select("*")
      .eq("name", cleanName)
      .maybeSingle();

    if (fetchError) {
      setLoginError("서버 연결 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
      setIsLoggingIn(false);
      return;
    }

    if (!existingUser) {
      setLoginError("등록되지 않은 이름입니다. 아래 '회원가입'을 먼저 진행해주세요.");
      setIsLoggingIn(false);
      return;
    }

    if (existingUser.pin !== pinInput) {
      setLoginError("비밀번호가 일치하지 않습니다.");
      setIsLoggingIn(false);
      return;
    }

    const userObj = {
      name: existingUser.name,
      group: existingUser.group_name,
      isAdmin: Boolean(existingUser.is_admin),
      role: (existingUser.role as UserRole) || (existingUser.is_admin ? "pastor" : "member"),
    };
    localStorage.setItem("qt_user", JSON.stringify(userObj));
    setUser(userObj);
    setIsLoggingIn(false);
  };

  // 회원가입 처리 (신규 가입자 전용)
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inviteCode.trim().toLowerCase() !== "sjyouth2027") {
      setLoginError("교회 초대 코드가 올바르지 않습니다.");
      return;
    }
    if (!nameInput.trim()) {
      setLoginError("이름을 입력해주세요.");
      return;
    }
    if (!birthDateInput) {
      setLoginError("생년월일을 선택해주세요.");
      return;
    }
    if (phoneInput.replace(/[^0-9]/g, "").length < 10) {
      setLoginError("전화번호를 정확히 입력해주세요.");
      return;
    }
    if (pinInput.length !== 4) {
      setLoginError("비밀번호는 숫자 4자리로 설정해주세요.");
      return;
    }
    if (pinInput !== pinConfirmInput) {
      setLoginError("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
      return;
    }

    setIsLoggingIn(true);
    setLoginError("");

    const cleanName = nameInput.trim();

    const { data: duplicateUser, error: checkError } = await supabase
      .from("qt_users")
      .select("id")
      .eq("name", cleanName)
      .maybeSingle();

    if (checkError) {
      setLoginError("서버 연결 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
      setIsLoggingIn(false);
      return;
    }

    if (duplicateUser) {
      setLoginError("이미 등록된 이름입니다. 동명이인인 경우 이름 뒤에 구분자(예: 홍길동B)를 붙여주세요.");
      setIsLoggingIn(false);
      return;
    }

    const { error: insertError } = await supabase.from("qt_users").insert({
      name: cleanName,
      group_name: groupInput,
      pin: pinInput,
      birth_date: birthDateInput,
      phone: phoneInput.trim(),
      role: cleanName === "김강현" ? "executive" : "member",
    });

    if (insertError) {
      setLoginError("회원가입 중 오류가 발생했습니다: " + insertError.message);
      setIsLoggingIn(false);
      return;
    }

    const userObj = {
      name: cleanName,
      group: groupInput,
      isAdmin: false,
      role: (cleanName === "김강현" ? "executive" : "member") as UserRole,
    };
    localStorage.setItem("qt_user", JSON.stringify(userObj));
    setUser(userObj);
    setIsLoggingIn(false);
  };

  const switchAuthMode = (toSignUp: boolean) => {
    setIsSignUpMode(toSignUp);
    setLoginError("");
    setPinInput("");
    setPinConfirmInput("");
  };

  const handleLogout = () => {
    localStorage.removeItem("qt_user");
    setUser(null);
    setIsSignUpMode(false);
    setPinInput("");
    setPinConfirmInput("");
    setActiveTab("qt");
  };

  // 날짜 하루씩 이동 (offset: -1이면 어제, +1이면 내일)
  const handleShiftDate = (offset: number) => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const target = new Date(Date.UTC(y, m - 1, d + offset));
    const nextDateStr = target.toISOString().split("T")[0];

    // 오늘 이후 날짜로는 이동 불가
    if (nextDateStr > todayDate) return;

    setSelectedDate(nextDateStr);
    setSelectedVerse(""); // 날짜 변경 시 구절 선택 초기화
  };

// 저장된 글자 크기 불러오기
  useEffect(() => {
    const savedSize = localStorage.getItem("qt_font_size");
    if (savedSize === "sm" || savedSize === "base" || savedSize === "lg") {
      setFontSize(savedSize);
    }
  }, []);

  const handleFontSizeChange = (size: "sm" | "base" | "lg") => {
    setFontSize(size);
    localStorage.setItem("qt_font_size", size);
  };

  // 오늘의 QT 링크 공유
  const handleShareQT = async () => {
    setIsSettingsOpen(false);
    const shareTitle = todayQT
      ? `[송정 청년부 매일 QT] ${todayQT.passage} - ${todayQT.title}`
      : `[송정 청년부 매일 QT] 오늘의 말씀을 함께 묵상해요!`;
    const shareUrl = window.location.origin;

    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareTitle, url: shareUrl });
        return;
      } catch {
        // 사용자가 공유 창을 닫은 경우 무시
      }
    }

    await navigator.clipboard.writeText(`${shareTitle}\n${shareUrl}`);
    alert("오늘의 QT 주소가 복사되었습니다. 카카오톡에 붙여넣어 공유해보세요!");
  };

  // 비밀번호(PIN) 변경
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!currentPinInput || !newPinInput || !confirmPinInput) {
      alert("모든 항목을 입력해주세요.");
      return;
    }
    if (newPinInput !== confirmPinInput) {
      alert("새 비밀번호가 일치하지 않습니다.");
      return;
    }
    if (newPinInput.length < 4) {
      alert("비밀번호는 4자리 이상으로 설정해주세요.");
      return;
    }

    setIsChangingPin(true);
    // 1. 현재 비밀번호 확인 (테이블명/컬럼명이 다르면 수정)
    const { data: member, error: fetchError } = await supabase
      .from("qt_users")
      .select("id, pin")
      .eq("name", user.name)
      .eq("group_name", user.group)
      .maybeSingle();

    if (fetchError || !member) {
      setIsChangingPin(false);
      alert("회원 정보를 확인하지 못했습니다.");
      return;
    }

    if (String(member.pin) !== currentPinInput) {
      setIsChangingPin(false);
      alert("현재 비밀번호가 일치하지 않습니다.");
      return;
    }

    // 2. 새 비밀번호로 업데이트
    const { error: updateError } = await supabase
      .from("qt_users")
      .update({ pin: newPinInput })
      .eq("id", member.id);

    setIsChangingPin(false);

    if (updateError) {
      alert("비밀번호 변경 중 오류가 발생했습니다.");
      return;
    }

    alert("비밀번호가 성공적으로 변경되었습니다.");
    setCurrentPinInput("");
    setNewPinInput("");
    setConfirmPinInput("");
    setShowPasswordModal(false);
  };

  const handlePostReflection = async () => {
    if (!myReflection.trim() || !user || !todayQT) return;
    setIsPosting(true);

    const { data, error } = await supabase
      .from("reflections")
      .insert({
        qt_date: todayQT.qt_date,
        author_name: user.name,
        group_name: user.group,
        highlight: selectedVerse,
        content: myReflection.trim(),
        amen_count: 1,
      })
      .select()
      .single();

    if (!error && data) {
      setFeedList([data, ...feedList]);
      const updatedLikes = [...likedIds, data.id];
      setLikedIds(updatedLikes);
      localStorage.setItem("qt_liked_ids", JSON.stringify(updatedLikes));
      setMyReflection("");
      fetchMyHistory();
      fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "new_reflection",
          title: "새 묵상이 올라왔어요 ✨",
          message: `청년부 가족이 묵상을 나누었습니다. 소중한 묵상을 함께해보세요!`,
          actorName: user.name,
          actorGroup: user.group,
        }),
      }).catch(() => {});
      setActiveTab("feed");
    } else {
      alert("저장 중 오류가 발생했습니다: " + error?.message);
    }
    setIsPosting(false);
  };

  const toggleAmen = async (item: Reflection) => {
    const isLiked = likedIds.includes(item.id);
    const newCount = isLiked ? Math.max(0, item.amen_count - 1) : item.amen_count + 1;

    setFeedList(feedList.map((f) => (f.id === item.id ? { ...f, amen_count: newCount } : f)));
    const nextLikes = isLiked ? likedIds.filter((id) => id !== item.id) : [...likedIds, item.id];
    setLikedIds(nextLikes);
    localStorage.setItem("qt_liked_ids", JSON.stringify(nextLikes));

    await supabase.from("reflections").update({ amen_count: newCount }).eq("id", item.id);
  };

const toggleCommentBox = (reflectionId: number) => {
    setOpenCommentsIds((prev) =>
      prev.includes(reflectionId) ? prev.filter((id) => id !== reflectionId) : [...prev, reflectionId]
    );
  };

  const handleAddComment = async (reflectionId: number) => {
    if (!user) return;
    const text = (commentInputs[reflectionId] || "").trim();
    if (!text) return;

    const { data, error } = await supabase
      .from("reflection_comments")
      .insert({
        reflection_id: reflectionId,
        author_name: user.name,
        group_name: user.group,
        content: text,
      })
      .select()
      .single();

    if (!error && data) {
      setCommentsByReflection((prev) => ({
        ...prev,
        [reflectionId]: [...(prev[reflectionId] || []), data],
      }));
      setCommentInputs((prev) => ({ ...prev, [reflectionId]: "" }));
      if (!openCommentsIds.includes(reflectionId)) {
        setOpenCommentsIds((prev) => [...prev, reflectionId]);
        
      }
      const targetReflection = feedList.find((r) => r.id === reflectionId);
      if (targetReflection) {
        fetch("/api/push/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "comment",
            title: "나의 묵상에 댓글이 달렸어요! 💬",
            message: `${user.group} ${user.name}: ${text}`,
            targetUserName: targetReflection.author_name,
            targetGroupName: targetReflection.group_name,
            actorName: user.name,
            actorGroup: user.group,
          }),
        }).catch(() => {});
      }
    } else {
      alert("댓글 등록 중 오류가 발생했습니다: " + error?.message);
    }
  };

  const handleDeleteComment = async (reflectionId: number, commentId: number) => {
    if (!window.confirm("정말 지우시겠습니까?")) return;

    const { error } = await supabase.from("reflection_comments").delete().eq("id", commentId);
    if (!error) {
      setCommentsByReflection((prev) => ({
        ...prev,
        [reflectionId]: (prev[reflectionId] || []).filter((c) => c.id !== commentId),
      }));
    }
  };
const handleDeleteReflection = async (reflectionId: number) => {
    if (!window.confirm("이 묵상 나눔을 정말 삭제하시겠습니까?")) return;

    const { error } = await supabase
      .from("reflections")
      .delete()
      .eq("id", reflectionId);

    if (error) {
      alert("묵상 삭제 중 오류가 발생했습니다: " + error.message);
      return;
    }

    setFeedList((prev) => prev.filter((item) => item.id !== reflectionId));
  };
  
  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminTitle.trim() || !adminPassage.trim() || !adminVersesRaw.trim()) {
      setAdminMsg("날짜, 제목, 성경구절, 본문 내용을 모두 입력해주세요.");
      return;
    }

    const parsedVerses: Verse[] = adminVersesRaw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const match = line.match(/^(\d+)\s+(.+)$/);
        if (match) {
          return { num: parseInt(match[1], 10), text: match[2] };
        }
        return { num: idx + 1, text: line };
      });

    const parsedQuestions: string[] = adminQuestionsRaw
      .split("\n")
      .map((q) => q.trim())
      .filter(Boolean);

    const { error } = await supabase.from("daily_qts").upsert(
      {
        qt_date: adminDate,
        title: adminTitle.trim(),
        passage: adminPassage.trim(),
        verses: parsedVerses,
        questions: parsedQuestions.length > 0 ? parsedQuestions : ["오늘 말씀을 통해 주신 은혜는 무엇인가요?"],
      },
      { onConflict: "qt_date" }
    );

    if (error) {
      setAdminMsg("등록 실패: " + error.message);
    } else {
      setAdminMsg("✅ QT 본문이 성공적으로 등록되었습니다!");
      setTodayDate(adminDate);
      fetchQTAndFeed();
    }
  };

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
  };

  if (!user) {
    return (
      <div className="flex flex-1 flex-col justify-center px-6 py-12">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">송정 청년부 매일 QT</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isSignUpMode ? "새 회원 정보를 등록해주세요" : "하루 3분, 말씀으로 여는 청년부 공동체"}
          </p>
        </div>

        {!isSignUpMode ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 ml-2 block text-xs font-semibold text-slate-700"> 이름</label>
              <input
                type="text"
                placeholder="예) 홍길동"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 ml-2 block text-xs font-semibold text-slate-700">비밀번호 (숫자 4자리)</label>
              <div className="relative">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ""))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-widest outline-none focus:border-slate-900"
                />
                <Lock className="absolute right-3.5 top-3 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {loginError && <p className="text-xs font-medium text-rose-600">{loginError}</p>}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="mt-2 flex w-full items-center justify-center rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {isLoggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : "로그인"}
            </button>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => switchAuthMode(true)}
                className="flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                회원가입
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">교회 초대 코드</label>
              <input
                type="text"
                placeholder="초대 코드 입력"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="mb-1 ml-2 block text-xs font-semibold text-slate-700">이름</label>
                <input
                  type="text"
                  placeholder="예) 홍길동"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">소속 셀</label>
                <select
                  value={groupInput}
                  onChange={(e) => setGroupInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-sm outline-none focus:border-slate-900"
                >
                  {GROUP_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                  {g}
                 </option>
                  ))}
                </select>
              </div>
            </div>
<div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">생년월일</label>
              <input
                type="date"
                value={birthDateInput}
                onChange={(e) => setBirthDateInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">전화번호</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={13}
                placeholder="예) 010-1234-5678"
                value={phoneInput}
                onChange={(e) => setPhoneInput(formatPhoneNumber(e.target.value, phoneInput))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">비밀번호 (숫자 4자리)</label>
              <div className="relative">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ""))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-widest outline-none focus:border-slate-900"
                />
                <Lock className="absolute right-3.5 top-3 h-4 w-4 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">비밀번호 확인</label>
              <div className="relative">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={pinConfirmInput}
                  onChange={(e) => setPinConfirmInput(e.target.value.replace(/[^0-9]/g, ""))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-widest outline-none focus:border-slate-900"
                />
                <Lock className="absolute right-3.5 top-3 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {loginError && <p className="text-xs font-medium text-rose-600">{loginError}</p>}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="mt-2 flex w-full items-center justify-center rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {isLoggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : "가입 완료"}
            </button>

            <button
              type="button"
              onClick={() => switchAuthMode(false)}
              className="flex w-full items-center justify-center gap-1 py-2 text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> 로그인 화면으로 돌아가기
            </button>
          </form>
        )}
      </div>
    );
  }

  const displayedFeed = filterMyGroup ? feedList.filter((item) => item.group_name === user.group) : feedList;
const verseTextSizeClass =
    fontSize === "sm"
      ? "text-xs leading-relaxed"
      : fontSize === "lg"
      ? "text-base leading-relaxed"
      : "text-sm leading-relaxed";
  return (
    <div className="flex flex-1 flex-col pb-28">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/90 px-5 py-3.5 backdrop-blur">
        <div>   
            <h1 className="text-base font-bold text-slate-900">송정 청년부 매일 QT</h1>
          </div>
        <div className="relative flex items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
              {user.group} · {user.name}
            </span>
            <button
              type="button"
              onClick={() => setIsSettingsOpen((prev) => !prev)}
              title="설정"
              className="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Settings className="h-4 w-4" />
            </button>

            {/* 설정 드롭다운 메뉴 */}
            {isSettingsOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setIsSettingsOpen(false)}
                />
                <div className="absolute right-0 top-10 z-30 w-60 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
                  {/* 1. 성경 본문 글자 크기 */}
                  <div className="px-3 py-2">
                    <p className="mb-1.5 text-[11px] font-semibold text-slate-400">성경 본문 글자 크기</p>
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
                      {[
                        { key: "sm", label: "작게" },
                        { key: "base", label: "보통" },
                        { key: "lg", label: "크게" },
                      ].map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => handleFontSizeChange(item.key as "sm" | "base" | "lg")}
                          className={`rounded-lg py-1 text-xs font-semibold transition ${
                            fontSize === item.key
                              ? "bg-white text-slate-900 shadow-2xs"
                              : "text-slate-500 hover:text-slate-700"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="my-1 border-t border-slate-100" />

                  {/* 알림 설정 */}
                  <button
                    type="button"
                    onClick={handleOpenNotiModal}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Bell className="h-4 w-4 text-slate-400" />
                    알림 설정
                  </button>

                  {/* 2. 비밀번호 변경 */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsSettingsOpen(false);
                      setShowPasswordModal(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <KeyRound className="h-4 w-4 text-slate-400" />
                    비밀번호 변경
                  </button>

                  {/* 청년부 가족 살펴보기 (전체 공개) */}
                  <button
                    type="button"
                    onClick={handleOpenFamilyModal}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Users className="h-4 w-4 text-slate-400" />
                    청년부 가족 살펴보기
                  </button>

                  {/* 3. 오늘의 QT 공유 */}
                  <button
                    type="button"
                    onClick={handleShareQT}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Share2 className="h-4 w-4 text-slate-400" />
                    오늘의 QT 링크 공유
                  </button>

                  {/* 4. 홈 화면 앱 추가 안내 */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsSettingsOpen(false);
                      setShowInstallModal(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Smartphone className="h-4 w-4 text-slate-400" />
                    홈 화면에 앱 추가 안내
                  </button>

                  {/* 5. 오류 신고 및 문의 */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsSettingsOpen(false);
                      setShowInquiryModal(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <AlertTriangle className="h-4 w-4 text-slate-400" />
                    오류 신고 및 문의
                  </button>

                  <div className="my-1 border-t border-slate-100" />
                  {/* 관리자 전용: 묵상 출석 통계 · 엑셀 다운로드 */}
                  {canAccessAdminMenu && (
                    <>
                      {isLeader ? (
                        <button
                          type="button"
                          onClick={() => handleOpenMembersModal("members")}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-amber-700 hover:bg-amber-50"
                        >
                          <UserCog className="h-4 w-4 text-amber-600" />
                          내 셀 관리 (인원 · 출석)
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenMembersModal("stats")}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-amber-700 hover:bg-amber-50"
                          >
                            <BarChart3 className="h-4 w-4 text-amber-600" />
                            묵상 출석 통계 · 엑셀
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenMembersModal("members")}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-amber-700 hover:bg-amber-50"
                          >
                            <UserCog className="h-4 w-4 text-amber-600" />
                            인원 · 알림 관리
                          </button>
                        </>
                      )}
                      <div className="my-1 border-t border-slate-100" />
                    </>
                  )}
                  {/* 5. 로그아웃 */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsSettingsOpen(false);
                      handleLogout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    로그아웃
                  </button>
                </div>
              </>
            )}
          </div>
      </header>
      {/* 날짜 이동 컨트롤 바 ('오늘의 QT', '묵상 나눔' 탭에서만 표시) */}
      {(activeTab === "qt" || activeTab === "feed") && (
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-2">
          <button
            type="button"
            onClick={() => handleShiftDate(-1)}
            className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900 active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
            이전 날
          </button>

          <div className="relative flex items-center justify-center rounded-xl px-3 py-1.5 transition hover:bg-white active:scale-95">
            {/* 눈에 보이는 날짜 글씨와 아이콘 */}
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
              <span>{formatDateWithDay(selectedDate)}</span>
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
            </div>

            {/* 화면 전체 영역을 덮어 손가락이 직접 누르게 하는 투명 input */}
            <input
              ref={dateInputRef}
              type="date"
              value={selectedDate}
              max={todayDate}
              aria-label="날짜 선택"
              onClick={() => {
                try {
                  dateInputRef.current?.showPicker();
                } catch {}
              }}
              onChange={(e) => {
                if (e.target.value) {
                  setSelectedDate(e.target.value);
                  setSelectedVerse("");
                }
              }}
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            />
          </div>

          <button
            type="button"
            onClick={() => handleShiftDate(1)}
            disabled={selectedDate >= todayDate}
            className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900 active:scale-95 disabled:opacity-25 disabled:hover:bg-transparent"
          >
            다음 날
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {activeTab === "qt" && (
        <main className="flex-1 space-y-6 px-5 py-6">
          {isLoadingQT ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          ) : todayQT ? (
            <>
              <section>
                <span className="inline-block rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                  {todayQT.passage}
                </span>
                <h2 className="mt-1.5 text-xl font-bold text-slate-900">{todayQT.title}</h2>
                <p className="mt-1 text-xs text-slate-400">마음에 와닿는 구절을 탭하여 선택해보세요.</p>

                <div className="mt-4 space-y-2.5 rounded-2xl bg-slate-50 p-4">
                  {todayQT.verses.map((v) => {
                    const label = `${v.text} (${v.num}절)`;
                    const isSelected = selectedVerse === label;
                    return (
                      <p
                        key={v.num}
                        onClick={() => setSelectedVerse(label)}
                        className={`cursor-pointer rounded-lg p-1.5 ${verseTextSizeClass} transition ${
                          isSelected ? "bg-amber-100/80 font-medium text-slate-900" : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span className="mr-1.5 text-xs font-bold text-slate-400">{v.num}</span>
                        {v.text}
                      </p>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Sparkles className="h-4 w-4 text-amber-500" /> 묵상 질문
                </h3>
                <ul className="space-y-2 rounded-2xl border border-slate-100 p-4 text-xs leading-relaxed text-slate-600">
                  {todayQT.questions.map((q, idx) => (
                    <li key={idx}>• {q}</li>
                  ))}
                </ul>
              </section>

              <section className="space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900">오늘의 한 줄 묵상</h3>
                {selectedVerse && (
                  <div className="rounded-xl bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                    <span className="font-semibold">선택한 구절:</span> {selectedVerse}
                  </div>
                )}
                <textarea
                  rows={3}
                  placeholder="오늘 말씀을 통해 깨달은 점이나 기도 제목을 가볍게 나눠주세요."
                  value={myReflection}
                  onChange={(e) => setMyReflection(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-slate-900"
                />
                <button
                  onClick={handlePostReflection}
                  disabled={isPosting}
                  className="flex w-full items-center justify-center rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {isPosting ? <Loader2 className="h-4 w-4 animate-spin" /> : "묵상 완료 및 나누기"}
                </button>
              </section>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-20 text-center">
              <BookOpen className="mb-3 h-8 w-8 text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">등록된 QT 말씀이 없습니다.</p>
              <p className="mt-1 text-xs text-slate-400">목회자가 오늘의 말씀을 등록하면 이곳에 표시됩니다.</p>
            </div>
          )}
        </main>
      )}

      {activeTab === "feed" && (
        <main className="flex-1 space-y-4 px-5 py-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">공동체 묵상 나눔 ({displayedFeed.length})</h2>
            <button
              onClick={() => setFilterMyGroup(!filterMyGroup)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                filterMyGroup ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {filterMyGroup ? `${user.group}만 보는 중` : "전체 보기"}
            </button>
          </div>

          {displayedFeed.length === 0 ? (
            <p className="py-16 text-center text-xs text-slate-400">아직 등록된 묵상이 없습니다. 첫 번째로 나눠보세요!</p>
          ) : (
            <div className="space-y-3">
              {displayedFeed.map((item) => {
                const isLiked = likedIds.includes(item.id);
                const itemComments = commentsByReflection[item.id] || [];
                const isCommentsOpen = openCommentsIds.includes(item.id);

                return (
                  <div key={item.id} className="space-y-2.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {item.group_name}
                        </span>
                        <span className="text-sm font-bold text-slate-900">{item.author_name}</span>
                        {birthdayNames.includes(item.author_name.trim()) && (
                        <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[11px] font-bold text-pink-600 ring-1 ring-pink-200">
                        🙋오늘 생일🎂
                       </span>
                       )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-400">{formatTime(item.created_at)}</span>
                        {((item.author_name === user.name && item.group_name === user.group) || canManageAll || (isLeader && item.group_name === user.group)) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReflection(item.id)}
                            title="묵상 삭제"
                            className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {item.highlight && (
                      <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs italic text-slate-600">"{item.highlight}"</p>
                    )}

                    <p className="text-sm leading-relaxed text-slate-800">{item.content}</p>

                    {/* 아멘 & 댓글 버튼 줄 */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => toggleAmen(item)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                          isLiked ? "bg-rose-50 text-rose-600" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${isLiked ? "fill-rose-500 text-rose-500" : ""}`} />
                        아멘 {item.amen_count}
                      </button>

                      <button
                        onClick={() => toggleCommentBox(item.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                          isCommentsOpen
                            ? "bg-slate-100 text-slate-700"
                            : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        댓글 {itemComments.length}
                      </button>
                    </div>

                    {/* 댓글 목록 및 입력창 (댓글이 있거나 댓글 버튼을 눌렀을 때 표시) */}
                    {isCommentsOpen && (
                      <div className="mt-2 space-y-2 border-t border-slate-100 pt-2.5">
                        {itemComments.map((c) => {
                          const canDelete =
                            (c.author_name === user.name && c.group_name === user.group) || canManageAll || (isLeader && c.group_name === user.group);
                          return (
                            <div
                              key={c.id}
                              className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-slate-800">
                                    {c.group_name} · {c.author_name}
                                  </span>
                                  {birthdayNames.includes(c.author_name.trim()) && (
  <span className="rounded-full bg-pink-50 px-1.5 py-0.5 text-[10px] font-bold text-pink-600 ring-1 ring-pink-200">
                        🙋오늘 생일🎂
  </span>
)}
                                  <span className="text-[10px] text-slate-400">{formatTime(c.created_at)}</span>
                                </div>
                                <p className="leading-relaxed text-slate-700">{c.content}</p>
                              </div>
                              {canDelete && (
                                <button
                                  onClick={() => handleDeleteComment(item.id, c.id)}
                                  title="댓글 삭제"
                                  className="p-1 text-slate-400 hover:text-rose-500"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}

                        {/* 댓글 입력 폼 */}
                        <div className="flex items-center gap-1.5 pt-1">
                          <input
                            type="text"
                            placeholder="따뜻한 격려의 댓글을 남겨보세요..."
                            value={commentInputs[item.id] || ""}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                                e.preventDefault();
                                handleAddComment(item.id);
                              }
                            }}
                            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddComment(item.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })} 
            </div>
          )}
        </main>
      )}

      {activeTab === "my" && (
        <main className="flex-1 space-y-5 px-5 py-6">
          {/* 상단 누적 묵상 카드 */}
          <div className="rounded-3xl bg-slate-900 p-6 text-white shadow-sm">
            <p className="text-xs text-slate-300">
              {user.group} {user.name}님의 누적 묵상
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tight">{myHistoryDates.length}일</span>
              <span className="text-xs text-slate-300">말씀과 동행 중 🔥</span>
            </div>
          </div>

          {/* 묵상 완료한 날짜 헤더 + 캘린더/리스트 전환 버튼 */}
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">묵상 완료한 날짜</h2>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setHistoryViewMode("calendar")}
                title="캘린더형 보기"
                className={`flex items-center justify-center rounded-lg p-1.5 transition ${
                  historyViewMode === "calendar"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <Calendar className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setHistoryViewMode("list")}
                title="리스트형 보기"
                className={`flex items-center justify-center rounded-lg p-1.5 transition ${
                  historyViewMode === "list"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          {historyViewMode === "calendar" ? (
            /* 캘린더형 보기 */
            (() => {
              const year = calendarMonth.getFullYear();
              const month = calendarMonth.getMonth();
              const firstDayOfWeek = new Date(year, month, 1).getDay();
              const daysInMonth = new Date(year, month + 1, 0).getDate();
              const dayLabels = ["주일", "월", "화", "수", "목", "금", "토"];

              const cells: (number | null)[] = [];
              for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
              for (let d = 1; d <= daysInMonth; d++) cells.push(d);

              return (
                <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs">
                  {/* 월 이동 네비게이션 */}
                  <div className="mb-4 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      title="이전 달"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-sm font-bold text-slate-900">
                      {year}년 {month + 1}월
                    </span>
                    <button
                      type="button"
                      onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      title="다음 달"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* 요일 헤더 */}
                  <div className="mb-2 grid grid-cols-7 text-center">
                    {dayLabels.map((label, idx) => (
                      <span
                        key={label}
                        className={`text-[11px] font-semibold ${
                          idx === 0 ? "text-rose-500" : idx === 6 ? "text-blue-500" : "text-slate-400"
                        }`}
                      >
                        {label}
                      </span>
                    ))}
                  </div>

                  {/* 날짜 그리드 */}
                  <div className="grid grid-cols-7 gap-y-1.5 text-center">
                    {cells.map((day, idx) => {
                      if (!day) return <div key={`empty-${idx}`} className="h-12" />;

                      const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                      const isCompleted = myHistoryDates.includes(dateKey);
                      const isSelected = selectedHistoryDate === dateKey;
                      const isToday = dateKey === todayDate;

                      return (
                        <button
                          key={dateKey}
                          type="button"
                          disabled={!isCompleted}
                          onClick={() =>
                            setSelectedHistoryDate((prev) => (prev === dateKey ? null : dateKey))
                          }
                          className={`flex h-12 flex-col items-center justify-center rounded-xl transition ${
                            isSelected
                              ? "bg-slate-900 text-white shadow-xs"
                              : isCompleted
                              ? "cursor-pointer bg-amber-50/90 ring-1 ring-amber-200/80 hover:bg-amber-100"
                              : isToday
                              ? "bg-slate-100"
                              : "cursor-default"
                          }`}
                        >
                          <span className="h-4 text-xs leading-none">{isCompleted ? "🔥" : ""}</span>
                          <span
                            className={`mt-0.5 text-xs ${
                              isSelected
                                ? "font-bold text-white"
                                : isCompleted
                                ? "font-bold text-slate-900"
                                : isToday
                                ? "font-bold text-slate-800"
                                : "font-medium text-slate-500"
                            }`}
                          >
                            {day}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()
          ) : (
            /* 리스트형 보기 (날짜 + 요일 표시 + 클릭 시 묵상 보기) */
            <div className="space-y-2.5">
              {myHistoryDates.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-xs text-slate-400">
                  아직 완료한 묵상 기록이 없습니다.
                </p>
              ) : (
                myHistoryDates.map((d) => {
                  const isSelected = selectedHistoryDate === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedHistoryDate((prev) => (prev === d ? null : d))}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition ${
                        isSelected
                          ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                          : "border-slate-100 bg-white text-slate-800 shadow-2xs hover:border-slate-300"
                      }`}
                    >
                      <span className="text-sm font-semibold">{formatDateWithDay(d)}</span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          isSelected ? "text-amber-300" : "text-emerald-600"
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        완료
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {/* 선택한 날짜의 내 묵상 상세 내용 카드 */}
          {selectedHistoryDate && myHistoryMap[selectedHistoryDate] && (
            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  {formatDateWithDay(selectedHistoryDate)} 나의 묵상
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedHistoryDate(null)}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  닫기
                </button>
              </div>

              {myHistoryMap[selectedHistoryDate].highlight && (
                <p className="rounded-xl bg-amber-50/70 px-3 py-2 text-xs italic text-slate-700">
                  "{myHistoryMap[selectedHistoryDate].highlight}"
                </p>
              )}

              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
                {myHistoryMap[selectedHistoryDate].content}
              </p>
            </div>
          )}
        </main>
      )}

      {activeTab === "admin" && isPastor && (
        <main className="flex-1 space-y-4 px-5 py-6">
          <h2 className="text-base font-bold text-slate-900"> QT 본문 등록</h2>
          <form onSubmit={handleAdminSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">날짜</label>
              <div className="relative flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900">
                <span>{formatDateWithDay(adminDate)}</span>
                <Calendar className="h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  value={adminDate}
                  onChange={(e) => {
                    if (e.target.value) setAdminDate(e.target.value);
                  }}
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">QT 제목</label>
              <input
                type="text"
                placeholder="예: 광야에서 길을 내시는 하나님"
                value={adminTitle}
                onChange={(e) => setAdminTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">성경 본문 위치</label>
              <input
                type="text"
                placeholder="예: 이사야 43:18-21"
                value={adminPassage}
                onChange={(e) => setAdminPassage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                성경 구절 (한 줄에 한 절씩, 절 번호 띄어쓰기 후 본문)
              </label>
              <textarea
                rows={5}
                placeholder={"18 너희는 이전 일을 기억하지 말며...\n19 보라 내가 새 일을 행하리니..."}
                value={adminVersesRaw}
                onChange={(e) => setAdminVersesRaw(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">묵상 질문 (한 줄에 한 질문씩)</label>
              <textarea
                rows={3}
                placeholder={"오늘 나에게 주시는 하나님의 약속은 무엇인가요?\n삶에 적용할 한 가지는 무엇인가요?"}
                value={adminQuestionsRaw}
                onChange={(e) => setAdminQuestionsRaw(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed"
              />
            </div>

            {adminMsg && <p className="text-xs font-semibold text-emerald-600">{adminMsg}</p>}

            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              QT 본문 저장하기
            </button>
          </form>
        </main>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-10 mx-auto flex max-w-md border-t border-slate-100 bg-white/95 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] backdrop-blur">
        <button
          onClick={() => setActiveTab("qt")}
          className={`flex flex-1 flex-col items-center gap-1 text-[11px] font-medium ${
            activeTab === "qt" ? "text-slate-900" : "text-slate-400"
          }`}
        >
          <BookOpen className="h-5 w-5" />
          오늘의 QT
        </button>
        <button
          onClick={() => setActiveTab("feed")}
          className={`flex flex-1 flex-col items-center gap-1 text-[11px] font-medium ${
            activeTab === "feed" ? "text-slate-900" : "text-slate-400"
          }`}
        >
          <Users className="h-5 w-5" />
          묵상 나눔
        </button>
        <button
          onClick={() => setActiveTab("my")}
          className={`flex flex-1 flex-col items-center gap-1 text-[11px] font-medium ${
            activeTab === "my" ? "text-slate-900" : "text-slate-400"
          }`}
        >
          <User className="h-5 w-5" />
          내 기록
        </button>
        {isPastor && (
          <button
            onClick={() => setActiveTab("admin")}
            className={`flex flex-1 flex-col items-center gap-1 text-[11px] font-medium ${
              activeTab === "admin" ? "text-slate-900" : "text-slate-400"
            }`}
          >
            <PlusCircle className="h-5 w-5" />
            말씀 등록
          </button>
        )}
      </nav>
      {/* 오른쪽 아래 '오늘' 플로팅 버튼 ('오늘의 QT', '묵상 나눔' 탭 + 과거 날짜일 때만 표시) */}
      {(activeTab === "qt" || activeTab === "feed") && selectedDate !== todayDate && (
        <div className="pointer-events-none sticky bottom-20 z-30 flex justify-end px-4">
          <button
            type="button"
            onClick={() => setSelectedDate(todayDate)}
            className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-amber-500/30 transition hover:bg-amber-600 active:scale-95"
          >
            <span>오늘</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {/* 비밀번호 변경 모달 */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-5 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">비밀번호 변경</h3>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">현재 비밀번호</label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  placeholder="현재 비밀번호 입력"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">새 비밀번호</label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="새 비밀번호 (4자리 이상)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">새 비밀번호 확인</label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value)}
                  placeholder="새 비밀번호 한 번 더 입력"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={isChangingPin}
                className="mt-2 flex w-full items-center justify-center rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                {isChangingPin ? <Loader2 className="h-4 w-4 animate-spin" /> : "비밀번호 변경하기"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 홈 화면에 앱 추가(PWA) 안내 모달 */}
      {showInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-5 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">홈 화면에 앱 추가하기</h3>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs leading-relaxed text-slate-600">
              <div className="rounded-2xl bg-slate-50 p-3.5">
                <p className="mb-1 font-bold text-slate-900">🍎 아이폰 (Safari / Chrome)</p>
                <p>1. <strong>Safari</strong> 또는 <strong>Chrome</strong>으로 접속합니다. (카카오톡 내 브라우저 불가)</p>
                <p>2. <strong>공유 버튼(□↑)</strong>을 누릅니다. (Safari는 하단, Chrome은 우측 상단)</p>
                <p>3. 아래로 내려 <strong>[홈 화면에 추가]</strong>를 선택합니다.</p>
              </div>

              <div className="rounded-2xl bg-slate-50 p-3.5">
                <p className="mb-1 font-bold text-slate-900">🤖 갤럭시 / 안드로이드 (Chrome)</p>
                <p>1. <strong>Chrome</strong> 또는 삼성 인터넷으로 접속합니다.</p>
                <p>2. 우측 상단(또는 하단) <strong>메뉴(⋮)</strong>를 누릅니다.</p>
                <p>3. <strong>[홈 화면에 추가]</strong> 또는 <strong>[앱 설치]</strong>를 누릅니다.</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowInstallModal(false)}
              className="mt-5 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              확인
            </button>
          </div>
        </div>
      )}
      {/* 오류 신고 및 문의 모달 */}
      {showInquiryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-5 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">오류 신고 및 문의</h3>
              <button
                type="button"
                onClick={() => setShowInquiryModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
              <p>
                오류 신고와 기능 문의는{" "}
                <strong className="font-bold text-slate-900">김강현 / 010-9631-0429</strong>
                로 연락주시면 감사하겠습니다!
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowInquiryModal(false)}
              className="mt-5 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              확인
            </button>
          </div>
        </div>
      )}

      {/* 청년부 가족 살펴보기 모달 (전체 공개: 이름·셀만 표시) */}
      {showFamilyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-xs">
          <div className="flex max-h-[82vh] w-full max-w-md flex-col rounded-3xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">청년부 가족 살펴보기</h3>
                <p className="text-[11px] text-slate-400">
                  함께 말씀을 나누는 송정 청년부 {familyList.length}명의 가족입니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFamilyModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 검색창 */}
            <input
              type="text"
              placeholder="이름 또는 셀로 검색 (예: 홍길동 or 김지우셀)"
              value={familySearch}
              onChange={(e) => setFamilySearch(e.target.value)}
              className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
            />

            {/* 명단 리스트 (소속 셀 · 이름만 표시) */}
            <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
              {isLoadingFamily ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                </div>
              ) : (
                familyList
                  .filter(
                    (m) =>
                      !familySearch.trim() ||
                      m.name?.includes(familySearch.trim()) ||
                      m.group_name?.includes(familySearch.trim())
                  )
                  .map((m, idx) => (
                    <div
                      key={`${m.group_name}-${m.name}-${idx}`}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <span className="text-sm font-bold text-slate-900">{m.name}</span>
                      <span className="rounded-md bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                        {m.group_name}
                      </span>
                    </div>
                  ))
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowFamilyModal(false)}
              className="mt-3 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* 관리자 전용: 묵상 출석 통계 & 엑셀 다운로드 모달 */}
      {showStatsModal && canAccessAdminMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">묵상 출석 통계</h3>
                <p className="text-[11px] text-slate-400">하루 여러 번 작성해도 1일 출석으로 집계됩니다.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowStatsModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 기간 선택 & 엑셀 다운로드 버튼 줄 */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="month"
                  value={statsMonth === "ALL" ? "" : statsMonth}
                  onChange={(e) => setStatsMonth(e.target.value || "ALL")}
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setStatsMonth("ALL")}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    statsMonth === "ALL"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  전체 누적
                </button>
              </div>

              <button
                type="button"
                onClick={handleDownloadStatsCSV}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                엑셀(CSV)
              </button>
            </div>

            {/* 출석 순위 미리보기 표 */}
            <div className="flex-1 overflow-y-auto rounded-2xl border border-slate-100">
              {isLoadingStats ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                </div>
              ) : attendanceStats.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-400">집계된 묵상 기록이 없습니다.</p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">순위</th>
                      <th className="px-3 py-2.5">소속</th>
                      <th className="px-3 py-2.5">이름</th>
                      <th className="px-3 py-2.5 text-right">
                        {statsMonth === "ALL" ? "기간 출석" : `${statsMonth.slice(5)}월 출석`}
                      </th>
                      <th className="px-3 py-2.5 text-right">총 누적</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendanceStats.map((row, idx) => (
                      <tr key={`${row.group_name}-${row.author_name}`} className="hover:bg-slate-50/60">
                        <td className="px-3 py-2.5 font-bold text-slate-500">{idx + 1}</td>
                        <td className="px-3 py-2.5 text-slate-600">{row.group_name}</td>
                        <td className="px-3 py-2.5 font-bold text-slate-900">{row.author_name}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-amber-600">{row.monthCount}일</td>
                        <td className="px-3 py-2.5 text-right font-semibold text-slate-700">{row.totalCount}일</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowStatsModal(false)}
              className="mt-4 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              닫기
            </button>
          </div>
        </div>
      )}
      {/* 관리자 전용: 인원 및 알림 관리 모달 */}
      {showMembersModal && canAccessAdminMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-xs">
          <div className="flex max-h-[88vh] w-full max-w-md flex-col rounded-3xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isLeader ? `${user.group} 관리` : "인원 · 알림 · 출석 관리"}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {isLeader
                    ? `${user.group} 셀원의 정보와 묵상 출석을 한곳에서 관리합니다.`
                    : `총 ${membersList.length}명 · 이름·셀 변경 시 알림 구독 정보도 함께 반영됩니다.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowMembersModal(false);
                  setEditingMemberId(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 탭 전환: 인원·알림 / 출석 통계 */}
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMembersModalTab("members")}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  membersModalTab === "members"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                인원 · 알림
              </button>
              <button
                type="button"
                onClick={() => setMembersModalTab("stats")}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  membersModalTab === "stats"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                출석 통계
              </button>
            </div>

            {membersModalTab === "members" ? (
              <>
                {/* 검색창 */}
                <input
                  type="text"
                  placeholder="이름 또는 셀로 검색 (예: 홍길동 or 000셀)"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
            />

            {/* 인원 목록 */}
            <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
              {isLoadingMembers ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                </div>
              ) : (
                membersList
                  .filter((m) => {
                    if (isLeader && user && m.group_name !== user.group) return false;
                    return (
                      !memberSearch.trim() ||
                      m.name?.includes(memberSearch.trim()) ||
                      m.group_name?.includes(memberSearch.trim())
                    );
                  })
                  .map((m) => {
                    const sub = memberSubsMap[m.name];
                    const isEditing = editingMemberId === m.id;

                    return (
                      <div
                        key={m.id}
                        className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3"
                      >
                        {!isEditing ? (
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                                  {m.group_name}
                                </span>
                                <span className="text-sm font-bold text-slate-900">{m.name}</span>
                                {m.role && m.role !== "member" && (
                                  <span
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${getRoleBadgeClass(m.role)}`}
                                  >
                                    {getRoleLabel(m.role)}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 truncate text-[11px] text-slate-500">
                                {m.phone || "전화번호 없음"} · {m.birth_date || "생일 없음"}
                              </p>
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {sub
                                  ? `알림 구독 중 (QT:${sub.notify_daily_qt ? "O" : "X"} / 댓글:${sub.notify_comment ? "O" : "X"} / 셀:${sub.notify_my_group ? "O" : "X"} / 전체:${sub.notify_all_reflections ? "O" : "X"})`
                                  : "알림 미구독"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => startEditMember(m)}
                              className="shrink-0 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                            >
                              수정
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="grid grid-cols-3 gap-2">
                              <div className="col-span-2">
                                <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                  이름
                                </label>
                                <input
                                  type="text"
                                  value={memberForm.name}
                                  onChange={(e) =>
                                    setMemberForm((prev) => ({ ...prev, name: e.target.value }))
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                />
                              </div>
                              <div>
                                <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                  소속 셀
                                </label>
                                <select
                                  value={memberForm.group_name}
                                  disabled={isLeader}
                                  onChange={(e) =>
                                    setMemberForm((prev) => ({
                                      ...prev,
                                      group_name: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs disabled:bg-slate-100 disabled:text-slate-400"
                                >
                                  {GROUP_OPTIONS.map((g) => (
                                  <option key={g} value={g}>
                                 {g}
                                  </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                  전화번호
                                </label>
                                <input
                                  type="tel"
                                  inputMode="numeric"
                                  maxLength={13}
                                  value={memberForm.phone}
                                  onChange={(e) =>
                                    setMemberForm((prev) => ({
                                      ...prev,
                                      phone: formatPhoneNumber(e.target.value, prev.phone),
                                    }))
                                  }
                                  placeholder="010-0000-0000"
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                />
                              </div>
                              <div>
                                <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                  생년월일
                                </label>
                                <input
                                  type="date"
                                  value={memberForm.birth_date}
                                  onChange={(e) =>
                                    setMemberForm((prev) => ({
                                      ...prev,
                                      birth_date: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                등급
                              </label>
                              <select
                                value={memberForm.role}
                                onChange={(e) =>
                                  setMemberForm((prev) => ({
                                    ...prev,
                                    role: e.target.value as UserRole,
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                              >
                                {(canManageAll
                                  ? ROLE_OPTIONS
                                  : ROLE_OPTIONS.filter(
                                      (r) => r.value === "leader" || r.value === "member"
                                    )
                                ).map((r) => (
                                  <option key={r.value} value={r.value}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* 알림 설정 (구독 정보가 있을 때만 수정 가능) */}
                            {sub ? (
                              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-2.5 ring-1 ring-slate-200">
                                {[
                                  { key: "notify_daily_qt", label: "매일 QT 알림" },
                                  { key: "notify_comment", label: "댓글 알림" },
                                  { key: "notify_my_group", label: "내 셀원 알림" },
                                  { key: "notify_all_reflections", label: "전체 묵상 알림" },
                                ].map((item) => (
                                  <label
                                    key={item.key}
                                    className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={
                                        memberForm[
                                          item.key as keyof typeof memberForm
                                        ] as boolean
                                      }
                                      onChange={(e) =>
                                        setMemberForm((prev) => ({
                                          ...prev,
                                          [item.key]: e.target.checked,
                                        }))
                                      }
                                      className="h-3.5 w-3.5 accent-slate-900"
                                    />
                                    {item.label}
                                  </label>
                                ))}
                              </div>
                            ) : (
                              <p className="rounded-lg bg-white px-2.5 py-1.5 text-[10px] text-slate-400 ring-1 ring-slate-200">
                                아직 기기에서 알림을 켜지 않은 회원입니다.
                              </p>
                            )}

                            <div className="flex items-center justify-between pt-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteMember(m)}
                                className="rounded-lg px-2 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                회원 삭제
                              </button>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingMemberId(null)}
                                  className="rounded-lg bg-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-300"
                                >
                                  취소
                                </button>
                                <button
                                  type="button"
                                  disabled={isSavingMember}
                                  onClick={() => handleSaveMember(m)}
                                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                                >
                                  {isSavingMember ? "저장 중..." : "저장"}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
              </>
            ) : (
              <>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="month"
                      value={statsMonth === "ALL" ? "" : statsMonth}
                      onChange={(e) => setStatsMonth(e.target.value || "ALL")}
                      className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setStatsMonth("ALL")}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                        statsMonth === "ALL"
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      전체 누적
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadStatsCSV}
                    className="flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    엑셀
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto rounded-2xl border border-slate-100">
                  {attendanceStats.length === 0 ? (
                    <p className="py-12 text-center text-xs text-slate-400">집계된 묵상 기록이 없습니다.</p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold text-slate-500">
                        <tr>
                          <th className="px-3 py-2.5">순위</th>
                          <th className="px-3 py-2.5">이름</th>
                          <th className="px-3 py-2.5 text-right">
                            {statsMonth === "ALL" ? "기간 출석" : `${statsMonth.slice(5)}월`}
                          </th>
                          <th className="px-3 py-2.5 text-right">총 누적</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {attendanceStats.map((row, idx) => (
                          <tr key={`${row.group_name}-${row.author_name}`}>
                            <td className="px-3 py-2.5 font-bold text-slate-500">{idx + 1}</td>
                            <td className="px-3 py-2.5 font-bold text-slate-900">{row.author_name}</td>
                            <td className="px-3 py-2.5 text-right font-bold text-amber-600">{row.monthCount}일</td>
                            <td className="px-3 py-2.5 text-right font-semibold text-slate-700">{row.totalCount}일</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setShowMembersModal(false);
                setEditingMemberId(null);
              }}
              className="mt-3 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              닫기
            </button>
          </div>
        </div>
      )}
      {/* 알림 설정 모달 */}
      {showNotiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-5 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">알림 설정</h3>
              <button
                type="button"
                onClick={() => setShowNotiModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {[
                { key: "notify_daily_qt", label: "매일 아침 QT 알림 🌅", desc: "오전 7시, 새 말씀이 올라오면 알려드려요!" },
                { key: "notify_comment", label: "댓글 알림 💬", desc: "내 묵상에 댓글이 달리면 알려드려요!" },
                { key: "notify_my_group", label: "내 셀원 묵상 알림 🙌", desc: `${user.group} 가족이 묵상을 올리면 알려드려요!` },
                { key: "notify_all_reflections", label: "전체 묵상 알림 💒", desc: "청년부 누구든 새 묵상을 올리면 알려드려요!" },
              ].map((item) => {
                const checked = notiPrefs[item.key as keyof typeof notiPrefs];
                return (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{item.label}</p>
                      <p className="text-[11px] text-slate-500">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setNotiPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="h-4 w-4 accent-slate-900"
                    />
                  </label>
                );
              })}
            </div>

            {!isSubscribed && (
              <p className="mt-3 text-[11px] leading-relaxed text-amber-700">
                * 아이폰은 Safari에서 <strong>[홈 화면에 추가]</strong> 후 열린 앱에서만 알림을 받을 수 있습니다.
              </p>
            )}

            <button
              type="button"
              onClick={handleSaveNotiSettings}
              disabled={isSavingNoti}
              className="mt-4 flex w-full items-center justify-center rounded-xl bg-slate-900 py-3 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {isSavingNoti ? <Loader2 className="h-4 w-4 animate-spin" /> : "알림 설정 저장하기"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}