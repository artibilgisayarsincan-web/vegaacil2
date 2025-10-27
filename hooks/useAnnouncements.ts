import { useState, useEffect } from "react";
import { apiRequest, supabase } from "../lib/supabase-client";
import type { Announcement } from "../App";
import { toast } from "sonner@2.0.3";

export function useAnnouncements() {
  const [announcements, setAnnouncements] = useState<
    Announcement[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load demo announcement data
      console.log("Loading demo announcement data...");
      const demoAnnouncements = [
        {
          id: "demo-1",
          title: "Sistem Bakım Bildirimi",
          content:
            "Bu Pazar gecesi 02:00-04:00 saatleri arasında sistem bakımı yapılacaktır. Bu süre içerisinde sisteme erişim sağlanamayabilir. Acil durumlar için lütfen güvenlik masasını arayın: (212) 555-0123.\n\nBakım sonrasında sistem yeni güvenlik güncellemeleri ile birlikte daha stabil çalışacaktır. Anlayışınız için teşekkür ederiz.",
          author: "Ali Yılmaz - Sistem Yöneticisi",
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
          isActive: true,
          priority: "high" as const,
        },
        {
          id: "demo-2",
          title: "🔥 Yangın Tatbikatı Duyurusu",
          content:
            "Bu Cuma saat 10:00'da tüm AVM'de yangın tahliye tatbikatı düzenlenecektir.\n\n⚠️ ÖNEMLİ BİLGİLER:\n• Tatbikat yaklaşık 30 dakika sürecek\n• Tüm personel belirlenen toplanma alanlarına gitmelidir\n• Müşterilere yardımcı olun ve panik yapmalarını engelleyin\n• Asansörleri kullanmayın, sadece merdivenleri kullanın\n\nTatbikat sorumluları: İtfaiye Ekibi ve Güvenlik Personeli",
          author: "Mehmet Kaya - Güvenlik Amiri",
          createdAt: new Date(
            Date.now() - 3 * 24 * 60 * 60 * 1000,
          ),
          isActive: true,
          priority: "urgent" as const,
        },
        {
          id: "demo-3",
          title: "Yeni Güvenlik Protokolü",
          content:
            "Tüm personelin dikkatine! 15 Mart tarihinden itibaren yeni güvenlik protokolü yürürlüğe girecektir.\n\n📋 Yeni kurallar:\n• Tüm acil durum bildirimlerinde fotoğraf eklenmesi zorunlu\n• Kritik olaylar için 5 dakika içinde ilk müdahale\n• Vardiya değişimlerinde durum raporu hazırlanması\n\nDetaylı bilgi için insan kaynakları departmanı ile iletişime geçin.",
          author: "Ayşe Demir - İşletme Müdürü",
          createdAt: new Date(
            Date.now() - 1 * 24 * 60 * 60 * 1000,
          ),
          isActive: true,
          priority: "normal" as const,
        },
        {
          id: "demo-4",
          title: "📱 Mobil Uygulama Güncellendi",
          content:
            "AVM Acil Durum mobil uygulaması yeni özelliklerle güncellendi!\n\n✨ Yenilikler:\n• Push notification desteği\n• Daha hızlı fotoğraf yükleme\n• Gelişmiş konum belirleme\n• Dark mode desteği\n\nUygulama mağazasından güncelleştirmeyi indirin.",
          author: "IT Departmanı",
          createdAt: new Date(
            Date.now() - 5 * 24 * 60 * 60 * 1000,
          ),
          isActive: true,
          priority: "normal" as const,
        },
      ];

      setAnnouncements(demoAnnouncements);
      console.log(
        `Loaded ${demoAnnouncements.length} demo announcements`,
      );
    } catch (err) {
      console.error("Error loading demo announcements:", err);
      setError("Demo duyurular yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  const addAnnouncement = async (
    announcementData: Omit<Announcement, "id" | "createdAt">,
  ) => {
    try {
      const newAnnouncement: Announcement = {
        ...announcementData,
        id: `local-${Date.now()}`,
        createdAt: new Date(),
      };

      setAnnouncements((prev) => [newAnnouncement, ...prev]);

      // Store in localStorage
      const storedAnnouncements = JSON.parse(
        localStorage.getItem("avm_announcements") || "[]",
      );
      storedAnnouncements.unshift(newAnnouncement);
      localStorage.setItem(
        "avm_announcements",
        JSON.stringify(storedAnnouncements.slice(0, 20)),
      ); // Keep last 20

      toast.success("Duyuru başarıyla eklendi! (Lokal)");
      return newAnnouncement;
    } catch (err) {
      console.error("Error adding announcement:", err);
      toast.error(
        "Duyuru eklenemedi: " +
          (err instanceof Error
            ? err.message
            : "Unknown error"),
      );
      throw err;
    }
  };

  const updateAnnouncement = async (
    id: string,
    updates: Partial<Announcement>,
  ) => {
    try {
      setAnnouncements((prev) =>
        prev.map((announcement) =>
          announcement.id === id
            ? { ...announcement, ...updates }
            : announcement,
        ),
      );

      // Update in localStorage
      const storedAnnouncements = JSON.parse(
        localStorage.getItem("avm_announcements") || "[]",
      );
      const updatedStored = storedAnnouncements.map(
        (announcement: Announcement) =>
          announcement.id === id
            ? { ...announcement, ...updates }
            : announcement,
      );
      localStorage.setItem(
        "avm_announcements",
        JSON.stringify(updatedStored),
      );

      toast.success("Duyuru güncellendi (Lokal)");
    } catch (err) {
      console.error("Error updating announcement:", err);
      toast.error(
        "Duyuru güncellenemedi: " +
          (err instanceof Error
            ? err.message
            : "Unknown error"),
      );
      throw err;
    }
  };

  const deleteAnnouncement = async (id: string) => {
    try {
      setAnnouncements((prev) =>
        prev.filter((announcement) => announcement.id !== id),
      );

      // Remove from localStorage
      const storedAnnouncements = JSON.parse(
        localStorage.getItem("avm_announcements") || "[]",
      );
      const filteredAnnouncements = storedAnnouncements.filter(
        (announcement: Announcement) => announcement.id !== id,
      );
      localStorage.setItem(
        "avm_announcements",
        JSON.stringify(filteredAnnouncements),
      );

      toast.success("Duyuru silindi (Lokal)");
    } catch (err) {
      console.error("Error deleting announcement:", err);
      toast.error(
        "Duyuru silinemedi: " +
          (err instanceof Error
            ? err.message
            : "Unknown error"),
      );
      throw err;
    }
  };

  useEffect(() => {
    // Load announcements with localStorage persistence
    const loadAnnouncements = async () => {
      // Check if we have stored announcements first
      const storedAnnouncements = localStorage.getItem(
        "avm_announcements",
      );
      if (storedAnnouncements) {
        try {
          const parsed = JSON.parse(storedAnnouncements);
          const transformedStored = parsed.map(
            (announcement: any) => ({
              ...announcement,
              createdAt: new Date(announcement.createdAt),
            }),
          );
          setAnnouncements((prev) => [
            ...transformedStored,
            ...prev,
          ]);
          console.log(
            `Loaded ${transformedStored.length} announcements from localStorage`,
          );
        } catch (error) {
          console.error(
            "Error loading stored announcements:",
            error,
          );
        }
      }

      // Then load demo data
      await fetchAnnouncements();
    };

    loadAnnouncements();
  }, []);

  return {
    announcements,
    loading,
    error,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    refetch: fetchAnnouncements,
  };
}