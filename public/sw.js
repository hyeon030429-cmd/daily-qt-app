self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "송정 청년부 매일 QT";
  const options = {
    body: data.body || "새로운 알림이 도착했습니다.",
    icon: "/icon-192x192.png", // public 폴더의 아이콘 파일명과 맞춰주세요
    badge: "/icon-192x192.png",
    data: { url: data.url || "/" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/";
  event.waitUntil(clients.openWindow(targetUrl));
});