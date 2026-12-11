// ชั้นเก็บข้อมูล (Repository layer) — รองรับการทำงานแบบ Hybrid (Firestore + LocalStorage)
// หากใส่ Firebase Config จะใช้ระบบคลาวด์และ Google Login จริง หากไม่ใส่จะถอยกลับไปใช้ Local Storage เหมือนเดิม

const DB_KEY = 'soo_ma_v1';
let db = null;
let auth = null;

// ตรวจสอบว่าเปิดใช้งาน Firebase หรือไม่
const isFirebaseEnabled = 
  typeof firebase !== 'undefined' && 
  typeof FIREBASE_CONFIG !== 'undefined' && 
  FIREBASE_CONFIG.apiKey && 
  FIREBASE_CONFIG.apiKey.trim() !== '';

if (isFirebaseEnabled) {
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }
    db = firebase.firestore();
    auth = firebase.auth();
    console.log("Firebase initialized successfully! Running in Cloud Firestore mode.");
  } catch (e) {
    console.error("Firebase initialization failed, falling back to LocalStorage:", e);
  }
} else {
  console.log("No Firebase Config found. Running in local-only demo mode (LocalStorage).");
}

function uid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2);
}

// รายการหัตถการของแต่ละคนถูกคัดลอกจาก PROCEDURE_MASTER ตอนสมัคร — หัตถการที่เพิ่มใหม่ใน catalog ภายหลังจึงไม่โผล่ให้คนเดิม
// ฟังก์ชันนี้เติมรายการที่ยังไม่มี (เทียบจาก masterId) ต่อท้ายหมวดเดียวกัน ไม่แตะค่ามือ/การตั้งค่าที่ผู้ใช้แก้ไว้ และปรับค่ามือตาม FEE_MIGRATIONS คืน true ถ้ามีการเปลี่ยนแปลง
function syncMasterProcedures(user) {
  if (!user || !Array.isArray(user.procedures)) return false;
  const have = new Set(user.procedures.map(p => p.masterId).filter(Boolean));
  let added = false;
  PROCEDURE_MASTER.forEach((m, i) => {
    if (have.has(m.id)) return;
    const proc = {
      id: uid(), masterId: m.id, categoryKey: m.cat, name: m.name,
      unit: m.unit, fee: m.fee, isHourly: !!m.hourly, preciseQty: !!m.preciseQty, isCustom: false,
      isActive: true, sort: i,
    };
    let at = -1;
    user.procedures.forEach((p, idx) => { if (p.categoryKey === m.cat) at = idx; });
    user.procedures.splice(at >= 0 ? at + 1 : user.procedures.length, 0, proc);
    added = true;
  });
  FEE_MIGRATIONS.forEach(m => {
    user.procedures.forEach(p => {
      if (p.masterId === m.id && p.fee === m.from) { p.fee = m.to; added = true; }
    });
  });
  return added;
}

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.values(parsed.users || {}).forEach(syncMasterProcedures);
      return parsed;
    }
  } catch (e) { /* ข้อมูลเสียหาย เริ่มสร้างใหม่ */ }
  return { users: {}, activeUserId: null };
}

function saveDB(dbData) {
  localStorage.setItem(DB_KEY, JSON.stringify(dbData));
}

const Store = {
  _db: loadDB(),
  isFirebase: !!(db && auth),

  _persist() { 
    saveDB(this._db); 
  },

  getActiveUser() {
    const id = this._db.activeUserId;
    return id ? this._db.users[id] : null;
  },

  // ดึงข้อมูลผู้ใช้จาก Firestore มาใส่ Cache
  async fetchUserFromCloud(userId, email, displayName) {
    if (!this.isFirebase) return this.getActiveUser();

    try {
      const userRef = db.collection('users').doc(userId);
      const userSnap = await userRef.get();

      let userData;

      if (!userSnap.exists) {
        // ยังไม่มีบัญชีบน Firestore -> สร้างบัญชีใหม่เริ่มต้น (Role: assistant)
        const now = new Date().toISOString();
        userData = {
          id: userId,
          displayName: displayName || 'ผู้ใช้ Google',
          email: email || null,
          role: 'assistant',
          createdAt: now,
          updatedAt: now,
          procedures: PROCEDURE_MASTER.map((p, i) => ({
            id: uid(), masterId: p.id, categoryKey: p.cat, name: p.name,
            unit: p.unit, fee: p.fee, isHourly: !!p.hourly, preciseQty: !!p.preciseQty, isCustom: false,
            isActive: true, sort: i,
          })),
        };
        
        // เขียนข้อมูลหลักผู้ใช้
        await userRef.set(userData);

        // เขียนการตั้งค่าเริ่มต้น
        const settingsData = { monthlyGoal: null, weekStart: 'mon', currency: 'THB' };
        await userRef.collection('settings').doc('default').set(settingsData);
        userData.settings = settingsData;
        userData.logs = {};
      } else {
        // ดึงข้อมูลผู้ใช้ที่มีอยู่แล้ว
        userData = userSnap.data();

        // ดึง settings และ logs พร้อมกัน (ไม่ต้องรอทีละอย่าง เพราะสองคำขอนี้ไม่เกี่ยวกัน) ลดเวลาโหลดลงครึ่งหนึ่ง
        const [settingsSnap, logsSnap] = await Promise.all([
          userRef.collection('settings').doc('default').get(),
          userRef.collection('logs').get(),
        ]);
        userData.settings = settingsSnap.exists ? settingsSnap.data() : { monthlyGoal: null, weekStart: 'mon', currency: 'THB' };
        userData.logs = {};
        logsSnap.forEach(doc => {
          userData.logs[doc.id] = doc.data();
        });

        // เติมหัตถการใหม่จาก catalog ให้บัญชีเดิม แล้วซิงค์กลับคลาวด์ (ล้มเหลวได้ — รอบหน้าจะลองใหม่เอง)
        if (syncMasterProcedures(userData)) {
          userRef.update({ procedures: userData.procedures, updatedAt: new Date().toISOString() })
            .catch(err => console.error("Firestore error syncing new procedures:", err));
        }
      }

      // บันทึกลง Local Cache
      this._db.users[userId] = userData;
      this._db.activeUserId = userId;
      this._persist();

      return userData;
    } catch (error) {
      console.error("Error syncing user with Firestore:", error);
      // หากเกิดข้อผิดพลาดในการโหลดจาก Cloud ให้พยายามใช้ cache เดิมในเครื่อง
      if (this._db.users[userId]) {
        this._db.activeUserId = userId;
        this._persist();
        return this._db.users[userId];
      }
      throw error;
    }
  },

  // ดึงข้อมูลสมาชิกทีมทั้งหมดจาก Firestore (สำหรับหน้า Team ของ Admin/Super Admin)
  // อ่านได้เพราะ firestore.rules อนุญาตให้ isStaff() อ่าน users/{userId} และ logs ของทุกคน
  async fetchTeamFromCloud() {
    if (!this.isFirebase) return Object.values(this._db.users);

    const snap = await db.collection('users').get();
    const team = await Promise.all(snap.docs.map(async (doc) => {
      const data = doc.data();
      const logsSnap = await doc.ref.collection('logs').get();
      const logs = {};
      logsSnap.forEach(logDoc => { logs[logDoc.id] = logDoc.data(); });
      return { ...data, id: doc.id, logs };
    }));
    return team;
  },

  // ใช้สร้างบัญชีผู้ใช้ในโหมด local demo (Mock)
  createUser(displayName, role) {
    const id = uid();
    const now = new Date().toISOString();
    this._db.users[id] = {
      id, displayName, role: role || 'assistant', email: null,
      createdAt: now, updatedAt: now,
      procedures: PROCEDURE_MASTER.map((p, i) => ({
        id: uid(), masterId: p.id, categoryKey: p.cat, name: p.name,
        unit: p.unit, fee: p.fee, isHourly: !!p.hourly, preciseQty: !!p.preciseQty, isCustom: false,
        isActive: true, sort: i,
      })),
      logs: {},
      settings: { monthlyGoal: null, weekStart: 'mon', currency: 'THB' },
    };
    this._db.activeUserId = id;
    this._persist();
    return this._db.users[id];
  },

  updateUser(patch) {
    const u = this.getActiveUser(); if (!u) return;
    const now = new Date().toISOString();
    Object.assign(u, patch, { updatedAt: now });
    this._persist();

    // เขียนลง Firestore ในเบื้องหลัง (Background sync)
    if (this.isFirebase) {
      db.collection('users').doc(u.id).update({
        ...patch,
        updatedAt: now
      }).catch(err => console.error("Firestore error updating user:", err));
    }
  },

  logout() {
    this._db.activeUserId = null;
    this._persist();
    if (this.isFirebase) {
      auth.signOut().catch(err => console.error("Sign out error:", err));
    }
  },

  getProcedures() {
    const u = this.getActiveUser(); if (!u) return [];
    return u.procedures.filter(p => p.isActive);
  },

  getProcedureById(id) {
    const u = this.getActiveUser(); if (!u) return null;
    return u.procedures.find(p => p.id === id) || null;
  },

  updateProcedureFee(procId, fee) {
    const u = this.getActiveUser(); if (!u) return;
    const p = u.procedures.find(x => x.id === procId);
    if (p) { 
      p.fee = fee; 
      this._persist(); 

      // ซิงค์การเปลี่ยน Rate หัตถการไปยัง Firestore
      if (this.isFirebase) {
        db.collection('users').doc(u.id).update({
          procedures: u.procedures,
          updatedAt: new Date().toISOString()
        }).catch(err => console.error("Firestore error updating procedure fee:", err));
      }
    }
  },

  getLog(dateStr) {
    const u = this.getActiveUser(); if (!u) return null;
    return u.logs[dateStr] || null;
  },

  getAllLogs() {
    const u = this.getActiveUser(); if (!u) return {};
    return u.logs;
  },

  // บันทึกรายการหัตถการ (Optimistic UI - อัปเดตฝั่ง client ทันที และซิงค์เบื้องหลัง)
  // รายการหนึ่งเก็บ "ปริมาณรวม" (quantity/minutes) กับ half = ส่วนที่คิดครึ่งราคา (เคสที่ทำร่วมกัน) — ที่เหลือคิดเต็มราคา
  // เลยในวันเดียวกันหัตถการเดียวกันผสมเต็ม/ครึ่งได้ เช่น 3 เคส เต็ม 2 ครึ่ง 1
  // half ไม่ส่งมา = คงสัดส่วนครึ่งเดิมไว้ (ปรับให้ไม่เกินปริมาณรวม)
  setEntry(dateStr, procId, quantity, minutes, half) {
    const u = this.getActiveUser(); if (!u) return;
    const proc = u.procedures.find(p => p.id === procId);
    if (!proc) return;
    const total = proc.isHourly ? (minutes || 0) : (quantity || 0);
    const log = u.logs[dateStr];
    const cur = log && log.entries.find(e => e.procId === procId);
    const keepHalf = half === undefined ? (cur ? entryBuckets(cur).half : 0) : half;
    this._writeEntry(u, dateStr, proc, total, Math.min(Math.max(0, keepHalf), total));
  },

  // ตั้งปริมาณของ "ช่อง" เดียว (เต็มราคา หรือ ครึ่งราคา) โดยอีกช่องคงเดิม
  setEntryBucket(dateStr, procId, isHalf, amount) {
    const u = this.getActiveUser(); if (!u) return;
    const proc = u.procedures.find(p => p.id === procId);
    if (!proc) return;
    const log = u.logs[dateStr];
    const cur = log && log.entries.find(e => e.procId === procId);
    const b = cur ? entryBuckets(cur) : { full: 0, half: 0 };
    const amt = Math.max(0, amount || 0);
    const full = isHalf ? b.full : amt, half = isHalf ? amt : b.half;
    this._writeEntry(u, dateStr, proc, full + half, half);
  },

  _writeEntry(u, dateStr, proc, total, half) {
    if (!u.logs[dateStr]) u.logs[dateStr] = { entries: [], note: '', updatedAt: null };
    const log = u.logs[dateStr];
    const idx = log.entries.findIndex(e => e.procId === proc.id);
    if (total <= 0) {
      if (idx >= 0) log.entries.splice(idx, 1);
    } else {
      const unit = proc.isHourly ? proc.fee / 60 : proc.fee;
      const entry = {
        procId: proc.id,
        quantity: proc.isHourly ? 0 : total,
        minutes: proc.isHourly ? total : 0,
        feeSnapshot: proc.fee,
        subtotal: unit * ((total - half) + half * 0.5),
      };
      if (half > 0) entry.half = half;
      if (idx >= 0) log.entries[idx] = entry; else log.entries.push(entry);
    }
    this._commitLog(u, dateStr, log);
  },

  _commitLog(u, dateStr, log) {
    const now = new Date().toISOString();
    log.updatedAt = now;

    const isLogEmpty = log.entries.length === 0;
    if (isLogEmpty) {
      delete u.logs[dateStr];
    }

    this._persist();

    // ซิงค์ประวัติรายวันไปยัง Firestore ในเบื้องหลัง
    if (this.isFirebase) {
      const logRef = db.collection('users').doc(u.id).collection('logs').doc(dateStr);
      if (isLogEmpty) {
        logRef.delete().catch(err => console.error("Firestore error deleting log:", err));
      } else {
        logRef.set({
          entries: log.entries,
          note: log.note || '',
          updatedAt: now
        }).catch(err => console.error("Firestore error writing log:", err));
      }
    }
  },

  clearDay(dateStr) {
    const u = this.getActiveUser(); if (!u) return;
    delete u.logs[dateStr];
    this._persist();

    if (this.isFirebase) {
      db.collection('users').doc(u.id).collection('logs').doc(dateStr).delete()
        .catch(err => console.error("Firestore error clearing day log:", err));
    }
  },

  getSettings() {
    const u = this.getActiveUser();
    return u ? u.settings : { monthlyGoal: null, weekStart: 'mon', currency: 'THB' };
  },

  setSettings(patch) {
    const u = this.getActiveUser(); if (!u) return;
    Object.assign(u.settings, patch);
    this._persist();

    // ซิงค์การตั้งค่าไปยัง Firestore
    if (this.isFirebase) {
      db.collection('users').doc(u.id).collection('settings').doc('default').set(u.settings)
        .catch(err => console.error("Firestore error saving settings:", err));
    }
  },
};
