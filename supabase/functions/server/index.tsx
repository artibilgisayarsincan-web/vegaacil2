import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Supabase client for server operations
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Enable logger
app.use('*', logger(console.log));

// Add error handling middleware
app.onError((err, c) => {
  console.error('Server error:', err);
  return c.json({ 
    error: 'Internal server error', 
    message: err.message,
    timestamp: new Date().toISOString()
  }, 500);
});

// Enable CORS for all routes and methods
app.use(
  "*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization", "x-client-info", "apikey"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "HEAD"],
    exposeHeaders: ["Content-Length", "Content-Type"],
    maxAge: 86400,
    credentials: false,
  }),
);

// Initialize storage buckets on startup
const initializeStorage = async () => {
  try {
    const bucketName = 'make-a25d9934-incident-photos';
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    
    if (listError) {
      console.warn('Could not list buckets:', listError.message);
      return;
    }
    
    const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
    
    if (!bucketExists) {
      console.log('Creating storage bucket:', bucketName);
      const { error } = await supabase.storage.createBucket(bucketName, {
        public: false,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        fileSizeLimit: 5242880, // 5MB
      });
      
      if (error) {
        if (error.message.includes('already exists')) {
          console.log('Bucket already exists');
        } else {
          console.warn('Could not create bucket:', error.message);
        }
      } else {
        console.log('Bucket created successfully');
      }
    } else {
      console.log('Storage bucket already exists:', bucketName);
    }
  } catch (error) {
    console.warn('Storage initialization failed (non-critical):', error);
  }
};

// Initialize sample data
const initializeSampleData = async () => {
  try {
    // Check if we already have data
    const existingIncidents = await kv.getByPrefix('incident:');
    const existingUsers = await kv.getByPrefix('user:');
    const existingAnnouncements = await kv.getByPrefix('announcement:');
    const existingEscalationRules = await kv.getByPrefix('escalation_rule:');
    
    if (existingIncidents.length === 0) {
      console.log('Initializing sample incidents...');
      const sampleIncidents = [
        {
          id: '1',
          type: 'health',
          description: 'Yaşlı müşteri bayıldı',
          location: '2. Kat - Güney Kanadı - Café A önü',
          reporter: 'Temizlik Görevlisi - Ayşe K.',
          status: 'responding',
          timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          assignedTo: 'Sağlık Ekibi',
          priority: 'high'
        },
        {
          id: '2',
          type: 'security',
          description: 'Şüpheli paket terk edildi',
          location: 'Zemin Kat - Ana Giriş',
          reporter: 'Güvenlik - Mehmet A.',
          status: 'acknowledged',
          timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
          assignedTo: 'Güvenlik Ekibi',
          priority: 'critical'
        },
        {
          id: '3',
          type: 'cleaning',
          description: 'Tuvalet kağıdı bitti, temizlik malzemesi eksik',
          location: '1. Kat - Erkek Tuvaleti',
          reporter: 'Müşteri Hizmetleri - Zeynep T.',
          status: 'reported',
          timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
          priority: 'medium'
        }
      ];
      
      for (const incident of sampleIncidents) {
        await kv.set(`incident:${incident.id}`, incident);
      }
    }
    
    if (existingAnnouncements.length === 0) {
      console.log('Initializing sample announcements...');
      const sampleAnnouncements = [
        {
          id: '1',
          title: 'Sistem Bakım Bildirimi',
          content: 'Bu Pazar gecesi 02:00-04:00 saatleri arasında sistem bakımı yapılacaktır. Bu süre içerisinde sisteme erişim sağlanamayabilir. Acil durumlar için lütfen güvenlik masasını arayın: (212) 555-0123.\n\nBakım sonrasında sistem yeni güvenlik güncellemeleri ile birlikte daha stabil çalışacaktır. Anlayışınız için teşekkür ederiz.',
          author: 'Ali Yılmaz - Sistem Yöneticisi',
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          isActive: true,
          priority: 'high'
        },
        {
          id: '2',
          title: 'Yeni Güvenlik Protokolü',
          content: 'Tüm personelin dikkatine! 15 Mart tarihinden itibaren yeni güvenlik protokolü yürürlüğe girecektir.\n\n📋 Yeni kurallar:\n• Tüm acil durum bildirimlerinde fotoğraf eklenmesi zorunlu\n• Kritik olaylar için 5 dakika içinde ilk müdahale\n• Vardiya değişimlerinde durum raporu hazırlanması\n\nDetaylı bilgi için insan kaynakları departmanı ile iletişime geçin.',
          author: 'Ayşe Demir - İşletme Müdürü',
          createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          isActive: true,
          priority: 'normal'
        },
        {
          id: '3',
          title: '🔥 Yangın Tatbikatı Duyurusu',
          content: 'Bu Cuma saat 10:00\'da tüm AVM\'de yangın tahliye tatbikatı düzenlenecektir.\n\n⚠️ ÖNEMLİ BİLGİLER:\n• Tatbikat yaklaşık 30 dakika sürecek\n• Tüm personel belirlenen toplanma alanlarına gitmelidir\n• Müşterilere yardımcı olun ve panik yapmalarını engelleyin\n• Asansörleri kullanmayın, sadece merdivenleri kullanın\n\nTatbikat sorumluları: İtfaiye Ekibi ve Güvenlik Personeli',
          author: 'Mehmet Kaya - Güvenlik Amiri',
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          isActive: true,
          priority: 'urgent'
        }
      ];
      
      for (const announcement of sampleAnnouncements) {
        await kv.set(`announcement:${announcement.id}`, announcement);
      }
    }
    
    if (existingEscalationRules.length === 0) {
      console.log('Initializing sample escalation rules...');
      const sampleEscalationRules = [
        {
          id: 'rule_1',
          name: 'Critical Health Emergency Escalation',
          description: 'Escalate critical health emergencies to management after 5 minutes',
          incidentTypes: ['health'],
          incidentPriorities: ['critical'],
          timeThresholdMinutes: 5,
          escalationLevel: 0,
          action: 'notify_management',
          targetDepartments: ['Sağlık', 'İşletme'],
          isActive: true,
          priority: 1,
          createdAt: new Date().toISOString(),
          createdBy: 'system'
        },
        {
          id: 'rule_2',
          name: 'Fire Emergency Auto-Assignment',
          description: 'Auto-assign fire emergencies to available security personnel after 2 minutes',
          incidentTypes: ['fire'],
          incidentPriorities: ['high', 'critical'],
          timeThresholdMinutes: 2,
          escalationLevel: 0,
          action: 'auto_assign',
          targetDepartments: ['Güvenlik', 'Teknik'],
          isActive: true,
          priority: 2,
          createdAt: new Date().toISOString(),
          createdBy: 'system'
        },
        {
          id: 'rule_3',
          name: 'General High Priority Escalation',
          description: 'Escalate high priority incidents to supervisors after 15 minutes',
          incidentTypes: ['security', 'technical', 'health', 'fire'],
          incidentPriorities: ['high'],
          timeThresholdMinutes: 15,
          escalationLevel: 0,
          action: 'notify_supervisor',
          isActive: true,
          priority: 3,
          createdAt: new Date().toISOString(),
          createdBy: 'system'
        },
        {
          id: 'rule_4',
          name: 'Emergency Broadcast for Unresolved Critical',
          description: 'Send emergency broadcast for critical incidents unresolved after 10 minutes',
          incidentTypes: ['fire', 'health', 'security'],
          incidentPriorities: ['critical'],
          timeThresholdMinutes: 10,
          escalationLevel: 1,
          action: 'emergency_broadcast',
          isActive: true,
          priority: 1,
          createdAt: new Date().toISOString(),
          createdBy: 'system'
        },
        {
          id: 'rule_5',
          name: 'Medium Priority Department Notification',
          description: 'Notify department supervisors for medium priority incidents after 30 minutes',
          incidentTypes: ['cleaning', 'technical', 'other'],
          incidentPriorities: ['medium'],
          timeThresholdMinutes: 30,
          escalationLevel: 0,
          action: 'notify_supervisor',
          isActive: true,
          priority: 4,
          createdAt: new Date().toISOString(),
          createdBy: 'system'
        }
      ];
      
      for (const rule of sampleEscalationRules) {
        await kv.set(`escalation_rule:${rule.id}`, rule);
      }
    }
    
    console.log('Sample data initialization complete for demo system');
  } catch (error) {
    console.error('Error initializing sample data:', error);
  }
};

// Initialize on startup with error handling
Promise.all([
  initializeStorage().catch(err => console.warn('Storage init failed:', err)),
  initializeSampleData().catch(err => console.warn('Sample data init failed:', err))
]).then(() => {
  console.log('Server initialization completed');
}).catch(err => {
  console.error('Server initialization error:', err);
});

// Auth helper function
const requireAuth = async (request: Request) => {
  try {
    const accessToken = request.headers.get('Authorization')?.split(' ')[1];
    
    // Allow anonymous access for now since we're using the anon key
    if (!accessToken || accessToken === Deno.env.get('SUPABASE_ANON_KEY')) {
      return null; // Allow anonymous access for demo purposes
    }
    
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user?.id) {
      return null; // Allow request to continue for demo purposes
    }
    
    return user;
  } catch (error) {
    console.error('Auth error:', error);
    return null; // Allow request to continue for demo purposes
  }
};

// Health check endpoint
app.get("/make-server-a25d9934/health", (c) => {
  console.log('Health check requested');
  return c.json({ 
    status: "ok", 
    timestamp: new Date().toISOString(),
    server: "avm-emergency-system",
    version: "1.0.0"
  });
});

// Root endpoint for basic connectivity test
app.get("/make-server-a25d9934/", (c) => {
  return c.json({ 
    message: "AVM Emergency System API is running",
    status: "ok",
    timestamp: new Date().toISOString()
  });
});

// Get current user endpoint
app.get("/make-server-a25d9934/auth/me", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    if (!user) {
      return c.json({ error: 'Not authenticated' }, 401);
    }
    
    // Get user data from KV store
    const userData = await kv.get(`user:${user.id}`);
    if (!userData) {
      return c.json({ error: 'User data not found' }, 404);
    }
    
    return c.json({ user: userData });
    
  } catch (error) {
    console.error('Get current user error:', error);
    return c.json({ error: 'Server error while getting user data' }, 500);
  }
});

// Auth endpoints
app.post("/make-server-a25d9934/auth/signup", async (c) => {
  try {
    const body = await c.req.json();
    const { email, password, name, role, department } = body;
    
    // Create user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role, department },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });
    
    if (authError) {
      console.error('Auth signup error:', authError);
      return c.json({ error: authError.message }, 400);
    }
    
    // Store additional user data in KV store
    const userData = {
      id: authData.user.id,
      name,
      email,
      role,
      department,
      permissions: getRolePermissions(role),
      isActive: true,
      createdAt: new Date().toISOString(),
      kvkkConsent: false,
      requiresPasswordChange: true
    };
    
    await kv.set(`user:${authData.user.id}`, userData);
    
    return c.json({ 
      message: 'User created successfully',
      user: userData
    });
    
  } catch (error) {
    console.error('Signup error:', error);
    return c.json({ error: 'Internal server error during signup' }, 500);
  }
});

app.post("/make-server-a25d9934/auth/signin", async (c) => {
  try {
    const body = await c.req.json();
    const { email, password, kvkkAccepted } = body;
    
    console.log('Backend signin attempt for:', email);
    
    // Mock users for demo purposes (matching frontend)
    const mockUsers = [
      {
        id: '1',
        email: 'admin@avm.com',
        password: 'admin123',
        name: 'Ali Yılmaz',
        role: 'admin',
        department: 'Güvenlik',
        permissions: ['read_incidents', 'write_incidents', 'manage_users', 'view_reports', 'admin_access'],
        isActive: true,
        kvkkConsent: true,
        requiresPasswordChange: false
      },
      {
        id: '2',
        email: 'mehmet.kaya@avm.com',
        password: 'doktor123',
        name: 'Dr. Mehmet Kaya',
        role: 'health',
        department: 'Sağlık',
        permissions: ['read_incidents', 'write_incidents', 'health_response'],
        isActive: true,
        kvkkConsent: true,
        requiresPasswordChange: false
      },
      {
        id: '3',
        email: 'ayse.demir@avm.com',
        password: 'mudur123',
        name: 'Ayşe Demir',
        role: 'manager',
        department: 'İşletme',
        permissions: ['read_incidents', 'view_reports', 'assign_staff'],
        isActive: true,
        kvkkConsent: true,
        requiresPasswordChange: false
      },
      {
        id: '4',
        email: 'cemil.ozkan@avm.com',
        password: 'teknik123',
        name: 'Cemil Özkan',
        role: 'technical',
        department: 'Teknik',
        permissions: ['read_incidents', 'write_incidents', 'technical_response'],
        isActive: true,
        kvkkConsent: true,
        requiresPasswordChange: false
      },
      {
        id: '5',
        email: 'fatma.yildiz@avm.com',
        password: 'temizlik123',
        name: 'Fatma Yıldız',
        role: 'staff',
        department: 'Temizlik',
        permissions: ['read_incidents', 'write_incidents'],
        isActive: true,
        kvkkConsent: true,
        requiresPasswordChange: false
      },
      {
        id: '6',
        email: 'kemal.arslan@avm.com',
        password: 'guvenlik123',
        name: 'Kemal Arslan',
        role: 'security',
        department: 'Güvenlik',
        permissions: ['read_incidents', 'write_incidents', 'security_response'],
        isActive: true,
        kvkkConsent: false,
        requiresPasswordChange: false
      },
      {
        id: '7',
        email: 'yeni.kullanici@avm.com',
        password: 'yeni123',
        name: 'Yeni Kullanıcı',
        role: 'staff',
        department: 'Genel',
        permissions: ['read_incidents', 'write_incidents'],
        isActive: true,
        kvkkConsent: false,
        requiresPasswordChange: false
      }
    ];
    
    // Find user in mock database
    const foundUser = mockUsers.find(u => u.email === email && u.password === password);
    
    if (foundUser && foundUser.isActive) {
      console.log('Mock user found:', foundUser.email);
      
      // Update KVKK consent if provided
      let userData = { ...foundUser };
      if (kvkkAccepted && !userData.kvkkConsent) {
        userData.kvkkConsent = true;
        userData.kvkkConsentDate = new Date().toISOString();
      }
      
      userData.lastLogin = new Date().toISOString();
      userData.createdAt = new Date().toISOString();
      
      // Store user data in KV store for consistency
      await kv.set(`user:${userData.id}`, userData);
      
      // Create a mock session for consistency
      const mockSession = {
        access_token: `mock_token_${userData.id}`,
        token_type: 'bearer',
        expires_in: 3600,
        user: {
          id: userData.id,
          email: userData.email
        }
      };
      
      return c.json({ 
        user: userData,
        session: mockSession
      });
    }
    
    console.log('Invalid credentials for:', email);
    return c.json({ error: 'Invalid login credentials' }, 400);
    
  } catch (error) {
    console.error('Signin error:', error);
    return c.json({ error: 'Internal server error during signin' }, 500);
  }
});

// User management endpoints
app.get("/make-server-a25d9934/users", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const users = await kv.getByPrefix('user:');
    return c.json({ users: users.map(u => u.value) });
    
  } catch (error) {
    console.error('Get users error:', error);
    return c.json({ error: 'Server error while fetching users' }, 500);
  }
});

app.put("/make-server-a25d9934/users/:id", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const userId = c.req.param('id');
    const updates = await c.req.json();
    
    const userData = await kv.get(`user:${userId}`);
    if (!userData) {
      return c.json({ error: 'User not found' }, 404);
    }
    
    const updatedUser = { ...userData, ...updates, updatedAt: new Date().toISOString() };
    await kv.set(`user:${userId}`, updatedUser);
    
    return c.json({ user: updatedUser });
    
  } catch (error) {
    console.error('Update user error:', error);
    return c.json({ error: 'Server error while updating user' }, 500);
  }
});

// Incident management endpoints
app.get("/make-server-a25d9934/incidents", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const incidents = await kv.getByPrefix('incident:');
    console.log('Raw incidents from KV:', incidents.length, 'items');
    
    const sortedIncidents = incidents
      .map(i => {
        if (!i || !i.value) {
          console.warn('Invalid incident item:', i);
          return null;
        }
        return i.value;
      })
      .filter(incident => incident !== null)
      .sort((a, b) => {
        const timeA = new Date(a.timestamp || 0).getTime();
        const timeB = new Date(b.timestamp || 0).getTime();
        return timeB - timeA;
      });
    
    console.log('Processed incidents:', sortedIncidents.length, 'valid items');
    return c.json({ incidents: sortedIncidents });
    
  } catch (error) {
    console.error('Get incidents error:', error);
    return c.json({ error: 'Server error while fetching incidents' }, 500);
  }
});

app.post("/make-server-a25d9934/incidents", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const incidentData = await c.req.json();
    const incident = {
      ...incidentData,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      status: 'reported',
      reporterId: user?.id || 'system'
    };
    
    await kv.set(`incident:${incident.id}`, incident);
    
    // Send notifications to relevant departments
    await sendIncidentNotifications(incident);
    
    return c.json({ incident });
    
  } catch (error) {
    console.error('Create incident error:', error);
    return c.json({ error: 'Server error during incident creation' }, 500);
  }
});

app.put("/make-server-a25d9934/incidents/:id", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const incidentId = c.req.param('id');
    const updates = await c.req.json();
    
    const incident = await kv.get(`incident:${incidentId}`);
    if (!incident) {
      return c.json({ error: 'Incident not found' }, 404);
    }
    
    const updatedIncident = { 
      ...incident, 
      ...updates, 
      updatedAt: new Date().toISOString() 
    };
    await kv.set(`incident:${incidentId}`, updatedIncident);
    
    // Send status update notifications
    await sendStatusUpdateNotifications(updatedIncident);
    
    return c.json({ incident: updatedIncident });
    
  } catch (error) {
    console.error('Update incident error:', error);
    return c.json({ error: 'Server error while updating incident' }, 500);
  }
});

// Announcement management endpoints
app.get("/make-server-a25d9934/announcements", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const announcements = await kv.getByPrefix('announcement:');
    console.log('Raw announcements from KV:', announcements.length, 'items');
    
    const sortedAnnouncements = announcements
      .map(a => {
        if (!a || !a.value) {
          console.warn('Invalid announcement item:', a);
          return null;
        }
        return a.value;
      })
      .filter(announcement => announcement !== null)
      .sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
    
    console.log('Processed announcements:', sortedAnnouncements.length, 'valid items');
    return c.json({ announcements: sortedAnnouncements });
    
  } catch (error) {
    console.error('Get announcements error:', error);
    return c.json({ error: 'Server error while fetching announcements' }, 500);
  }
});

app.post("/make-server-a25d9934/announcements", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const announcementData = await c.req.json();
    const announcement = {
      ...announcementData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    };
    
    await kv.set(`announcement:${announcement.id}`, announcement);
    
    return c.json({ announcement });
    
  } catch (error) {
    console.error('Create announcement error:', error);
    return c.json({ error: 'Server error during announcement creation' }, 500);
  }
});

app.put("/make-server-a25d9934/announcements/:id", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const announcementId = c.req.param('id');
    const updates = await c.req.json();
    
    const announcement = await kv.get(`announcement:${announcementId}`);
    if (!announcement) {
      return c.json({ error: 'Announcement not found' }, 404);
    }
    
    const updatedAnnouncement = { 
      ...announcement, 
      ...updates, 
      updatedAt: new Date().toISOString() 
    };
    await kv.set(`announcement:${announcementId}`, updatedAnnouncement);
    
    return c.json({ announcement: updatedAnnouncement });
    
  } catch (error) {
    console.error('Update announcement error:', error);
    return c.json({ error: 'Server error while updating announcement' }, 500);
  }
});

app.delete("/make-server-a25d9934/announcements/:id", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const announcementId = c.req.param('id');
    
    const announcement = await kv.get(`announcement:${announcementId}`);
    if (!announcement) {
      return c.json({ error: 'Announcement not found' }, 404);
    }
    
    await kv.del(`announcement:${announcementId}`);
    
    return c.json({ message: 'Announcement deleted successfully' });
    
  } catch (error) {
    console.error('Delete announcement error:', error);
    return c.json({ error: 'Server error while deleting announcement' }, 500);
  }
});

app.delete("/make-server-a25d9934/users/:id", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const userId = c.req.param('id');
    
    const userData = await kv.get(`user:${userId}`);
    if (!userData) {
      return c.json({ error: 'User not found' }, 404);
    }
    
    await kv.del(`user:${userId}`);
    
    return c.json({ message: 'User deleted successfully' });
    
  } catch (error) {
    console.error('Delete user error:', error);
    return c.json({ error: 'Server error while deleting user' }, 500);
  }
});

// Enhanced Push notification endpoints with escalation rules
app.post("/make-server-a25d9934/notifications/register-token", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    const { pushToken, platform, deviceInfo } = await c.req.json();
    
    if (!pushToken) {
      return c.json({ error: 'Push token is required' }, 400);
    }
    
    // Store push token for user
    const tokenData = {
      userId: user?.id || 'anonymous',
      pushToken,
      platform: platform || 'web',
      deviceInfo: deviceInfo || {},
      registeredAt: new Date().toISOString(),
      lastUsed: new Date().toISOString(),
      isActive: true
    };
    
    await kv.set(`push_token:${user?.id || 'anonymous'}:${pushToken}`, tokenData);
    
    // Also store user's latest token for quick access
    await kv.set(`latest_token:${user?.id || 'anonymous'}`, tokenData);
    
    return c.json({ message: 'Push token registered successfully' });
    
  } catch (error) {
    console.error('Register push token error:', error);
    return c.json({ error: 'Server error while registering push token' }, 500);
  }
});

app.post("/make-server-a25d9934/notifications/send", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    const { title, body, targetUsers, type, priority, data } = await c.req.json();
    
    // Get push tokens for target users
    const tokens = [];
    const targetUserDetails = [];
    
    if (targetUsers && targetUsers.length > 0) {
      for (const userId of targetUsers) {
        const userTokens = await kv.getByPrefix(`push_token:${userId}:`);
        const activeTokens = userTokens
          .map(t => t.value)
          .filter(token => token && token.isActive);
        
        tokens.push(...activeTokens);
        
        // Get user details for personalized notifications
        const userData = await kv.get(`user:${userId}`);
        if (userData) {
          targetUserDetails.push(userData);
        }
      }
    } else {
      // Send to all users based on type and priority
      const allTokens = await kv.getByPrefix('push_token:');
      const activeTokens = allTokens
        .map(t => t.value)
        .filter(token => token && token.isActive);
      tokens.push(...activeTokens);
    }
    
    // Create notification record
    const notification = {
      id: crypto.randomUUID(),
      title,
      body,
      type: type || 'general',
      priority: priority || 'normal',
      targetUsers: targetUsers || ['all'],
      data: data || {},
      sentAt: new Date().toISOString(),
      tokensCount: tokens.length,
      status: 'sent',
      deliveryResults: []
    };
    
    // Store notification in log
    await kv.set(`notification_log:${notification.id}`, notification);
    
    // Send browser notifications to active tokens
    for (const token of tokens) {
      try {
        // In a real implementation, you would send actual push notifications here
        // For demo purposes, we'll simulate the process
        const deliveryResult = {
          token: token.pushToken,
          userId: token.userId,
          status: 'delivered',
          timestamp: new Date().toISOString()
        };
        
        notification.deliveryResults.push(deliveryResult);
        
        // Simulate browser notification
        console.log(`📱 Push notification sent to ${token.userId}: ${title}`);
        
      } catch (tokenError) {
        console.error('Failed to send to token:', tokenError);
        notification.deliveryResults.push({
          token: token.pushToken,
          userId: token.userId,
          status: 'failed',
          error: tokenError.message,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    // Update notification with delivery results
    await kv.set(`notification_log:${notification.id}`, notification);
    
    console.log(`📱 Notification "${title}" sent to ${tokens.length} devices`);
    
    return c.json({ 
      message: 'Notification sent successfully',
      notificationId: notification.id,
      recipientCount: tokens.length,
      deliveredCount: notification.deliveryResults.filter(r => r.status === 'delivered').length
    });
    
  } catch (error) {
    console.error('Send notification error:', error);
    return c.json({ error: 'Server error while sending notification' }, 500);
  }
});

// Escalation rules endpoints
app.get("/make-server-a25d9934/escalation-rules", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const rules = await kv.getByPrefix('escalation_rule:');
    const sortedRules = rules
      .map(r => r.value)
      .filter(rule => rule !== null)
      .sort((a, b) => (a.priority || 0) - (b.priority || 0));
    
    return c.json({ rules: sortedRules });
    
  } catch (error) {
    console.error('Get escalation rules error:', error);
    return c.json({ error: 'Server error while fetching escalation rules' }, 500);
  }
});

app.post("/make-server-a25d9934/escalation-rules", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    const ruleData = await c.req.json();
    
    const rule = {
      ...ruleData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      createdBy: user?.id || 'system',
      isActive: true
    };
    
    await kv.set(`escalation_rule:${rule.id}`, rule);
    
    return c.json({ rule });
    
  } catch (error) {
    console.error('Create escalation rule error:', error);
    return c.json({ error: 'Server error during escalation rule creation' }, 500);
  }
});

app.put("/make-server-a25d9934/escalation-rules/:id", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    const ruleId = c.req.param('id');
    const updates = await c.req.json();
    
    const rule = await kv.get(`escalation_rule:${ruleId}`);
    if (!rule) {
      return c.json({ error: 'Escalation rule not found' }, 404);
    }
    
    const updatedRule = { 
      ...rule, 
      ...updates, 
      updatedAt: new Date().toISOString(),
      updatedBy: user?.id || 'system'
    };
    
    await kv.set(`escalation_rule:${ruleId}`, updatedRule);
    
    return c.json({ rule: updatedRule });
    
  } catch (error) {
    console.error('Update escalation rule error:', error);
    return c.json({ error: 'Server error while updating escalation rule' }, 500);
  }
});

app.delete("/make-server-a25d9934/escalation-rules/:id", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    const ruleId = c.req.param('id');
    
    const rule = await kv.get(`escalation_rule:${ruleId}`);
    if (!rule) {
      return c.json({ error: 'Escalation rule not found' }, 404);
    }
    
    await kv.del(`escalation_rule:${ruleId}`);
    
    return c.json({ message: 'Escalation rule deleted successfully' });
    
  } catch (error) {
    console.error('Delete escalation rule error:', error);
    return c.json({ error: 'Server error while deleting escalation rule' }, 500);
  }
});

// Escalation processor endpoint (called by background jobs)
app.post("/make-server-a25d9934/process-escalations", async (c) => {
  try {
    const processedEscalations = await processEscalationRules();
    
    return c.json({ 
      message: 'Escalation processing completed',
      processedCount: processedEscalations.length,
      escalations: processedEscalations
    });
    
  } catch (error) {
    console.error('Process escalations error:', error);
    return c.json({ error: 'Server error while processing escalations' }, 500);
  }
});

// File upload endpoint for incident photos
app.post("/make-server-a25d9934/upload/incident-photo", async (c) => {
  try {
    const user = await requireAuth(c.req.raw);
    
    const formData = await c.req.formData();
    const file = formData.get('photo') as File;
    const incidentId = formData.get('incidentId') as string;
    
    if (!file || !incidentId) {
      return c.json({ error: 'Missing file or incidentId' }, 400);
    }
    
    // Generate unique filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${incidentId}/${Date.now()}.${fileExt}`;
    
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('make-a25d9934-incident-photos')
      .upload(fileName, await file.arrayBuffer(), {
        contentType: file.type,
      });
    
    if (error) {
      console.error('Upload error:', error);
      return c.json({ error: 'Upload failed' }, 500);
    }
    
    // Create signed URL for accessing the file
    const { data: signedUrlData } = await supabase.storage
      .from('make-a25d9934-incident-photos')
      .createSignedUrl(fileName, 60 * 60 * 24 * 7); // 7 days expiry
    
    return c.json({ 
      path: fileName,
      url: signedUrlData?.signedUrl
    });
    
  } catch (error) {
    console.error('Photo upload error:', error);
    return c.json({ error: 'Server error during photo upload' }, 500);
  }
});

// Utility functions
function getRolePermissions(role: string): string[] {
  const rolePermissions: Record<string, string[]> = {
    admin: ['read_incidents', 'write_incidents', 'manage_users', 'view_reports', 'admin_access'],
    manager: ['read_incidents', 'view_reports', 'assign_staff'],
    security: ['read_incidents', 'write_incidents', 'security_response'],
    health: ['read_incidents', 'write_incidents', 'health_response'],
    technical: ['read_incidents', 'write_incidents', 'technical_response'],
    staff: ['read_incidents', 'write_incidents']
  };
  
  return rolePermissions[role] || ['read_incidents', 'write_incidents'];
}

// Enhanced notification functions with escalation support
async function sendIncidentNotifications(incident: any) {
  try {
    console.log(`📢 Sending notifications for incident ${incident.id} of type ${incident.type}`);
    
    // Determine target departments based on incident type
    const departmentMapping: Record<string, string[]> = {
      'health': ['Sağlık', 'Güvenlik'],
      'fire': ['Güvenlik', 'Teknik', 'İtfaiye'],
      'security': ['Güvenlik'],
      'technical': ['Teknik'],
      'cleaning': ['Temizlik'],
      'other': ['Güvenlik', 'İşletme']
    };
    
    const targetDepartments = departmentMapping[incident.type] || ['Güvenlik'];
    
    // Get users from target departments
    const allUsers = await kv.getByPrefix('user:');
    const targetUsers = allUsers
      .map(u => u.value)
      .filter(user => user && user.isActive && targetDepartments.includes(user.department))
      .map(user => user.id);
    
    // Determine notification priority based on incident
    let notificationPriority = 'normal';
    let title = '🚨 Yeni Acil Durum';
    let urgencyIcon = '⚠️';
    
    if (incident.priority === 'critical') {
      notificationPriority = 'critical';
      title = '🔴 KRİTİK ACİL DURUM';
      urgencyIcon = '🚨';
    } else if (incident.priority === 'high') {
      notificationPriority = 'high';
      title = '🟠 YÜKSEK ÖNCELİKLİ OLAY';
      urgencyIcon = '⚠️';
    }
    
    const typeNames = {
      'health': 'Sağlık',
      'fire': 'Yangın',
      'security': 'Güvenlik',
      'technical': 'Teknik Arıza',
      'cleaning': 'Temizlik',
      'other': 'Diğer'
    };
    
    const body = `${urgencyIcon} ${typeNames[incident.type] || 'Bilinmeyen'} olayı bildirimi\n📍 Konum: ${incident.location}\n👤 Bildiren: ${incident.reporter}`;
    
    // Send notification via internal notification system
    try {
      const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/make-server-a25d9934/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
        },
        body: JSON.stringify({
          title,
          body,
          targetUsers,
          type: 'incident_alert',
          priority: notificationPriority,
          data: {
            incidentId: incident.id,
            incidentType: incident.type,
            location: incident.location,
            priority: incident.priority,
            timestamp: incident.timestamp
          }
        })
      });
      
      if (response.ok) {
        console.log(`✅ Incident notifications sent successfully for ${incident.id}`);
      } else {
        console.error('❌ Failed to send incident notifications:', await response.text());
      }
    } catch (notifyError) {
      console.error('❌ Error sending incident notifications:', notifyError);
    }
    
    // Create escalation tracking entry
    const escalationEntry = {
      incidentId: incident.id,
      currentLevel: 0,
      lastEscalationAt: new Date().toISOString(),
      escalationHistory: [],
      nextEscalationAt: calculateNextEscalation(incident),
      targetDepartments,
      notifiedUsers: targetUsers
    };
    
    await kv.set(`escalation_tracking:${incident.id}`, escalationEntry);
    
  } catch (error) {
    console.error('❌ Error in sendIncidentNotifications:', error);
  }
}

async function sendStatusUpdateNotifications(incident: any) {
  try {
    console.log(`📝 Sending status update notifications for incident ${incident.id}`);
    
    // Get original reporter and involved users
    const escalationTracking = await kv.get(`escalation_tracking:${incident.id}`);
    const notifiedUsers = escalationTracking?.notifiedUsers || [];
    
    // Add incident reporter to notification list
    const reporterUser = await getReporterUserId(incident.reporter);
    if (reporterUser) {
      notifiedUsers.push(reporterUser);
    }
    
    const statusNames = {
      'reported': 'Bildirildi',
      'acknowledged': 'Onaylandı',
      'responding': 'Müdahale Ediliyor',
      'resolved': 'Çözüldü'
    };
    
    const statusIcons = {
      'reported': '📝',
      'acknowledged': '👁️',
      'responding': '🏃‍♂️',
      'resolved': '✅'
    };
    
    const title = `${statusIcons[incident.status]} Olay Durumu Güncellendi`;
    const body = `🆔 ${incident.id}\n📊 Durum: ${statusNames[incident.status]}\n📍 Konum: ${incident.location}`;
    
    // Send status update notification
    try {
      const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/make-server-a25d9934/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
        },
        body: JSON.stringify({
          title,
          body,
          targetUsers: [...new Set(notifiedUsers)], // Remove duplicates
          type: 'status_update',
          priority: 'normal',
          data: {
            incidentId: incident.id,
            newStatus: incident.status,
            assignedTo: incident.assignedTo
          }
        })
      });
      
      if (response.ok) {
        console.log(`✅ Status update notifications sent for ${incident.id}`);
      }
    } catch (notifyError) {
      console.error('❌ Error sending status update notifications:', notifyError);
    }
    
    // Stop escalation if incident is resolved
    if (incident.status === 'resolved') {
      await kv.del(`escalation_tracking:${incident.id}`);
      console.log(`🛑 Escalation tracking stopped for resolved incident ${incident.id}`);
    }
    
  } catch (error) {
    console.error('❌ Error in sendStatusUpdateNotifications:', error);
  }
}

// Escalation processing functions
async function processEscalationRules() {
  try {
    console.log('🔄 Processing escalation rules...');
    
    const processedEscalations = [];
    
    // Get all active escalation trackings
    const escalationTrackings = await kv.getByPrefix('escalation_tracking:');
    
    for (const tracking of escalationTrackings) {
      const escalationData = tracking.value;
      
      if (!escalationData || !escalationData.incidentId) continue;
      
      // Check if escalation is due
      const now = new Date();
      const nextEscalation = new Date(escalationData.nextEscalationAt);
      
      if (now >= nextEscalation) {
        const incident = await kv.get(`incident:${escalationData.incidentId}`);
        
        if (incident && incident.status !== 'resolved') {
          const escalationResult = await escalateIncident(incident, escalationData);
          if (escalationResult) {
            processedEscalations.push(escalationResult);
          }
        }
      }
    }
    
    console.log(`✅ Processed ${processedEscalations.length} escalations`);
    return processedEscalations;
    
  } catch (error) {
    console.error('❌ Error processing escalation rules:', error);
    return [];
  }
}

async function escalateIncident(incident: any, escalationData: any) {
  try {
    console.log(`⬆️ Escalating incident ${incident.id}, level ${escalationData.currentLevel}`);
    
    // Get escalation rules
    const rules = await kv.getByPrefix('escalation_rule:');
    const activeRules = rules
      .map(r => r.value)
      .filter(rule => rule && rule.isActive)
      .sort((a, b) => (a.priority || 0) - (b.priority || 0));
    
    // Find applicable escalation rule
    const applicableRule = activeRules.find(rule => {
      return matchesEscalationRule(rule, incident, escalationData);
    });
    
    if (!applicableRule) {
      console.log(`⚠️ No applicable escalation rule found for incident ${incident.id}`);
      return null;
    }
    
    // Execute escalation action
    const escalationAction = await executeEscalationAction(incident, escalationData, applicableRule);
    
    // Update escalation tracking
    const updatedTracking = {
      ...escalationData,
      currentLevel: escalationData.currentLevel + 1,
      lastEscalationAt: new Date().toISOString(),
      nextEscalationAt: calculateNextEscalation(incident, escalationData.currentLevel + 1),
      escalationHistory: [
        ...(escalationData.escalationHistory || []),
        {
          level: escalationData.currentLevel + 1,
          ruleId: applicableRule.id,
          action: escalationAction.action,
          timestamp: new Date().toISOString(),
          targetUsers: escalationAction.targetUsers
        }
      ]
    };
    
    await kv.set(`escalation_tracking:${incident.id}`, updatedTracking);
    
    return {
      incidentId: incident.id,
      escalationLevel: updatedTracking.currentLevel,
      action: escalationAction.action,
      rule: applicableRule.name,
      targetUsers: escalationAction.targetUsers
    };
    
  } catch (error) {
    console.error(`❌ Error escalating incident ${incident.id}:`, error);
    return null;
  }
}

function matchesEscalationRule(rule: any, incident: any, escalationData: any): boolean {
  // Check if rule matches incident type
  if (rule.incidentTypes && rule.incidentTypes.length > 0) {
    if (!rule.incidentTypes.includes(incident.type)) {
      return false;
    }
  }
  
  // Check if rule matches incident priority
  if (rule.incidentPriorities && rule.incidentPriorities.length > 0) {
    if (!rule.incidentPriorities.includes(incident.priority)) {
      return false;
    }
  }
  
  // Check if enough time has passed
  const timeThresholdMinutes = rule.timeThresholdMinutes || 30;
  const incidentAge = (new Date().getTime() - new Date(incident.timestamp).getTime()) / (1000 * 60);
  
  if (incidentAge < timeThresholdMinutes) {
    return false;
  }
  
  // Check escalation level
  if (rule.escalationLevel !== undefined && rule.escalationLevel !== escalationData.currentLevel) {
    return false;
  }
  
  return true;
}

async function executeEscalationAction(incident: any, escalationData: any, rule: any) {
  const action = rule.action || 'notify_supervisor';
  let targetUsers = [];
  
  try {
    switch (action) {
      case 'notify_supervisor':
        targetUsers = await getSupervisorUsers(escalationData.targetDepartments);
        break;
        
      case 'notify_management':
        targetUsers = await getManagementUsers();
        break;
        
      case 'auto_assign':
        targetUsers = await getAvailableResponders(incident.type);
        // Auto-assign to first available responder
        if (targetUsers.length > 0) {
          const assignedUser = await kv.get(`user:${targetUsers[0]}`);
          if (assignedUser) {
            const updatedIncident = {
              ...incident,
              assignedTo: assignedUser.name,
              status: 'acknowledged',
              updatedAt: new Date().toISOString()
            };
            await kv.set(`incident:${incident.id}`, updatedIncident);
          }
        }
        break;
        
      case 'emergency_broadcast':
        targetUsers = await getAllActiveUsers();
        break;
        
      default:
        targetUsers = escalationData.notifiedUsers || [];
    }
    
    // Send escalation notification
    const title = `🔴 ESCALATED: ${incident.type.toUpperCase()} OLAVI`;
    const body = `⬆️ Seviye ${escalationData.currentLevel + 1} Escalasyon\n📍 ${incident.location}\n⏰ ${getTimeSinceReport(incident.timestamp)} önce bildirildi\n🎯 Kural: ${rule.name}`;
    
    if (targetUsers.length > 0) {
      const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/make-server-a25d9934/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
        },
        body: JSON.stringify({
          title,
          body,
          targetUsers,
          type: 'escalation',
          priority: 'critical',
          data: {
            incidentId: incident.id,
            escalationLevel: escalationData.currentLevel + 1,
            rule: rule.name,
            action
          }
        })
      });
      
      if (response.ok) {
        console.log(`✅ Escalation notification sent for ${incident.id}`);
      }
    }
    
    return { action, targetUsers };
    
  } catch (error) {
    console.error('❌ Error executing escalation action:', error);
    return { action: 'failed', targetUsers: [] };
  }
}

// Helper functions for escalation
function calculateNextEscalation(incident: any, currentLevel: number = 0): string {
  // Default escalation intervals based on priority
  const escalationIntervals = {
    'critical': [5, 10, 15, 30], // minutes
    'high': [15, 30, 60, 120],
    'medium': [30, 60, 240, 480],
    'low': [60, 180, 480, 960]
  };
  
  const intervals = escalationIntervals[incident.priority] || escalationIntervals['medium'];
  const nextInterval = intervals[Math.min(currentLevel, intervals.length - 1)] || intervals[intervals.length - 1];
  
  const nextEscalation = new Date(Date.now() + nextInterval * 60 * 1000);
  return nextEscalation.toISOString();
}

async function getSupervisorUsers(departments: string[]): Promise<string[]> {
  const allUsers = await kv.getByPrefix('user:');
  return allUsers
    .map(u => u.value)
    .filter(user => 
      user && 
      user.isActive && 
      (user.role === 'manager' || user.role === 'admin') &&
      departments.includes(user.department)
    )
    .map(user => user.id);
}

async function getManagementUsers(): Promise<string[]> {
  const allUsers = await kv.getByPrefix('user:');
  return allUsers
    .map(u => u.value)
    .filter(user => 
      user && 
      user.isActive && 
      (user.role === 'admin' || user.role === 'manager')
    )
    .map(user => user.id);
}

async function getAvailableResponders(incidentType: string): Promise<string[]> {
  const roleMapping = {
    'health': ['health'],
    'fire': ['security', 'technical'],
    'security': ['security'],
    'technical': ['technical'],
    'cleaning': ['staff'],
    'other': ['security', 'staff']
  };
  
  const targetRoles = roleMapping[incidentType] || ['staff'];
  
  const allUsers = await kv.getByPrefix('user:');
  return allUsers
    .map(u => u.value)
    .filter(user => 
      user && 
      user.isActive && 
      targetRoles.includes(user.role)
    )
    .map(user => user.id);
}

async function getAllActiveUsers(): Promise<string[]> {
  const allUsers = await kv.getByPrefix('user:');
  return allUsers
    .map(u => u.value)
    .filter(user => user && user.isActive)
    .map(user => user.id);
}

async function getReporterUserId(reporterName: string): Promise<string | null> {
  const allUsers = await kv.getByPrefix('user:');
  const reporterUser = allUsers
    .map(u => u.value)
    .find(user => user && user.name === reporterName);
  
  return reporterUser?.id || null;
}

function getTimeSinceReport(timestamp: string): string {
  const now = new Date();
  const reportTime = new Date(timestamp);
  const diffMinutes = Math.floor((now.getTime() - reportTime.getTime()) / (1000 * 60));
  
  if (diffMinutes < 60) {
    return `${diffMinutes} dakika`;
  } else if (diffMinutes < 1440) {
    return `${Math.floor(diffMinutes / 60)} saat`;
  } else {
    return `${Math.floor(diffMinutes / 1440)} gün`;
  }
}er => user.id);
    
    // Create notification record
    const notification = {
      id: crypto.randomUUID(),
      incidentId: incident.id,
      type: 'incident_created',
      title: `Yeni ${getIncidentTypeText(incident.type)} Olayı`,
      message: `${incident.location} konumunda yeni olay bildirildi: ${incident.description}`,
      targetDepartments,
      targetUsers,
      priority: incident.priority || 'medium',
      createdAt: new Date().toISOString(),
      sent: true
    };
    
    await kv.set(`notification:${notification.id}`, notification);
    
    // Send actual push notification (mock for now)
    if (targetUsers.length > 0) {
      try {
        await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/make-server-a25d9934/notifications/send`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
          },
          body: JSON.stringify({
            title: notification.title,
            body: notification.message,
            targetUsers,
            type: 'incident_alert'
          })
        });
      } catch (pushError) {
        console.error('Failed to send push notification:', pushError);
      }
    }
    
  } catch (error) {
    console.error('Error sending incident notifications:', error);
  }
}

function getIncidentTypeText(type: string): string {
  const typeMap: Record<string, string> = {
    'health': 'Sağlık',
    'fire': 'Yangın',
    'security': 'Güvenlik',
    'technical': 'Teknik',
    'cleaning': 'Temizlik',
    'other': 'Diğer'
  };
  return typeMap[type] || 'Bilinmeyen';
}

async function sendStatusUpdateNotifications(incident: any) {
  try {
    console.log(`Sending status update notifications for incident ${incident.id}`);
    
    // Get status text in Turkish
    const statusMap: Record<string, string> = {
      'reported': 'Rapor Edildi',
      'acknowledged': 'Onaylandı',
      'responding': 'Müdahale Ediliyor',
      'resolved': 'Çözüldü'
    };
    
    const statusText = statusMap[incident.status] || incident.status;
    
    // Get original incident reporter and relevant departments
    const allUsers = await kv.getByPrefix('user:');
    const targetUsers = [];
    
    // Notify reporter
    if (incident.reporterId) {
      targetUsers.push(incident.reporterId);
    }
    
    // Notify assigned personnel
    if (incident.assignedTo) {
      const assignedUser = allUsers.find(u => u.value?.name === incident.assignedTo);
      if (assignedUser) {
        targetUsers.push(assignedUser.value.id);
      }
    }
    
    // Notify relevant departments
    const departmentMapping: Record<string, string[]> = {
      'health': ['Sağlık'],
      'fire': ['Güvenlik', 'Teknik'],
      'security': ['Güvenlik'],
      'technical': ['Teknik'],
      'cleaning': ['Temizlik'],
      'other': ['Güvenlik']
    };
    
    const targetDepartments = departmentMapping[incident.type] || ['Güvenlik'];
    const departmentUsers = allUsers
      .map(u => u.value)
      .filter(user => user && targetDepartments.includes(user.department))
      .map(user => user.id);
    
    targetUsers.push(...departmentUsers);
    
    const notification = {
      id: crypto.randomUUID(),
      incidentId: incident.id,
      type: 'status_update',
      title: `Olay Durumu Güncellendi`,
      message: `${incident.location} - ${getIncidentTypeText(incident.type)} olayının durumu: ${statusText}`,
      targetUsers: [...new Set(targetUsers)], // Remove duplicates
      status: incident.status,
      createdAt: new Date().toISOString(),
      sent: true
    };
    
    await kv.set(`notification:${notification.id}`, notification);
    
    // Send push notification for status updates
    if (targetUsers.length > 0) {
      try {
        await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/make-server-a25d9934/notifications/send`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
          },
          body: JSON.stringify({
            title: notification.title,
            body: notification.message,
            targetUsers: [...new Set(targetUsers)],
            type: 'status_update'
          })
        });
      } catch (pushError) {
        console.error('Failed to send status update push notification:', pushError);
      }
    }
    
  } catch (error) {
    console.error('Error sending status update notifications:', error);
  }
}

Deno.serve(app.fetch);