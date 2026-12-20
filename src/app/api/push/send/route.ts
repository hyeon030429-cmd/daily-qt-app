import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req: Request) {
  try {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
    const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();

    if (!publicKey || !privateKey) {
      return NextResponse.json(
        { error: "VAPID keys are not configured" },
        { status: 500 }
      );
    }

    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:admin@example.com",
      publicKey,
      privateKey
    );

    const body = await req.json();
    const {
      type,
      title,
      message,
      targetUserName,
      targetGroupName,
      actorName,
      actorGroup,
    } = body;

    if (type === "daily_qt") {
      const authHeader = req.headers.get("authorization");
      const expected = `Bearer ${process.env.CRON_SECRET}`;
      if (!process.env.CRON_SECRET || authHeader !== expected) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    let query = supabase.from("push_subscriptions").select("*");

    if (type === "daily_qt") {
      query = query.eq("notify_daily_qt", true);
    } else if (type === "comment") {
      query = query
        .eq("notify_comment", true)
        .eq("user_name", targetUserName)
        .eq("group_name", targetGroupName);
    } else if (type === "new_reflection") {
      query = query.or("notify_all_reflections.eq.true,notify_my_group.eq.true");
    }

    const { data: subs, error } = await query;
    if (error || !subs) return NextResponse.json({ sent: 0 });

    // 같은 기기(endpoint) 중복 발송 방지용
    const seenEndpoints = new Set<string>();
    const sendTasks: Promise<any>[] = [];

    for (const sub of subs) {
      if (sub.user_name === actorName && sub.group_name === actorGroup) continue;
      if (seenEndpoints.has(sub.endpoint)) continue;

      let pushTitle = title;
      let pushBody = message;

      if (type === "new_reflection") {
        const isSameGroup = sub.group_name === actorGroup;

        if (isSameGroup && sub.notify_my_group) {
          // 1순위: 셀원 알림 (겹치면 이것 하나만 발송)
          pushTitle = `우리 셀 새 묵상 ✍️`;
          pushBody = message || `${actorGroup} ${actorName}님이 묵상을 나누었습니다.`;
        } else if (sub.notify_all_reflections) {
          // 2순위: 전체 알림 (셀원 알림 대상이 아닐 때만 발송)
          pushTitle = title || `새 묵상 글이 올라왔어요 ✍️`;
          pushBody = message || `청년부 가족이 묵상을 나누었습니다. 소중한 묵상을 함께해보세요!`;
        } else {
          continue;
        }
      }

      seenEndpoints.add(sub.endpoint);
      const payload = JSON.stringify({ title: pushTitle, body: pushBody, url: "/" });

      sendTasks.push(
        webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        )
      );
    }

    await Promise.allSettled(sendTasks);

    return NextResponse.json({ sent: sendTasks.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}