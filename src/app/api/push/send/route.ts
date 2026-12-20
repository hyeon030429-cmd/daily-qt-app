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
    const { type, title, message, targetUserName, targetGroupName, actorName, actorGroup } = body;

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

    const targets = subs.filter((sub) => {
      if (sub.user_name === actorName && sub.group_name === actorGroup) return false;
      if (type === "new_reflection") {
        if (sub.notify_all_reflections) return true;
        if (sub.notify_my_group && sub.group_name === actorGroup) return true;
        return false;
      }
      return true;
    });

    const payload = JSON.stringify({ title, body: message, url: "/" });

    await Promise.allSettled(
      targets.map((sub) =>
        webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        )
      )
    );

    return NextResponse.json({ sent: targets.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}