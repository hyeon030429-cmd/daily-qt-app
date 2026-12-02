"use client";

import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Users,
  User,
  CheckCircle2,
  Heart,
  Sparkles,
  Lock,
  LogOut,
  PlusCircle,
  Loader2,
  ArrowLeft,
  MessageCircle,
  Send,
  Trash2,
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

export default function DailyQTApp() {
  const getTodayDate = () => {
    const now = new Date();
    const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
    return kst.toISOString().split("T")[0];
  };

  const [todayDate, setTodayDate] = useState<string>(getTodayDate());

  const [user, setUser] = useState<{ name: string; group: string; isAdmin?: boolean } | null>(null);
  const [isSignUpMode, setIsSignUpMode] = useState(false);

  const [inviteCode, setInviteCode] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [groupInput, setGroupInput] = useState("1셀");
  const [pinInput, setPinInput] = useState("");
  const [pinConfirmInput, setPinConfirmInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<"qt" | "feed" | "my" | "admin">("qt");
  const [todayQT, setTodayQT] = useState<DailyQT | null>(null);
  const [isLoadingQT, setIsLoadingQT] = useState(true);
  const [selectedVerse, setSelectedVerse] = useState<string>("");
  const [myReflection, setMyReflection] = useState("");
  const [isPosting, setIsPosting] = useState(false);

  const [feedList, setFeedList] = useState<Reflection[]>([]);
  const [likedIds, setLikedIds] = useState<number[]>([]);
  const [filterMyGroup, setFilterMyGroup] = useState(false);
  const [myHistoryDates, setMyHistoryDates] = useState<string[]>([]);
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
      setUser(JSON.parse(savedUser));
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
  }, [user, todayDate]);

  const fetchQTAndFeed = async () => {
    setIsLoadingQT(true);
    let { data: qtData } = await supabase
      .from("daily_qts")
      .select("*")
      .eq("qt_date", todayDate)
      .maybeSingle();

    if (!qtData) {
      const { data: latestQT } = await supabase
        .from("daily_qts")
        .select("*")
        .order("qt_date", { ascending: false })
        .limit(1)
        .maybeSingle();
      qtData = latestQT;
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
    }
    setIsLoadingQT(false);
  };

  const fetchMyHistory = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("reflections")
      .select("qt_date")
      .eq("author_name", user.name)
      .eq("group_name", user.group);

    if (data) {
      const uniqueDates = Array.from(new Set(data.map((d) => d.qt_date)));
      setMyHistoryDates(uniqueDates);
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

    const userObj = { name: existingUser.name, group: existingUser.group_name, isAdmin: Boolean(existingUser.is_admin) };
    localStorage.setItem("qt_user", JSON.stringify(userObj));
    setUser(userObj);
    setIsLoggingIn(false);
  };

  // 회원가입 처리 (신규 가입자 전용)
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inviteCode.trim().toLowerCase() !== "grace2026") {
      setLoginError("교회 초대 코드가 올바르지 않습니다.");
      return;
    }
    if (!nameInput.trim()) {
      setLoginError("이름을 입력해주세요.");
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
    });

    if (insertError) {
      setLoginError("회원가입 중 오류가 발생했습니다: " + insertError.message);
      setIsLoggingIn(false);
      return;
    }

    const userObj = { name: cleanName, group: groupInput, isAdmin: false };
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
                  {["1셀", "2셀", "3셀", "4셀", "5셀", "목회자", "간사"].map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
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

  return (
    <div className="flex flex-1 flex-col pb-20">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/90 px-5 py-3.5 backdrop-blur">
        <div>
          <span className="text-[11px] font-medium text-slate-400">{todayQT?.qt_date || todayDate}</span>
          <h1 className="text-base font-bold text-slate-900">송정 청년부 매일 QT</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            {user.group} · {user.name}
          </span>
          <button onClick={handleLogout} title="로그아웃" className="p-1 text-slate-400 hover:text-slate-600">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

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
                        className={`cursor-pointer rounded-lg p-1.5 text-sm leading-relaxed transition ${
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
                  placeholder="오늘 말씀을 통해 깨달은 점이나 기도 제목을 가볍게 나눠주세요..."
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
            <p className="py-16 text-center text-sm text-slate-400">등록된 QT 본문이 없습니다.</p>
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
                      </div>
                      <span className="text-[11px] text-slate-400">{formatTime(item.created_at)}</span>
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
                            (c.author_name === user.name && c.group_name === user.group) || Boolean(user.isAdmin);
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
          <div className="rounded-2xl bg-slate-900 p-5 text-white">
            <p className="text-xs text-slate-300">
              {user.group} {user.name}님의 누적 묵상
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold">{myHistoryDates.length}일</span>
              <span className="text-xs text-slate-400">말씀과 동행 중 🔥</span>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-slate-900">묵상 완료한 날짜</h3>
            {myHistoryDates.length === 0 ? (
              <p className="text-xs text-slate-400">오늘 첫 묵상을 남기면 출석이 기록됩니다.</p>
            ) : (
              <div className="space-y-2">
                {myHistoryDates.map((d) => (
                  <div key={d} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
                    <span className="text-sm font-medium text-slate-700">{d}</span>
                    <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" /> 완료
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      )}

      {activeTab === "admin" && user.isAdmin && (
        <main className="flex-1 space-y-4 px-5 py-6">
          <h2 className="text-base font-bold text-slate-900"> QT 본문 등록</h2>
          <form onSubmit={handleAdminSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">날짜</label>
              <input
                type="date"
                value={adminDate}
                onChange={(e) => setAdminDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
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

      <nav className="fixed bottom-0 left-0 right-0 mx-auto flex max-w-md border-t border-slate-100 bg-white/95 px-6 py-2.5 backdrop-blur">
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
        {user.isAdmin && (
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
    </div>
  );
}